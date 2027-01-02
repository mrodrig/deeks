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
 * Returns whether two sets have a value in common
 */
export function intersects(first: Set<object>, second: Set<object>): boolean {
    for (const value of first) {
        if (second.has(value)) {
            return true;
        }
    }
    return false;
}

/**
 * Looks for a circular reference that an object leads to, other than one through the object itself
 * or through one of the objects in `active`. An object that only refers to itself does not count,
 * as there is nothing else to follow.
 * @param object Object to follow
 * @param getObjects Returns the objects that can be reached directly from the provided one
 * @param active Objects that are not followed
 * @returns The objects on the way to the circular reference and in it, if there is one
 */
export function findCircularPath(object: object, getObjects: (object: object) => object[], active: Set<object>): Set<object> | undefined {
    const followed = new Set<object>([object]);
    const path = new Set<object>();
    // This is not recursive, so that deeply nested data does not overflow the stack
    const stack = [{ item: object, objects: getObjects(object) }];

    while (stack.length) {
        const { item, objects } = stack[stack.length - 1];
        const next = objects.pop();

        if (!next) {
            path.delete(item);
            stack.pop();
        } else if (!followed.has(next) && !active.has(next)) {
            const nextObjects = getObjects(next);
            const isCircular = nextObjects.some((value) => path.has(value));

            followed.add(next);
            path.add(next);
            if (isCircular) {
                return path;
            }
            stack.push({ item: next, objects: nextObjects });
        }
    }

    return undefined;
}
