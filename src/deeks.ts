'use strict';

import { DeeksOptions } from './types';
import * as utils from './utils';

export * from './types';

interface TraversalState {
    visited: WeakSet<object>;
    // whether an object leads to a circular reference, for each object where this had to be checked
    circular: WeakMap<object, boolean>;
}

/**
 * Return the deep keys list for a single document
 * @param object
 * @param options
 * @returns {Array}
 */
export function deepKeys(object: object, options?: DeeksOptions): string[] {
    const parsedOptions = mergeOptions(options);
    const state = { visited: new WeakSet<object>(), circular: new WeakMap<object, boolean>() };

    if (typeof object === 'object' && object !== null) {
        return generateDeepKeysList('', object as Record<string, unknown>, parsedOptions, state);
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
        circular: new WeakMap<object, boolean>()
    });
}

function generateKeysForEach(list: object[], options: DeeksOptions, state: TraversalState): string[][] {
    return list.map((document: object): string[] => { // for each document
        if (typeof document === 'object' && document !== null) {
            if (shouldSkip(document, options, state)) {
                return [];
            }

            // if the data at the key is a document, then we retrieve the subHeading starting with an empty string heading and the doc
            return generateDeepKeysList('', document as Record<string, unknown>, options, state);
        }
        return [];
    });
}

/**
 * Returns whether an object was already traversed and must not be traversed again.
 * This only applies to objects that lead to a circular reference. Any other object can
 * be shared by several key paths, and each of them has its own keys.
 */
function shouldSkip(object: object, options: DeeksOptions, state: TraversalState): boolean {
    return state.visited.has(object) &&
        utils.leadsToCircularReference(object, (item) => getTraversableValues(item, options), state.circular);
}

/**
 * Returns the values of an object or array that can be traversed with the provided options
 */
function getTraversableValues(item: object, options: DeeksOptions): object[] {
    const traverseArrays = options.arrayIndexesAsKeys || options.expandArrayObjects;

    return Object.values(item).filter((value) => typeof value === 'object' && value !== null &&
        (Array.isArray(item) || (Array.isArray(value) ? traverseArrays : options.expandNestedObjects)));
}

function generateDeepKeysList(heading: string, data: Record<string, unknown>, options: DeeksOptions, state: TraversalState): string[] {
    const result: string[] = [];

    // Iterative recursion simulation using an explicit stack of frames so we preserve
    // left-to-right processing order (matching the recursive implementation).
    interface Frame { obj: Record<string, unknown>; keys: string[]; i: number; basePath: string; leaf?: string }
    const rootKeys = Object.keys(data);
    // mark root as visited to match recursive entry behavior
    state.visited.add(data as unknown as object);
    const stack: Frame[] = [{ obj: data, keys: rootKeys, i: 0, basePath: heading }];

    while (stack.length) {
        const frame = stack[stack.length - 1];

        if (frame.leaf !== undefined) {
            // A leaf held on the stack keeps the order of the frame that pushed it:
            // array elements are pushed in reverse, so they are emitted in index order.
            result.push(frame.leaf);
            stack.pop();
            continue;
        }

        if (frame.i >= frame.keys.length) {
            // finished this object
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
                        if (!shouldSkip(elem, options, state)) {
                            state.visited.add(elem);
                            stack.push({ obj: elem as Record<string, unknown>, keys: Object.keys(elem as Record<string, unknown>), i: 0, basePath: elemPath });
                        }
                    } else {
                        // non-object -> behave like leaf (original recursion would have produced the index path).
                        // Push it like the frames above rather than emitting it here: this loop runs in reverse,
                        // so pushing keeps primitive elements in the same index order as object elements.
                        stack.push({ obj: {}, keys: [], i: 0, basePath: '', leaf: elemPath });
                    }
                }
            } else {
                // value is an object -> push its frame (unless it is circular and already visited)
                if (!shouldSkip(value as object, options, state)) {
                    state.visited.add(value as object);
                    stack.push({ obj: value as Record<string, unknown>, keys: Object.keys(value as Record<string, unknown>), i: 0, basePath: keyName });
                }
            }
        } else if (options.expandArrayObjects && Array.isArray(value)) {
            // call helper and append its results in order
            const subKeys = processArrayKeys(value as object[], keyName, options, state) as string[];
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
function processArrayKeys(subArray: object[], currentKeyPath: string, options: DeeksOptions, state: TraversalState) {
    let subArrayKeys = generateKeysForEach(subArray, options, state);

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
            return schemaKeys.map((subKey) => buildKeyName(currentKeyPath, escapeNestedDotsIfSpecified(subKey, options)));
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
