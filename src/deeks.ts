'use strict';

import { DeeksOptions } from './types';
import * as utils from './utils';

export * from './types';

/**
 * Return the deep keys list for a single document
 * @param object
 * @param options
 * @returns {Array}
 */
export function deepKeys(object: object, options?: DeeksOptions): string[] {
    const parsedOptions = mergeOptions(options);
    const visitedArrays = new WeakSet<object>();

    if (typeof object === 'object' && object !== null) {
        return generateDeepKeysList('', object as Record<string, unknown>, parsedOptions, new Set<object>(), visitedArrays);
    }
    return [];
}

/**
 * Return the deep keys list for all documents in the provided list
 * @param list
 * @param options
 * @param visited Optional WeakSet used to suppress objects already traversed by the caller
 * @returns Array[Array[String]]
 */
export function deepKeysFromList(list: object[], options?: DeeksOptions, visited?: WeakSet<object>): string[][] {
    const parsedOptions = mergeOptions(options);
    return deepKeysFromListWithTraversalState(list, parsedOptions, new Set<object>(), new WeakSet<object>(), visited);
}

function deepKeysFromListWithTraversalState(list: object[], options: DeeksOptions, ancestors: Set<object>, visitedArrays: WeakSet<object>, visited?: WeakSet<object>): string[][] {
    return list.map((document: object): string[] => { // for each document
        if (typeof document === 'object' && document !== null) {
            // A shared document is allowed at each path, but respect both active
            // recursion ancestors and an explicitly supplied legacy visited set.
            if (ancestors.has(document) || visited?.has(document)) {
                return [];
            }

            visited?.add(document);

            // if the data at the key is a document, then we retrieve the subHeading starting with an empty string heading and the doc
            return generateDeepKeysList('', document as Record<string, unknown>, options, ancestors, visitedArrays, visited);
        }
        return [];
    });
}

function generateDeepKeysList(heading: string, data: Record<string, unknown>, options: DeeksOptions, ancestors: Set<object>, visitedArrays: WeakSet<object>, visited?: WeakSet<object>): string[] {
    const result: string[] = [];

    // Iterative recursion simulation using an explicit stack of frames so we preserve
    // left-to-right processing order (matching the recursive implementation).
    interface Frame {
        obj: Record<string, unknown>;
        keys: string[];
        i: number;
        basePath: string;
        leaf?: string;
        arr?: unknown[];
        arrPath?: string;
        arrDone?: unknown[];
        entered?: boolean;
    }
    const rootKeys = Object.keys(data);
    // mark root as ancestor (on the active recursion stack)
    ancestors.add(data as unknown as object);
    visited?.add(data as unknown as object);
    const stack: Frame[] = [{ obj: data, keys: rootKeys, i: 0, basePath: heading, entered: true }];

    while (stack.length) {
        const frame = stack[stack.length - 1];

        if (frame.leaf !== undefined) {
            // A leaf held on the stack keeps the order of the frame that pushed it:
            // array elements are pushed in reverse, so they are emitted in index order.
            result.push(frame.leaf);
            stack.pop();
            continue;
        }

        if (!frame.arr && !frame.entered) {
            if (ancestors.has(frame.obj as object) || visited?.has(frame.obj as object)) {
                stack.pop();
                continue;
            }
            ancestors.add(frame.obj as object);
            visited?.add(frame.obj as object);
            frame.entered = true;
        }

        if (frame.arrDone !== undefined) {
            visitedArrays.delete(frame.arrDone as object);
            stack.pop();
            continue;
        }

        // Handle array frame: expand nested arrays iteratively
        if (frame.arr !== undefined) {
            const arr = frame.arr;
            const arrPath = frame.arrPath!;
            stack.pop();
            // Check for array identity to prevent infinite loops with self-referencing arrays
            if (visitedArrays.has(arr as object)) {
                // Already processing this array (circular reference): emit the path as a leaf and skip
                result.push(arrPath);
            } else {
                // Mark this array as being processed
                visitedArrays.add(arr as object);
                stack.push({ obj: {}, keys: [], i: 0, basePath: '', arrDone: arr });
                if (arr.length > 0) {
                    // Push frames in reverse so they are processed in increasing index order
                    for (let idx = arr.length - 1; idx >= 0; idx--) {
                        const elem = arr[idx];
                        const elemPath = buildKeyName(arrPath, String(idx));
                        pushArrayElement(elem, elemPath, stack, ancestors, visitedArrays);
                    }
                } else {
                    // empty array -> emit as leaf path
                    result.push(arrPath);
                }
            }
            continue;
        }

        if (frame.i >= frame.keys.length) {
            // finished this object - remove from ancestors (pop from recursion stack)
            ancestors.delete(frame.obj as unknown as object);
            stack.pop();
            continue;
        }

        const currentKey = frame.keys[frame.i++];
        const value = frame.obj[currentKey];
        const keyName = buildKeyName(frame.basePath, escapeNestedDotsIfSpecified(currentKey, options));

        // If nested document or array-as-object via arrayIndexesAsKeys, descend (push new frame)
        if ((options.expandNestedObjects && utils.isDocumentToRecurOn(value)) || (options.arrayIndexesAsKeys && Array.isArray(value) && (value as unknown[]).length)) {
            if (options.arrayIndexesAsKeys && Array.isArray(value)) {
                // Treat arrays like objects with numeric keys. Use an array
                // frame so nested arrays are expanded recursively as well.
                stack.push({ obj: {}, keys: [], i: 0, basePath: '', arr: value as unknown[], arrPath: keyName });
            } else {
                // value is an object -> push its frame (if not on the active recursion stack)
                // Only skip if the object is currently on the active recursion stack (ancestor)
                // This allows shared objects at different paths to be processed
                if (!ancestors.has(value as unknown as object)) {
                    stack.push({ obj: value as Record<string, unknown>, keys: Object.keys(value as Record<string, unknown>), i: 0, basePath: keyName });
                }
            }
        } else if (options.expandArrayObjects && Array.isArray(value)) {
            // call helper and append its results in order
            const subKeys = processArrayKeys(value as object[], keyName, options, ancestors, visitedArrays, visited) as string[];
            for (const k of subKeys) {
                result.push(k as string);
            }
        } else if (options.ignoreEmptyArrays && Array.isArray(value) && !(value as unknown[]).length) {
            // skip
            continue;
        } else {
            // leaf key
            result.push(keyName);
        }
    }

    return utils.unique(result) as string[];
}

