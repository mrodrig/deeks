'use strict';

export function unique(array: unknown[]) {
    return [...new Set(array)];
}

export function flatten(array: unknown[]) {
    return [].concat(...array as ConcatArray<never>[]);
}

/**
 * Returns whether this value is a document to recur on or not
 * @param val Any item whose type will be evaluated
 * @returns {boolean}
 */
export function isDocumentToRecurOn(val: unknown) {
    return typeof val === 'object' && val !== null && !Array.isArray(val) && Object.keys(val).length;
}

/**
 * Returns whether following the values of an object leads to a circular reference, other than
 * one through the object itself or through one of the objects in `active`. An object that only
 * refers to itself does not count, as there is nothing else to follow.
 * @param object Object to follow
 * @param getValues Returns the objects that can be reached directly from the provided one
 * @param active Objects that are not followed
 */
export function leadsToCircularReference(object: object, getValues: (object: object) => object[], active: Set<object>): boolean {
    const followed = new Set<object>([object]);
    const path = new Set<object>();
    // This is not recursive, so that deeply nested data does not overflow the stack
    const stack = [{ item: object, values: getValues(object) }];

    while (stack.length) {
        const { item, values } = stack[stack.length - 1];
        const next = values.pop();

        if (!next) {
            path.delete(item);
            stack.pop();
        } else if (path.has(next) && next !== item) {
            return true;
        } else if (!followed.has(next) && !active.has(next)) {
            followed.add(next);
            path.add(next);
            stack.push({ item: next, values: getValues(next) });
        }
    }

    return false;
}
