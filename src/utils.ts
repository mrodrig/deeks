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
 * Returns whether following the values of an object ends up at an object that is already being followed.
 * The answers are stored in `known`, so that no object has to be followed more than once.
 * @param object Object to follow
 * @param getValues Returns the objects that can be reached directly from the provided one
 * @param known Answers from previous calls
 */
export function leadsToCircularReference(object: object, getValues: (object: object) => object[], known: WeakMap<object, boolean>): boolean {
    // Objects that are being followed, each with its values that are still to be followed.
    // This is not recursive, so that deeply nested data does not overflow the stack
    const path = new Map<object, object[]>();
    const stack: object[] = [];
    const follow = (item: object) => {
        path.set(item, getValues(item));
        stack.push(item);
    };

    if (!known.has(object)) {
        follow(object);
    }

    while (stack.length) {
        const current = stack[stack.length - 1];
        const next = path.get(current)?.pop();

        if (!next) {
            known.set(current, false);
            path.delete(current);
            stack.pop();
        } else if (path.has(next) || known.get(next)) {
            // every object on the way to this one leads to the same circular reference
            stack.forEach((item) => known.set(item, true));
            break;
        } else if (!known.has(next)) {
            follow(next);
        }
    }

    return known.get(object) === true;
}
