'use strict';

import { DeeksOptions } from './types';
import * as utils from './utils';

export * from './types';

interface TraversalState {
    // every object that was traversed so far
    visited: WeakSet<object>;
    // the objects that are being traversed, from the document to the current object
    active: Set<object>;
}

/**
 * How an object is traversed:
 *  - first: it was not traversed before
 *  - shared: it was, and only the objects that are being traversed can make it circular,
 *      so everything in it can be traversed again
 *  - circular: it was, and it leads to other circular references. Its own keys are returned
 *      again, but not those of the circular objects in it, as following every path between
 *      objects that all refer to each other takes exponential time
 */
type Traversal = 'first' | 'shared' | 'circular';

/**
 * Return the deep keys list for a single document
 * @param object
 * @param options
 * @returns {Array}
 */
export function deepKeys(object: object, options?: DeeksOptions): string[] {
    const parsedOptions = mergeOptions(options);
    const state = { visited: new WeakSet<object>(), active: new Set<object>() };

    if (typeof object === 'object' && object !== null) {
        return generateDeepKeysList('', object as Record<string, unknown>, parsedOptions, state, 'first');
    }
    return [];
}

/**
 * Return the deep keys list for all documents in the provided list
 * @param list
 * @param options
 * @returns Array[Array[String]]
 */
export function deepKeysFromList(list: object[], options?: DeeksOptions, visited?: WeakSet<object>): string[][] {
    return generateKeysForEach(list, mergeOptions(options), {
        visited: visited ?? new WeakSet<object>(),
        active: new Set<object>()
    }, 'first');
}

function generateKeysForEach(list: object[], options: DeeksOptions, state: TraversalState, parent: Traversal): string[][] {
    return list.map((document: object): string[] => { // for each document
        if (typeof document === 'object' && document !== null) {
            // if the data at the key is a document, then we retrieve the subHeading starting with an empty string heading and the doc
            return generateDeepKeysList('', document as Record<string, unknown>, options, state, parent);
        }
        return [];
    });
}

/**
 * Returns how to traverse an object that is found while traversing its parent, or null to skip it
 */
function getTraversal(object: object, parent: Traversal, options: DeeksOptions, state: TraversalState): Traversal | null {
    if (state.active.has(object)) {
        return null; // this closes a circular reference
    }
    if (parent === 'shared') {
        return 'shared';
    }
    if (!state.visited.has(object)) {
        return 'first';
    }
    if (!utils.leadsToCircularReference(object, (item) => getTraversableValues(item, options), state.active)) {
        return 'shared';
    }
    return parent === 'first' ? 'circular' : null;
}

/**
 * Returns the values of an object or array that can be traversed with the provided options
 */
function getTraversableValues(item: object, options: DeeksOptions): object[] {
    const traverseArrays = options.arrayIndexesAsKeys || options.expandArrayObjects;

    return Object.values(item).filter((value) => typeof value === 'object' && value !== null &&
        (Array.isArray(item) || (Array.isArray(value) ? traverseArrays : options.expandNestedObjects)));
}

function generateDeepKeysList(heading: string, data: Record<string, unknown>, options: DeeksOptions, state: TraversalState, parent: Traversal): string[] {
    const result: string[] = [];

    // Iterative recursion simulation using an explicit stack of frames so we preserve
    // left-to-right processing order (matching the recursive implementation).
    // The keys are only set once the traversal of the object has started.
    interface Frame { obj: Record<string, unknown>; traversal: Traversal; keys?: string[]; i: number; basePath: string; leaf?: string }
    const stack: Frame[] = [{ obj: data, traversal: parent, i: 0, basePath: heading }];

    while (stack.length) {
        const frame = stack[stack.length - 1];

        if (frame.leaf !== undefined) {
            // A leaf held on the stack keeps the order of the frame that pushed it:
            // array elements are pushed in reverse, so they are emitted in index order.
            result.push(frame.leaf);
            stack.pop();
            continue;
        }

        if (!frame.keys) {
            const traversal = getTraversal(frame.obj, frame.traversal, options, state);
            if (!traversal) {
                stack.pop();
                continue;
            }
            frame.traversal = traversal;
            frame.keys = Object.keys(frame.obj);
            state.visited.add(frame.obj);
            state.active.add(frame.obj);
        }

        if (frame.i >= frame.keys.length) {
            // finished this object
            state.active.delete(frame.obj);
            stack.pop();
            continue;
        }

        const currentKey = frame.keys[frame.i++];
        const value = frame.obj[currentKey];
        const keyName = buildKeyName(frame.basePath, escapeNestedDotsIfSpecified(currentKey, options));

        // If nested document or array-as-object via arrayIndexesAsKeys, descend (push new frame)
        if ((options.expandNestedObjects && utils.isDocumentToRecurOn(value)) || (options.arrayIndexesAsKeys && Array.isArray(value) && (value as unknown[]).length)) {
            if (options.arrayIndexesAsKeys && Array.isArray(value)) {
                // treat array like an object with numeric keys
                const arr = value as unknown[];
                // push frames in reverse so they are processed in increasing index order
                for (let idx = arr.length - 1; idx >= 0; idx--) {
                    const elem = arr[idx];
                    const elemPath = buildKeyName(keyName, String(idx));
                    if (typeof elem === 'object' && elem !== null && !Array.isArray(elem)) {
                        stack.push({ obj: elem as Record<string, unknown>, traversal: frame.traversal, i: 0, basePath: elemPath });
                    } else {
                        // non-object -> behave like leaf (original recursion would have produced the index path).
                        // Push it like the frames above rather than emitting it here: this loop runs in reverse,
                        // so pushing keeps primitive elements in the same index order as object elements.
                        stack.push({ obj: {}, traversal: frame.traversal, i: 0, basePath: '', leaf: elemPath });
                    }
                }
            } else {
                // value is an object -> push its frame
                stack.push({ obj: value as Record<string, unknown>, traversal: frame.traversal, i: 0, basePath: keyName });
            }
        } else if (options.expandArrayObjects && Array.isArray(value)) {
            // call helper and append its results in order
            const subKeys = processArrayKeys(value as object[], keyName, options, state, frame.traversal) as string[];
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
 * Helper function to handle the processing of arrays when the expandArrayObjects
 * option is specified.
 * @param subArray
 * @param currentKeyPath
 * @param options
 * @returns {*}
 */
function processArrayKeys(subArray: object[], currentKeyPath: string, options: DeeksOptions, state: TraversalState, parent: Traversal) {
    // an object that is repeated in the array has the same keys every time
    let subArrayKeys = generateKeysForEach([...new Set(subArray)], options, state, parent);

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