/**
 * Helper function to push array elements onto the stack, handling:
 * - Bug 1: Empty objects {} should emit their index path as a leaf
 * - Bug 2: Nested arrays should be expanded iteratively (not recursively)
 * - Issue 1: Self-referencing arrays should be detected and handled using WeakSet
 * @param elem The array element to process
 * @param elementPath The key path for this element
 * @param stack The frame stack
 * @param ancestors The set of objects currently on the active recursion stack (ancestors)
 * @param visitedArrays The WeakSet of visited arrays (for circular array detection)
 */
function pushArrayElement(elem: unknown, elementPath: string, stack: Array<{
    obj: Record<string, unknown>;
    keys: string[];
    i: number;
    basePath: string;
    leaf?: string;
    arr?: unknown[];
    arrPath?: string;
    arrDone?: unknown[];
}>, ancestors: Set<object>, visitedArrays: WeakSet<object>): void {
    if (typeof elem === 'object' && elem !== null) {
        if (Array.isArray(elem)) {
            // Check for array identity to prevent infinite loops with self-referencing arrays.
            // For const arr = []; arr.push(arr), processing { arr } repeatedly enters this branch.
            // Track array identity using WeakSet and stop cyclic descent while preserving
            // ordinary nested-array expansion.
            if (visitedArrays.has(elem as object)) {
                // Self-referencing array: emit the path as a leaf
                stack.push({ obj: {}, keys: [], i: 0, basePath: '', leaf: elementPath });
            } else if (elem.length > 0) {
                // Issue 2 fix: Use explicit stack instead of recursive calls.
                // Schedule nested-array elements on the explicit stack instead of recursing.
                // Keep the reverse push so index order is preserved.
                stack.push({ obj: {}, keys: [], i: 0, basePath: '', arr: elem, arrPath: elementPath });
            } else {
                // empty nested array -> emit as leaf path
                stack.push({ obj: {}, keys: [], i: 0, basePath: '', leaf: elementPath });
            }
        } else {
            // non-array object
            // Only skip if the object is currently on the active recursion stack (ancestor)
            // This allows shared objects at different paths to be processed
            const objKeys = Object.keys(elem as Record<string, unknown>);
            if (objKeys.length === 0) {
                // Bug 1 fix: empty objects should emit their index path as a leaf
                stack.push({ obj: {}, keys: [], i: 0, basePath: '', leaf: elementPath });
            } else {
                stack.push({ obj: elem as Record<string, unknown>, keys: objKeys, i: 0, basePath: elementPath });
            }
        }
    } else {
        // primitive value -> behave like leaf (original recursion would have produced the index path).
        // Push it like the frames above rather than emitting it here: this loop runs in reverse,
        // so pushing keeps primitive elements in the same index order as object elements.
        stack.push({ obj: {}, keys: [], i: 0, basePath: '', leaf: elementPath });
    }
}

/**
 * Helper function to handle the processing of arrays when the expandArrayObjects
 * option is specified.
 * @param subArray
 * @param currentKeyPath
 * @param options
 * @param ancestors
 * @param visitedArrays
 * @returns {*}
 */
function processArrayKeys(subArray: object[], currentKeyPath: string, options: DeeksOptions, ancestors: Set<object>, visitedArrays: WeakSet<object>, visited?: WeakSet<object>) {
    let subArrayKeys = deepKeysFromListWithTraversalState(subArray, options, ancestors, visitedArrays, visited);

    if (!subArray.length) {
        return options.ignoreEmptyArraysWhenExpanding ? [] : [currentKeyPath];
    } else if (subArray.length && utils.flatten(subArrayKeys).length === 0) {
        // Has items in the array, but no objects
        return [currentKeyPath];
    } else {
        subArrayKeys = subArrayKeys.map((schemaKeys) => {
            if (Array.isArray(schemaKeys) && schemaKeys.length === 0) {
                return [currentKeyPath];
            }
            // The dots in the keys of these paths were already escaped when the paths were generated
            return schemaKeys.map((subKey) => buildKeyName(currentKeyPath, subKey));
        });

        return utils.unique(utils.flatten(subArrayKeys));
    }
}

function escapeNestedDotsIfSpecified(key: string, options: DeeksOptions) {
    if (options.escapeNestedDots) {
        return key.replace(/\./g, '\\.');
    }
    return key;
}

/**
 * Function used to generate the key path
 * @param upperKeyName String accumulated key path
 * @param currentKeyName String current key name
 * @returns String
 */
function buildKeyName(upperKeyName: string, currentKeyName: string) {
    if (upperKeyName) {
        return upperKeyName + '.' + currentKeyName;
    }
    return currentKeyName;
}

function mergeOptions(options: DeeksOptions | undefined): DeeksOptions {
    return {
        arrayIndexesAsKeys: false,
        expandNestedObjects: true,
        expandArrayObjects: false,
        ignoreEmptyArraysWhenExpanding: false,
        escapeNestedDots: false,
        ignoreEmptyArrays: false,
        ...(options ?? {})
    };
}
