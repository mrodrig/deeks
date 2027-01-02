'use strict';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { deepKeys } from '../src/deeks';
import assert from 'assert';

/**
 * Validation tests for PR #45 diagnosis.
 * These tests specifically validate the two identified issues:
 *   Issue 1: getTraversableValues filter mismatch causing incorrect key suppression
 *   Issue 2: O(V·E) performance on dense graphs
 */
describe('PR #45 validation tests', function () {
    this.timeout(30000);

    // ============================================================
    // ISSUE 1: getTraversableValues filter mismatch
    // ============================================================
    // The getTraversableValues function includes ALL object values when
    // the item is an array (Array.isArray(item) is true). But
    // generateDeepKeysList with arrayIndexesAsKeys does NOT recurse into
    // non-array objects inside arrays — it treats them as leaf frames.
    //
    // This means leadsToCircularReference may find paths through
    // non-array objects inside arrays that the actual traversal doesn't
    // follow, potentially misclassifying shared objects as 'circular'.

    describe('Issue 1: getTraversableValues filter mismatch', () => {
        it('shared object containing array with circular reference inside non-array object should return keys for both paths', () => {
            // Build a circular reference: circular -> circular
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains an array with the circular reference
            const shared: any = { arr: [circular] };

            // Test object references shared twice
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Keys:', JSON.stringify(keys));

            // With arrayIndexesAsKeys, non-array objects inside arrays ARE pushed as frames
            // and recursed. So circular.n is included. Both paths should produce the same keys.
            assert.deepEqual(keys, ['a.arr.0.n', 'b.arr.0.n']);
        });

        it('shared object with nested array containing circular reference should return keys for both paths (no arrayIndexesAsKeys)', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains an array with the circular reference
            // expandNestedObjects is true by default, but arrays inside objects
            // are NOT expanded unless expandArrayObjects is true.
            const shared: any = { arr: [circular] };
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 1] Keys (no arrayIndexesAsKeys):', JSON.stringify(keys));

            // Without arrayIndexesAsKeys or expandArrayObjects, arrays are not traversed.
            // The circular reference inside the array should not affect traversal.
            // Both paths should produce the same result.
            assert.deepEqual(keys, ['a.arr', 'b.arr']);
        });

        it('shared object with nested array containing circular reference should return keys (expandArrayObjects)', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { arr: [circular] };
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 1] Keys (expandArrayObjects):', JSON.stringify(keys));

            // With expandArrayObjects, the circular reference IS followed.
            // But since circular.self = circular is a self-loop, it should be handled
            // by the active set check. Both paths should produce keys.
            assert.deepEqual(keys, ['a.arr.n', 'b.arr.n']);
        });

        it('shared object with array containing circular reference that points to another shared object (no leaf properties)', () => {
            // Two shared objects that form a cycle through arrays
            const sharedA: any = { arr: [] };
            const sharedB: any = { arr: [] };
            sharedA.arr.push(sharedB);
            sharedB.arr.push(sharedA);

            const testObj: any = { a: sharedA, b: sharedB };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Cross-array cycle keys:', JSON.stringify(keys));

            // Both sharedA and sharedB only have 'arr' property (no leaf properties).
            // The cycle goes through arrays. With arrayIndexesAsKeys, the traversal
            // follows: sharedA → sharedA.arr[0] = sharedB → sharedB.arr[0] = sharedA (circular).
            // No leaf keys are produced because there are no non-array properties.
            assert.deepEqual(keys, []);
        });

        it('shared object with array containing circular reference that points to another shared object (with leaf properties)', () => {
            // Two shared objects that form a cycle through arrays, WITH leaf properties
            const sharedA: any = { n: 1, arr: [] };
            const sharedB: any = { n: 2, arr: [] };
            sharedA.arr.push(sharedB);
            sharedB.arr.push(sharedA);

            const testObj: any = { a: sharedA, b: sharedB };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Cross-array cycle with leaf keys:', JSON.stringify(keys));

            // Both sharedA and sharedB have 'n' property.
            // The cycle goes through arrays: sharedA → sharedA.arr[0] = sharedB → sharedB.arr[0] = sharedA.
            // Expected: both paths should produce ['a.n', 'a.arr.0.n', 'b.n', 'b.arr.0.n'].
            assert.deepEqual(keys.sort(), ['a.n', 'a.arr.0.n', 'b.n', 'b.arr.0.n'].sort());
        });

        it('shared object with nested arrays containing circular reference (arrayIndexesAsKeys recursively expands inner arrays)', () => {
            // Shared object contains nested arrays with a circular reference
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { nested: [[circular]] };
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Nested arrays with cycle:', JSON.stringify(keys));

            // Nested arrays are recursively expanded, preserving each numeric index path.
            assert.deepEqual(keys, ['a.nested.0.0.n', 'b.nested.0.0.n']);
        });

        it('shared object with array containing circular reference through nested object should return keys for both paths', () => {
            // Shared object contains an array with a nested object that has a circular reference
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { data: { inner: circular } };
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Array with nested circular object:', JSON.stringify(keys));

            // Expected: both paths should produce ['a.data.inner.n', 'b.data.inner.n'].
            assert.deepEqual(keys.sort(), ['a.data.inner.n', 'b.data.inner.n'].sort());
        });

        it('shared object with array containing circular reference inside nested array (CodeRabbit edge case)', () => {
            // This is the specific edge case from CodeRabbit:
            // "with arrayIndexesAsKeys, a shared object is missing keys when a cycle exists
            //  only inside nested arrays"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            // Both outer and inner arrays are traversed with numeric index paths.
            const shared: any = { arr: [[circular]] };
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] CodeRabbit edge case (nested array with cycle):', JSON.stringify(keys));

            assert.deepEqual(keys, ['a.arr.0.0.n', 'b.arr.0.0.n']);
        });

        it('shared object with array containing circular reference through nested array (CodeRabbit edge case 2)', () => {
            // This is the specific edge case from CodeRabbit:
            // "cycles wholly inside nested array leaves must not classify their
            //  containing shared object as circular or suppress its keys"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            // Both outer and inner arrays are traversed with numeric index paths.
            // The getTraversableValues function DOES include the inner array in its scan,
            // and the inner array contains circular, which leads to a cycle.
            // This could cause shared to be misclassified as 'circular'.
            const shared: any = { arr: [[circular]] };
            const testObj: any = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] CodeRabbit edge case 2 (nested array with cycle, shared has leaf):', JSON.stringify(keys));

            // If getTraversableValues incorrectly classifies shared as 'circular'
            // (because it finds the cycle through the nested array), the second path
            // would lose keys.
            assert.deepEqual(keys, ['a.arr.0.0.n', 'b.arr.0.0.n']);
        });
    });

    // ============================================================
    // ISSUE 2: Dense cyclic graph traversal
    // ============================================================
    // Shared-object path expansion emits each distinct path. A grid has
    // exponentially many simple paths, so keep this fixture small while
    // still exercising cyclic links.

    describe('Issue 2: Dense cyclic graph traversal', () => {
        it('handles a dense 4x4 cyclic grid (should be < 5s)', () => {
            const size = 4;
            const cells: any[][] = Array.from({ length: size }, () =>
                Array.from({ length: size }, () => ({ n: 1 }))
            );
            cells.forEach((row, y) =>
                row.forEach((cell, x) => {
                    cell.left = row[x - 1] ?? null;
                    cell.right = row[x + 1] ?? null;
                    cell.up = cells[y - 1]?.[x] ?? null;
                    cell.down = cells[y + 1]?.[x] ?? null;
                })
            );

            const start = Date.now();
            const keys = deepKeys(cells[0][0]);
            const elapsed = Date.now() - start;

            console.log(`[Issue 2] 4x4 grid: ${keys.length} keys in ${elapsed}ms`);

            // At least each cell once, and the missing neighbors on the four edges
            assert.ok(keys.length >= size * size + 4 * size,
                `Expected at least ${size * size + 4 * size} keys, got ${keys.length}`);

            // Performance check: should complete in reasonable time (< 5s)
            assert.ok(elapsed < 5000, `4x4 grid took ${elapsed}ms, expected < 5000ms`);
        });

    });
});
