'use strict';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { deepKeys } from '../src/deeks';
import assert from 'assert';

/**
 * Validation tests for Issue #46 diagnosis.
 * These tests specifically validate the two identified issues:
 *   Issue 1: Empty objects inside arrays are silently dropped
 *   Issue 2: Nested arrays are not expanded when arrayIndexesAsKeys: true
 */
describe('Issue #46 validation tests', function () {
    this.timeout(10000);

    // ============================================================
    // ISSUE 1: Empty objects inside arrays are silently dropped
    // ============================================================
    // In generateDeepKeysList (src/deeks.ts:146-147), when arrayIndexesAsKeys
    // is true and an array element is a non-array object, the code pushes
    // a frame with that object. However, empty objects {} have Object.keys()
    // returning [], so the frame immediately completes without emitting the
    // index path.
    //
    // The fix should ensure empty objects {} inside arrays emit their index
    // path as a leaf key, matching the behavior of primitive elements.

    describe('Issue 1: Empty objects inside arrays are silently dropped', () => {
        it('should emit index path for empty object {} inside array (minimal reproducer)', () => {
            // From issue #46:
            // deepKeys({ obj: {} });                                         // ['obj']
            // deepKeys({ arr: [{}] }, { arrayIndexesAsKeys: true });         // Observed: []          | Expected: ['arr.0']
            const keys = deepKeys({ arr: [{}] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Empty object in array:', JSON.stringify(keys));

            // Current behavior: returns [] because empty object frame has no keys
            // Expected behavior: should return ['arr.0']
            assert.deepEqual(keys, ['arr.0'],
                `Expected ['arr.0'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should emit index path for empty object mixed with non-empty objects in array', () => {
            // From issue #46:
            // deepKeys({ arr: [{ a: 1 }, {}] }, { arrayIndexesAsKeys: true });
            // Observed: ['arr.0.a']
            // Expected: ['arr.0.a', 'arr.1']
            const keys = deepKeys({ arr: [{ a: 1 }, {}] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Mixed empty/non-empty objects in array:', JSON.stringify(keys));

            // Current behavior: returns ['arr.0.a'] only
            // Expected behavior: should return ['arr.0.a', 'arr.1']
            assert.deepEqual(keys.sort(), ['arr.0.a', 'arr.1'].sort(),
                `Expected ['arr.0.a', 'arr.1'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should emit index path for multiple empty objects in array', () => {
            const keys = deepKeys({ arr: [{}, {}, {}] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Multiple empty objects in array:', JSON.stringify(keys));

            // Expected: ['arr.0', 'arr.1', 'arr.2']
            assert.deepEqual(keys.sort(), ['arr.0', 'arr.1', 'arr.2'].sort(),
                `Expected ['arr.0', 'arr.1', 'arr.2'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should emit index path for nested empty objects', () => {
            const keys = deepKeys({ outer: { arr: [{}] } }, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Nested empty object in array:', JSON.stringify(keys));

            // Expected: ['outer.arr.0']
            assert.deepEqual(keys, ['outer.arr.0'],
                `Expected ['outer.arr.0'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should work with shared empty objects (same reference)', () => {
            const empty = {};
            const keys = deepKeys({ arr: [empty, empty] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 1] Shared empty object in array:', JSON.stringify(keys));

            // With shared objects, deeks deduplicates. Expected: ['arr.0'] (only once)
            // or possibly ['arr.0', 'arr.1'] depending on deduplication behavior.
            // The key point: empty objects should NOT be silently dropped.
            assert.ok(keys.length > 0, 'Expected non-empty result, got []');
        });
    });

    // ============================================================
    // ISSUE 2: Nested arrays are not expanded when arrayIndexesAsKeys: true
    // ============================================================
    // In generateDeepKeysList (src/deeks.ts:146), the condition
    // `!Array.isArray(elem)` causes nested arrays to fall into the `else`
    // branch and be emitted as leaf index paths instead of recursing into
    // their elements.
    //
    // The fix should detect nested arrays and recursively expand them,
    // similar to how top-level arrays are handled.

    describe('Issue 2: Nested arrays are not expanded when arrayIndexesAsKeys: true', () => {
        it('should expand nested arrays with primitive elements (minimal reproducer)', () => {
            // From issue #46:
            // deepKeys({ matrix: [[1, 2], [3, 4]] }, { arrayIndexesAsKeys: true });
            // Observed: ['matrix.0', 'matrix.1']
            // Expected: ['matrix.0.0', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1']
            const keys = deepKeys({ matrix: [[1, 2], [3, 4]] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 2] Nested arrays with primitives:', JSON.stringify(keys));

            // Current behavior: returns ['matrix.0', 'matrix.1']
            // Expected behavior: should return ['matrix.0.0', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1']
            assert.deepEqual(keys.sort(), ['matrix.0.0', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1'].sort(),
                `Expected ['matrix.0.0', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should expand nested arrays with object elements', () => {
            // From issue #46:
            // deepKeys({ matrix: [[{ a: 1 }]] }, { arrayIndexesAsKeys: true });
            // Observed: ['matrix.0']
            // Expected: ['matrix.0.0.a']
            const keys = deepKeys({ matrix: [[{ a: 1 }]] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 2] Nested arrays with objects:', JSON.stringify(keys));

            // Current behavior: returns ['matrix.0']
            // Expected behavior: should return ['matrix.0.0.a']
            assert.deepEqual(keys, ['matrix.0.0.a'],
                `Expected ['matrix.0.0.a'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should expand deeply nested arrays (3 levels)', () => {
            const keys = deepKeys({ data: [[[1, 2], [3, 4]]] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 2] Deeply nested arrays (3 levels):', JSON.stringify(keys));

            // Expected: ['data.0.0.0', 'data.0.0.1', 'data.0.1.0', 'data.0.1.1']
            assert.deepEqual(keys.sort(), ['data.0.0.0', 'data.0.0.1', 'data.0.1.0', 'data.0.1.1'].sort(),
                `Expected ['data.0.0.0', 'data.0.0.1', 'data.0.1.0', 'data.0.1.1'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should expand nested arrays with mixed element types', () => {
            const keys = deepKeys({ data: [[1, { a: 2 }, 3]] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 2] Nested arrays with mixed types:', JSON.stringify(keys));

            // Expected: ['data.0.0', 'data.0.1.a', 'data.0.2']
            assert.deepEqual(keys.sort(), ['data.0.0', 'data.0.1.a', 'data.0.2'].sort(),
                `Expected ['data.0.0', 'data.0.1.a', 'data.0.2'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should handle empty nested arrays', () => {
            const keys = deepKeys({ data: [[], [1, 2]] }, { arrayIndexesAsKeys: true });

            console.log('[Issue 2] Nested arrays with empty inner arrays:', JSON.stringify(keys));

            // Expected: ['data.0', 'data.1.0', 'data.1.1']
            // (empty inner array should emit its index path as a leaf)
            assert.deepEqual(keys.sort(), ['data.0', 'data.1.0', 'data.1.1'].sort(),
                `Expected ['data.0', 'data.1.0', 'data.1.1'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });
    });

    // ============================================================
    // COMBINED: Both issues together
    // ============================================================

    describe('Combined: Empty objects and nested arrays together', () => {
        it('should handle nested arrays containing empty objects', () => {
            const keys = deepKeys({ data: [[{}]] }, { arrayIndexesAsKeys: true });

            console.log('[Combined] Nested arrays with empty objects:', JSON.stringify(keys));

            // Both bugs apply: nested arrays should expand AND empty objects should emit paths
            // Expected: ['data.0.0']
            assert.deepEqual(keys, ['data.0.0'],
                `Expected ['data.0.0'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });

        it('should handle complex nested structure with empty objects and primitives', () => {
            const keys = deepKeys({
                matrix: [
                    [{ a: 1 }, {}],
                    [2, {}]
                ]
            }, { arrayIndexesAsKeys: true });

            console.log('[Combined] Complex nested structure:', JSON.stringify(keys));

            // Expected: ['matrix.0.0.a', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1']
            assert.deepEqual(keys.sort(), ['matrix.0.0.a', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1'].sort(),
                `Expected ['matrix.0.0.a', 'matrix.0.1', 'matrix.1.0', 'matrix.1.1'], got [${keys.map(k => `'${k}'`).join(', ')}]`);
        });
    });
});
