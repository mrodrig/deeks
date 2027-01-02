'use strict';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { deepKeys, deepKeysFromList } from '../src/deeks';
import assert from 'assert';

describe('deep circular stress (automated)', function () {
    // allow extra time for building large chains on slower CI
    this.timeout(20000);

    it('handles a very deep circular chain without stack overflow', () => {
        const depth = 5000;
        const root: any = { root: true };
        let current = root;
        for (let i = 0; i < depth; i++) {
            const next: any = { ['k' + i]: i };
            current.child = next;
            current = next;
        }

        // close the cycle back to root
        current.child = root;

        const keys = deepKeys(root, { expandNestedObjects: true });

        assert.equal(Array.isArray(keys), true);
        // expect root + depth entries
        assert.equal((keys as string[]).length, depth + 1);
    });

    // Integrate additional coverage-focused tests here so they run under the
    // same "deep circular stress (automated)" section.
    it('deepKeysFromList returns the keys of repeated documents every time', () => {
        const obj: any = { a: 1 };
        const list = [obj, obj];

        const keys = deepKeysFromList(list as object[]);

        assert.equal(Array.isArray(keys), true);
        assert.deepEqual(keys, [['a'], ['a']]);
    });

    it('arrayIndexesAsKeys includes numeric index paths for non-object entries', () => {
        const testObj = {
            list: [{ a: 1 }, 5]
        };

        const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

        assert.equal(Array.isArray(keys), true);
        // expect the object entry to yield 'list.0.a' and the non-object entry to yield 'list.1'
        assert.deepEqual(keys.sort(), ['list.0.a', 'list.1'].sort());
    });

    it('arrayIndexesAsKeys works for primitive-only arrays (index path)', () => {
        const testObj = { arr: [1] };
        const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

        assert.equal(Array.isArray(keys), true);
        assert.deepEqual(keys, ['arr.0']);
    });

    it('arrayIndexesAsKeys works for nested primitive arrays', () => {
        const testObj = { outer: { arr: [1] } };
        const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

        assert.equal(Array.isArray(keys), true);
        assert.deepEqual(keys, ['outer.arr.0']);
    });

    it('arrayIndexesAsKeys returns the keys of every position of an object repeated in an array', () => {
        const shared = { a: 1 };
        const testObj = { arr: [shared, shared] };
        const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

        assert.equal(Array.isArray(keys), true);
        assert.deepEqual(keys, ['arr.0.a', 'arr.1.a']);
    });

    it('returns the keys of a shared nested object at every path', () => {
        const shared: any = { x: 1, y: { z: 2 } };
        const testObj: any = { a: shared, b: shared, c: { d: shared.y } };

        assert.deepEqual(deepKeys(testObj), ['a.x', 'a.y.z', 'b.x', 'b.y.z', 'c.d.z']);
    });

    it('returns the keys of an object shared by several documents for each of them', () => {
        const shared: any = { x: 1 };

        assert.deepEqual(deepKeysFromList([{ a: shared }, { a: shared }, { b: shared }]), [['a.x'], ['a.x'], ['b.x']]);
    });

    it('expandArrayObjects returns the keys of a shared object in every array', () => {
        const shared: any = { x: 1 };

        assert.deepEqual(deepKeys({ a: [shared, shared], b: [shared] }, { expandArrayObjects: true }), ['a.x', 'b.x']);
    });

    it('returns the keys of a shared object next to a circular reference', () => {
        const shared: any = { x: 1 };
        const testObj: any = { a: shared, b: shared };
        testObj.self = testObj;

        assert.deepEqual(deepKeys(testObj), ['a.x', 'b.x']);
    });

    it('returns the keys of a shared object that refers back to the root', () => {
        const root: any = {};
        const shared: any = { value: 1, back: root, child: { x: 1, back: root } };
        root.first = shared;
        root.self = root;
        root.second = shared;

        assert.deepEqual(deepKeys(root), ['first.value', 'first.child.x', 'second.value', 'second.child.x']);

        root.list = [shared, shared];
        assert.deepEqual(deepKeys({ list: root.list }, { arrayIndexesAsKeys: true }).filter((key) => /^list\.\d\.(value|child\.x)$/.test(key)),
            ['list.0.value', 'list.0.child.x', 'list.1.value', 'list.1.child.x']);
    });

    it('only skips the keys that close a circular reference', () => {
        const self: any = { n: 1 };
        self.self = self;
        assert.deepEqual(deepKeys(self), ['n']);
        assert.deepEqual(deepKeys({ a: self, b: self }), ['a.n', 'b.n']);
        assert.deepEqual(deepKeysFromList([self, self]), [['n'], ['n']]);

        const first: any = { n: 1 }, second: any = { n: 2, next: first };
        first.next = second;
        assert.deepEqual(deepKeys({ list: [first, second] }, { arrayIndexesAsKeys: true }), ['list.0.n', 'list.0.next.n', 'list.1.n', 'list.1.next.n']);

        const parent: any = { n: 1, children: [] };
        parent.children.push({ n: 2, parent }, { n: 3, parent });
        assert.deepEqual(deepKeys(parent, { expandArrayObjects: true }), ['n', 'children.n']);
        assert.deepEqual(deepKeys(parent, { arrayIndexesAsKeys: true }), ['n', 'children.0.n', 'children.1.n']);

        const list: any[] = [];
        list.push(list, { n: 1 });
        assert.deepEqual(deepKeys({ list }, { arrayIndexesAsKeys: true }), ['list.0', 'list.1.n']);
    });

    it('returns the keys of a shared object with a circular reference further down', () => {
        const nodes: any[] = [{ n: 1 }, { n: 2 }, { n: 3 }];
        nodes.forEach((node, i) => {
            node.previous = nodes[i - 1];
            node.next = nodes[i + 1];
        });
        const shared = { x: 1, nodes: nodes[0] };
        const keys = deepKeys({ a: shared, b: shared });

        assert.equal(keys.includes('a.nodes.next.next.n'), true);
        assert.equal(keys.includes('b.x'), true);
    });

    it('only follows the arrays of a shared object if they are expanded', () => {
        const first: any = { n: 1 }, second: any = { n: 2, first };
        first.second = second;
        const shared = { child: { x: 1, list: [first] } };
        const testObj = { a: shared, b: shared };

        assert.deepEqual(deepKeys(testObj), ['a.child.x', 'a.child.list', 'b.child.x', 'b.child.list']);
        // the child leads to a circular reference here, so its keys are only returned once
        assert.deepEqual(deepKeys(testObj, { expandArrayObjects: true }), ['a.child.x', 'a.child.list.n', 'a.child.list.second.n']);
    });

    it('ignores circular references in nested arrays that are not expanded', () => {
        const first: any = {}, second: any = { first };
        first.second = second;
        const shared = { child: { x: 1, list: [[first]] } };

        assert.deepEqual(deepKeys({ a: shared, b: shared }, { arrayIndexesAsKeys: true }),
            ['a.child.x', 'a.child.list.0', 'b.child.x', 'b.child.list.0']);
    });

    it('expandArrayObjects handles arrays that repeat the same object at every level', () => {
        let value: any = { leaf: 1 };
        for (let i = 0; i < 50; i++) {
            value = { child: [value, value] };
        }

        assert.deepEqual(deepKeys(value, { expandArrayObjects: true }), ['child.'.repeat(50) + 'leaf']);
    });

    it('handles many objects that all refer to each other', function () {
        this.timeout(5000);
        // Following every path through this grid would take exponential time
        const size = 150;
        const cells: any[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => ({ n: 1 })));
        cells.forEach((row, y) => row.forEach((cell, x) => {
            cell.left = row[x - 1] ?? null;
            cell.right = row[x + 1] ?? null;
            cell.up = cells[y - 1]?.[x] ?? null;
            cell.down = cells[y + 1]?.[x] ?? null;
        }));

        const keys = deepKeys(cells[0][0]);

        // at least each cell once, and the missing neighbors on the four edges
        assert.equal(keys.length >= size * size + 4 * size, true);
    });
});
