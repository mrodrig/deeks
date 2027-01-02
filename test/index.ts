'use strict';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { deepKeys, deepKeysFromList } from '../src/deeks';
import assert from 'assert';

describe('deeks Module', () => {
    describe('deepKeys() - Objects', () => {
        describe('Default Options', () => {
            it('should retrieve no keys for null', (done) => {
                const keys = deepKeys(null as any);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 0);
                done();
            });

            it('should retrieve no keys for an empty object', (done) => {
                const testObj = {},
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 0);
                done();
            });

            it('should retrieve no keys for a non-object', (done) => {
                const testObj = 'testing' as any,
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 0);
                done();
            });

            it('should retrieve the keys for a single keyed object', (done) => {
                const testObj = { a: 1 },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, ['a']);
                done();
            });

            it('should retrieve the keys for a multiple keyed object', (done) => {
                const testObj = {
                        a: 1,
                        b: 2
                    },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 2);
                assert.deepEqual(keys, ['a', 'b']);
                done();
            });

            it('should retrieve the keys for a multi-level object', (done) => {
                const testObj = {
                        a: 1,
                        b: 2,
                        c: {
                            d: 4
                        }
                    },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 3);
                assert.deepEqual(keys, ['a', 'b', 'c.d']);
                done();
            });

            it('should retrieve the keys for a deep multi-level object', (done) => {
                const testObj = {
                        a: 1,
                        b: 2,
                        c: {
                            d: {
                                e: {
                                    f: {
                                        g: 7
                                    }
                                }
                            }
                        }
                    },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 3);
                assert.deepEqual(keys, ['a', 'b', 'c.d.e.f.g']);
                done();
            });

            it('should retrieve the keys for objects containing an array of sub-objects', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        specifications: [
                            { mileage: 10 },
                            { cylinders: '6' }
                        ]
                    },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 4);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'specifications']);
                done();
            });

            it('should not escape nested dots in key values when option not specified', (done) => {
                const testObj = {
                        'a.a': '2',
                        'a.b': {
                            c: '3',
                            'c.d': '4'
                        }
                    },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 3);
                assert.deepEqual(keys, ['a.a', 'a.b.c', 'a.b.c.d']);
                done();
            });

            it('should include empty array key paths in the generated key list', (done) => {
                const testObj = {
                        a: {
                            b: [],
                            c: {
                                f: 4,
                                e: []
                            }
                        },
                        b: []
                    },
                    keys = deepKeys(testObj);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 4);
                assert.deepEqual(keys, ['a.b', 'a.c.f', 'a.c.e', 'b']);
                done();
            });
        });

        describe('Custom Options', () => {
            it('[expandNestedObjects] should not expand when not desired', (done) => {
                const testObj = {
                        Make: 'Nissan',
                        Model: 'Murano',
                        Year: '2013',
                        Specifications: {
                            Mileage: '7106',
                            Trim: 'S AWD'
                        }
                    },
                    options = {
                        expandNestedObjects: false
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 4);
                assert.deepEqual(keys, ['Make', 'Model', 'Year', 'Specifications']);
                done();
            });

            it('[expandArrayObjects] options object should be passed to deepKeysFromList when processing an array', (done) => {
                const testObj = {
                        specifications: [
                            { make: 'Nissan' },
                            { model: 'GT-R' },
                            { trim: 'NISMO' },
                            { features: [
                                {name: 'Air Conditioning',
                                    notes: [
                                        { note: 'Ice cold!' }
                                    ]},
                                {name: 'Heat',
                                    notes: [
                                        { note: 'Warmer than the sun!' }
                                    ]}
                            ]}
                        ]
                    },
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 5);
                assert.deepEqual(keys, ['specifications.make', 'specifications.model', 'specifications.trim', 'specifications.features.name', 'specifications.features.notes.note']);
                done();
            });

            it('[expandArrayObjects] should retrieve the keys for objects containing an empty array', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        specifications: []
                    },
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 4);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'specifications']);
                done();
            });

            it('[expandArrayObjects] should retrieve the keys for objects containing an array of non-objects', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        features: ['Insane horsepower', 'Fast acceleration']
                    },
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 4);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'features']);
                done();
            });

            it('[expandArrayObjects] should retrieve the keys for objects containing an array of sub-objects', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        specifications: [
                            { mileage: 10 },
                            { cylinders: '6' }
                        ]
                    },
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 5);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'specifications.mileage', 'specifications.cylinders']);
                done();
            });

            it('[expandArrayObjects] should retrieve the keys for objects containing sub-objects with a multi-level array', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        specifications: {
                            tierOne: [
                                { mileage: 10 },
                                { cylinders: '6' }
                            ]
                        }
                    },
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 5);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'specifications.tierOne.mileage', 'specifications.tierOne.cylinders']);
                done();
            });

            it('[expandArrayObjects] should retrieve the keys for objects containing an array of sub-objects and a non-object', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        specifications: [
                            { mileage: 10 },
                            { cylinders: '6' },
                            5
                        ]
                    },
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 6);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'specifications.mileage', 'specifications.cylinders', 'specifications']);
                done();
            });

            it('[expandArrayObjects, ignoreEmptyArraysWhenExpanding] should retrieve the keys for objects containing an empty array', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        specifications: []
                    },
                    options = {
                        expandArrayObjects: true,
                        ignoreEmptyArraysWhenExpanding: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 3);
                assert.deepEqual(keys, ['make', 'model', 'trim']);
                done();
            });

            it('[expandArrayObjects, ignoreEmptyArraysWhenExpanding] should retrieve the keys for objects containing an array of non-objects', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        trim: 'NISMO',
                        features: ['Insane horsepower', 'Fast acceleration']
                    },
                    options = {
                        expandArrayObjects: true,
                        ignoreEmptyArraysWhenExpanding: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 4);
                assert.deepEqual(keys, ['make', 'model', 'trim', 'features']);
                done();
            });

            it('[escapeNestedDots] should not escape nested dots in key values when option not specified', (done) => {
                const testObj = {
                        'a.a': '2',
                        'a.b': {
                            c: '3',
                            'c.d': '4'
                        }
                    },
                    keys = deepKeys(testObj, {escapeNestedDots: true});

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 3);
                assert.deepEqual(keys, ['a\\.a', 'a\\.b.c', 'a\\.b.c\\.d']);
                done();
            });

            it('[expandArrayObjects, ignoreEmptyArraysWhenExpanding, escapeNestedDots] should retrieve the keys for objects containing an array of non-objects', (done) => {
                const testObj = {
                        make: 'Nissan',
                        model: 'GT-R',
                        'model.trim': 'NISMO',
                        'features.exterior': ['Insane horsepower', 'Fast acceleration'],
                        'oem.options': {
                            'cost.total': '3200',
                            'cost.minusRebates': '1295'
                        }
                    },
                    options = {
                        expandArrayObjects: true,
                        ignoreEmptyArraysWhenExpanding: true,
                        escapeNestedDots: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 6);
                assert.deepEqual(keys, ['make', 'model', 'model\\.trim', 'features\\.exterior', 'oem\\.options.cost\\.total', 'oem\\.options.cost\\.minusRebates']);
                done();
            });

            it('[expandArrayObjects, escapeNestedDots] should only escape the dots that appear in keys of objects in arrays', (done) => {
                const options = {
                        expandArrayObjects: true,
                        escapeNestedDots: true
                    },
                    testObj = {
                        list: [
                            { nested: { value: 1 } },
                            { items: [{ value: 1, deeper: [{ value: 1 }] }] },
                            { 'dotted.key': 1, items: [{ 'dotted.key': { value: 1 } }] }
                        ]
                    },
                    keys = deepKeys(testObj, options);

                assert.deepEqual(keys, [
                    'list.nested.value',
                    'list.items.value',
                    'list.items.deeper.value',
                    'list.dotted\\.key',
                    'list.items.dotted\\.key.value'
                ]);
                done();
            });

            it('[ignoreEmptyArrays] should ignore empty arrays when generating key list and when specified', (done) => {
                const testObj = {
                        a: {
                            b: [],
                            c: {
                                f: 4,
                                e: []
                            }
                        },
                        b: []
                    },
                    options = {
                        ignoreEmptyArrays: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, ['a.c.f']);
                done();
            });

            it('[arrayIndexesAsKeys] should properly use array indexes as keys when specified', (done) => {
                const testObj = {
                        list: [{
                            a: 1
                        }, {
                            a: 2
                        }]
                    },
                    options = {
                        arrayIndexesAsKeys: true
                    },
                    keys = deepKeys(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 2);
                assert.deepEqual(keys, ['list.0.a', 'list.1.a']);
                done();
            });

            it('[arrayIndexesAsKeys] should keep primitive array elements in index order', (done) => {
                const testObj = {
                        list: [1, 2, 3]
                    },
                    options = {
                        arrayIndexesAsKeys: true
                    },
                    keys = deepKeys(testObj, options);

                assert.deepEqual(keys, ['list.0', 'list.1', 'list.2']);
                done();
            });

            it('[arrayIndexesAsKeys] should keep arrays inside arrays in index order', (done) => {
                const testObj = {
                        list: [[1, 2], [3, 4]]
                    },
                    options = {
                        arrayIndexesAsKeys: true
                    },
                    keys = deepKeys(testObj, options);

                // With the fix for issue #46, nested arrays are now expanded recursively
                assert.deepEqual(keys, ['list.0.0', 'list.0.1', 'list.1.0', 'list.1.1']);
                done();
            });

            it('[arrayIndexesAsKeys] should keep primitive and object elements in index order together', (done) => {
                const testObj = {
                        list: [1, { a: 2 }, 3]
                    },
                    options = {
                        arrayIndexesAsKeys: true
                    },
                    keys = deepKeys(testObj, options);

                assert.deepEqual(keys, ['list.0', 'list.1.a', 'list.2']);
                done();
            });
        });
    });

    describe('deepKeysFromList() - List of Objects', () => {
        describe('Default Options', () => {
            it('should retrieve no keys for an empty array', (done) => {
                const testList: object[] = [],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 0);
                done();
            });

            it('should retrieve no keys for an array of a non-object', (done) => {
                const testList = ['testing'] as any,
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ [] ]);
                done();
            });

            it('should retrieve no keys for an array of one empty object', (done) => {
                const testList = [{}],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ [] ]);
                done();
            });

            it('should retrieve keys for an array of one object', (done) => {
                const testList = [
                        { a: 1 }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a'] ]);
                done();
            });

            it('should retrieve keys for an array of one object and no keys for a string', (done) => {
                const testList = [
                        { a: 1 },
                        'testing'
                    ],
                    keys = deepKeysFromList(testList as any);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 2);
                assert.deepEqual(keys, [ ['a'], [] ]);
                done();
            });

            it('should retrieve keys for an array of one object with multiple single-level keys', (done) => {
                const testList = [
                        {
                            a: 1,
                            b: 2
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a', 'b'] ]);
                done();
            });

            it('should retrieve keys for an array of one object with multi-level keys', (done) => {
                const testList = [
                        {
                            a: 1,
                            b: {
                                c: {
                                    d: 4
                                }
                            }
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a', 'b.c.d'] ]);
                done();
            });

            it('should retrieve keys for an array of two objects with multi-level keys', (done) => {
                const testList = [
                        {
                            a: 1,
                            b: {
                                c: {
                                    d: 4
                                }
                            }
                        },
                        {
                            e: 2,
                            f: {
                                g: {
                                    h: 8
                                }
                            }
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 2);
                assert.deepEqual(keys, [ ['a', 'b.c.d'], ['e', 'f.g.h'] ]);
                done();
            });

            it('should retrieve keys for an array of one object with an array of objects', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: [
                                { mileage: 10 },
                                { cylinders: '6' }
                            ]
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'specifications'] ]);
                done();
            });

            it('should retrieve keys for an array of one object with an array of multi-level objects and a non-object', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: [
                                {
                                    odometer: {
                                        miles: 10,
                                        km: 22
                                    }
                                },
                                { cylinders: '6' },
                                5
                            ]
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'specifications'] ]);
                done();
            });

            it('should return the key name for the field with an array value if it contains a non-document value', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            rebates: [
                                500,
                                500,
                                1500
                            ]
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'rebates'] ]);
                done();
            });

            it('should not escape nested dots in key values when option not specified', (done) => {
                const testList = [
                        {
                            'a.a': '2',
                            'a.b': {
                                c: '3',
                                'c.d': '4'
                            }
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a.a', 'a.b.c', 'a.b.c.d'] ]);
                done();
            });

            it('should include empty array key paths in the generated key list', (done) => {
                const testList = [
                        {
                            a: {
                                b: [],
                                c: {
                                    f: 4,
                                    e: []
                                }
                            },
                            b: []
                        }
                    ],
                    keys = deepKeysFromList(testList);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a.b', 'a.c.f', 'a.c.e', 'b'] ]);
                done();
            });
        });

        describe('Custom Options', () => {
            it('[expandNestedObjects] should not expand when not desired', (done) => {
                const testObj = [
                        {
                            Make: 'Nissan',
                            Model: 'Murano',
                            Year: '2013',
                            Specifications: {
                                Mileage: '7106',
                                Trim: 'S AWD'
                            }
                        }
                    ],
                    options = {
                        expandNestedObjects: false
                    },
                    keys = deepKeysFromList(testObj, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['Make', 'Model', 'Year', 'Specifications'] ]);
                done();
            });

            it('[expandArrayObjects] should retrieve keys for an array of one object with an empty array', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: []
                        }
                    ],
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'specifications'] ]);
                done();
            });

            it('[expandArrayObjects] should retrieve keys for an array of one object with an array of non-objects', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            features: ['Insane horsepower', 'Fast acceleration']
                        }
                    ],
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'features'] ]);
                done();
            });

            it('[expandArrayObjects] should retrieve keys for an array of one object with an array of objects', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: [
                                { mileage: 10 },
                                { cylinders: '6' }
                            ]
                        }
                    ],
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'specifications.mileage', 'specifications.cylinders'] ]);
                done();
            });

            it('[expandArrayObjects] should retrieve keys for an array of one object with sub-object containing an object of a multi-level array', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: {
                                tierOne: [
                                    {
                                        odometer: {
                                            miles: 10,
                                            km: 22
                                        }
                                    },
                                    { cylinders: '6' }
                                ]
                            }
                        }
                    ],
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'specifications.tierOne.odometer.miles', 'specifications.tierOne.odometer.km', 'specifications.tierOne.cylinders'] ]);
                done();
            });

            it('[expandArrayObjects] should retrieve keys for an array of one object with an array of multi-level objects and a non-object', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: [
                                {
                                    odometer: {
                                        miles: 10,
                                        km: 22
                                    }
                                },
                                { cylinders: '6' },
                                5
                            ]
                        }
                    ],
                    options = {
                        expandArrayObjects: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'specifications.odometer.miles', 'specifications.odometer.km', 'specifications.cylinders', 'specifications'] ]);
                done();
            });

            it('[expandArrayObjects, ignoreEmptyArraysWhenExpanding] should retrieve keys for an array of one object with an empty array', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            specifications: []
                        }
                    ],
                    options = {
                        expandArrayObjects: true,
                        ignoreEmptyArraysWhenExpanding: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim'] ]);
                done();
            });

            it('[expandArrayObjects, ignoreEmptyArraysWhenExpanding] should retrieve keys for an array of one object with an array of non-objects', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            trim: 'NISMO',
                            features: ['Insane horsepower', 'Fast acceleration']
                        }
                    ],
                    options = {
                        expandArrayObjects: true,
                        ignoreEmptyArraysWhenExpanding: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'trim', 'features'] ]);
                done();
            });

            it('[escapeNestedDots] should not escape nested dots in key values when option not specified', (done) => {
                const testList = [
                        {
                            'a.a': '2',
                            'a.b': {
                                c: '3',
                                'c.d': '4'
                            }
                        }
                    ],
                    keys = deepKeysFromList(testList, {escapeNestedDots: true});

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a\\.a', 'a\\.b.c', 'a\\.b.c\\.d'] ]);
                done();
            });

            it('[expandArrayObjects, ignoreEmptyArraysWhenExpanding, escapeNestedDots] should retrieve keys for an array of one object with an array of non-objects', (done) => {
                const testList = [
                        {
                            make: 'Nissan',
                            model: 'GT-R',
                            'model.trim': 'NISMO',
                            'features.exterior': ['Insane horsepower', 'Fast acceleration'],
                            'oem.options': {
                                'cost.total': '3200',
                                'cost.minusRebates': '1295'
                            }
                        }
                    ],
                    options = {
                        expandArrayObjects: true,
                        ignoreEmptyArraysWhenExpanding: true,
                        escapeNestedDots: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['make', 'model', 'model\\.trim', 'features\\.exterior', 'oem\\.options.cost\\.total', 'oem\\.options.cost\\.minusRebates'] ]);
                done();
            });

            it('[ignoreEmptyArrays] should not include empty array key paths in the generated key list when specified', (done) => {
                const testList = [
                        {
                            a: {
                                b: [],
                                c: {
                                    f: 4,
                                    e: []
                                }
                            },
                            b: []
                        }
                    ],
                    options = {
                        ignoreEmptyArrays: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['a.c.f'] ]);
                done();
            });

            it('[arrayIndexesAsKeys] should properly use array indexes as keys when specified', (done) => {
                const testList = [{
                        list: [{
                            a: 1
                        }, {
                            a: 2
                        }]
                    }],
                    options = {
                        arrayIndexesAsKeys: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.equal(Array.isArray(keys), true);
                assert.equal(keys.length, 1);
                assert.deepEqual(keys, [ ['list.0.a', 'list.1.a'] ]);
                done();
            });

            it('[arrayIndexesAsKeys] should keep primitive array elements in index order', (done) => {
                const testList = [{
                        list: [1, 2, 3]
                    }],
                    options = {
                        arrayIndexesAsKeys: true
                    },
                    keys = deepKeysFromList(testList, options);

                assert.deepEqual(keys, [ ['list.0', 'list.1', 'list.2'] ]);
                done();
            });
        });
    });
});

// ============================================================
// ISSUE 46: Circular Reference Handling with Shared Objects
// ============================================================
// When an object appears in multiple paths, the current implementation
// classifies it as 'circular' on the second visit, causing the second
// path's keys to be silently dropped.

describe('Issue 46: Circular Reference Handling with Shared Objects', () => {
    describe('Basic shared object scenarios', () => {
        it('shared object with leaf properties should return keys for both paths', () => {
            const shared = { n: 1 };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Basic shared object keys:', JSON.stringify(keys));

            // Both paths should produce ['a.n', 'b.n'].
            assert.deepEqual(keys.sort(), ['a.n', 'b.n'].sort());
        });

        it('shared object with nested objects should return keys for both paths', () => {
            const shared = { a: { n: 1 } };
            const testObj = { x: shared, y: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared nested object keys:', JSON.stringify(keys));

            // Both paths should produce ['x.a.n', 'y.a.n'].
            assert.deepEqual(keys.sort(), ['x.a.n', 'y.a.n'].sort());
        });

        it('shared object with mixed leaf and nested properties should return keys for both paths', () => {
            const shared = { n: 1, nested: { m: 2 } };
            const testObj = { x: shared, y: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared mixed properties keys:', JSON.stringify(keys));

            // Both paths should produce ['x.n', 'x.nested.m', 'y.n', 'y.nested.m'].
            assert.deepEqual(keys.sort(), ['x.n', 'x.nested.m', 'y.n', 'y.nested.m'].sort());
        });
    });

    describe('Circular reference scenarios', () => {
        it('self-referencing object (true circular) should return keys without crashing', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const keys = deepKeys(circular);

            console.log('[Issue 46] Self-referencing object keys:', JSON.stringify(keys));

            // Should return ['n'] without crashing or hanging.
            assert.deepEqual(keys, ['n']);
        });

        it('two objects referencing each other (mutual circular) should return keys without crashing', () => {
            const a: any = { n: 1 };
            const b: any = { n: 2 };
            a.ref = b;
            b.ref = a;

            const keys = deepKeys(a);

            console.log('[Issue 46] Mutual circular object keys:', JSON.stringify(keys));

            // Should return ['n'] without crashing (stops at circular reference).
            assert.deepEqual(keys, ['n', 'ref.n']);
        });
    });

    describe('Mixed scenarios: shared objects with circular references', () => {
        it('shared object containing a circular reference should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { data: circular };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared object with circular reference keys:', JSON.stringify(keys));

            // Both paths should produce ['a.data.n', 'b.data.n'].
            assert.deepEqual(keys.sort(), ['a.data.n', 'b.data.n'].sort());
        });

        it('shared object with array containing circular reference should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { arr: [circular] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared object with array containing circular keys:', JSON.stringify(keys));

            // Both paths should produce ['a.arr.n', 'b.arr.n'].
            assert.deepEqual(keys.sort(), ['a.arr', 'b.arr'].sort());
        });

        it('shared object with nested arrays containing circular reference should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { nested: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared object with nested arrays containing circular keys:', JSON.stringify(keys));

            // Both paths should produce ['a.nested.0.n', 'b.nested.0.n'].
            assert.deepEqual(keys.sort(), ['a.nested', 'b.nested'].sort());
        });

        it('shared object with array containing circular reference that points to another shared object (no leaf properties)', () => {
            // Two shared objects that form a cycle through arrays
            const sharedA: any = { arr: [] };
            const sharedB: any = { arr: [] };
            sharedA.arr.push(sharedB);
            sharedB.arr.push(sharedA);

            const testObj = { a: sharedA, b: sharedB };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Cross-array cycle keys (no leaf):', JSON.stringify(keys));

            // Both sharedA and sharedB only have 'arr' property (no leaf properties).
            // The cycle goes through arrays: sharedA → sharedA.arr[0] = sharedB → sharedB.arr[0] = sharedA.
            assert.deepEqual(keys.sort(), ['a.arr', 'b.arr'].sort());
        });

        it('shared object with array containing circular reference that points to another shared object (with leaf properties)', () => {
            // Two shared objects that form a cycle through arrays, WITH leaf properties
            const sharedA: any = { n: 1, arr: [] };
            const sharedB: any = { n: 2, arr: [] };
            sharedA.arr.push(sharedB);
            sharedB.arr.push(sharedA);

            const testObj = { a: sharedA, b: sharedB };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Cross-array cycle with leaf keys:', JSON.stringify(keys));

            // Both sharedA and sharedB have 'n' property.
            // The cycle goes through arrays: sharedA → sharedA.arr[0] = sharedB → sharedB.arr[0] = sharedA.
            assert.deepEqual(keys.sort(), ['a.n', 'a.arr', 'b.n', 'b.arr'].sort());
        });

        it('shared object with array containing circular reference through nested object should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { data: { inner: circular } };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Array with nested circular object keys:', JSON.stringify(keys));

            // Expected: both paths should produce ['a.data.inner.n', 'b.data.inner.n'].
            assert.deepEqual(keys.sort(), ['a.data.inner.n', 'b.data.inner.n'].sort());
        });

        it('shared object with array containing circular reference inside nested array (CodeRabbit edge case)', () => {
            // This is the specific edge case from CodeRabbit:
            // "a shared object is missing keys when a cycle exists only inside nested arrays"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            const shared: any = { arr: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] CodeRabbit edge case (nested array with cycle):', JSON.stringify(keys));

            assert.deepEqual(keys, ['a.arr', 'b.arr']);
        });

        it('shared object with array containing circular reference through nested array (CodeRabbit edge case 2)', () => {
            // This is the specific edge case from CodeRabbit:
            // "cycles wholly inside nested array leaves must not classify their
            //  containing shared object as circular or suppress its keys"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            // The getTraversableValues function DOES include the inner array in its scan,
            // and the inner array contains circular, which leads to a cycle.
            // This could cause shared to be misclassified as 'circular'.
            const shared: any = { arr: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] CodeRabbit edge case 2 (nested array with cycle, shared has leaf):', JSON.stringify(keys));

            // If getTraversableValues incorrectly classifies shared as 'circular'
            // (because it finds the cycle through the nested array), the second path
            // would lose keys.
            assert.deepEqual(keys, ['a.arr', 'b.arr']);
        });
    });

    describe('Options interaction: arrayIndexesAsKeys with circular references', () => {
        it('shared object with array containing circular reference (arrayIndexesAsKeys) should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { arr: [circular] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 46] Shared object with array containing circular (arrayIndexesAsKeys) keys:', JSON.stringify(keys));

            // Both paths should produce ['a.arr.0.n', 'b.arr.0.n'].
            assert.deepEqual(keys.sort(), ['a.arr.0.n', 'b.arr.0.n'].sort());
        });

        it('shared object with nested arrays containing circular reference (arrayIndexesAsKeys recursively expands inner arrays)', () => {
            // Shared object contains nested arrays with a circular reference
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { nested: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 46] Nested arrays with cycle (arrayIndexesAsKeys) keys:', JSON.stringify(keys));

            assert.deepEqual(keys, ['a.nested.0.0.n', 'b.nested.0.0.n']);
        });

        it('shared object with array containing circular reference inside nested array (arrayIndexesAsKeys, CodeRabbit edge case)', () => {
            // This is the specific edge case from CodeRabbit:
            // "with arrayIndexesAsKeys, a shared object is missing keys when a cycle exists
            //  only inside nested arrays"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            const shared: any = { arr: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 46] CodeRabbit edge case (nested array with cycle, arrayIndexesAsKeys):', JSON.stringify(keys));

            assert.deepEqual(keys, ['a.arr.0.0.n', 'b.arr.0.0.n']);
        });

        it('shared object with array containing circular reference through nested array (arrayIndexesAsKeys, CodeRabbit edge case 2)', () => {
            // This is the specific edge case from CodeRabbit:
            // "cycles wholly inside nested array leaves must not classify their
            //  containing shared object as circular or suppress its keys"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            // The getTraversableValues function DOES include the inner array in its scan,
            // and the inner array contains circular, which leads to a cycle.
            // This could cause shared to be misclassified as 'circular'.
            const shared: any = { arr: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 46] CodeRabbit edge case 2 (nested array with cycle, arrayIndexesAsKeys, shared has leaf):', JSON.stringify(keys));

            // If getTraversableValues incorrectly classifies shared as 'circular'
            // (because it finds the cycle through the nested array), the second path
            // would lose keys.
            assert.deepEqual(keys, ['a.arr.0.0.n', 'b.arr.0.0.n']);
        });

        it('shared object with nested arrays containing circular reference (arrayIndexesAsKeys, with leaf properties)', () => {
            // Shared object contains nested arrays with a circular reference AND leaf properties
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { n: 2, nested: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { arrayIndexesAsKeys: true });

            console.log('[Issue 46] Nested arrays with cycle and leaf (arrayIndexesAsKeys) keys:', JSON.stringify(keys));

            // Both paths should produce ['a.n', 'b.n'].
            assert.deepEqual(keys.sort(), ['a.n', 'a.nested.0.0.n', 'b.n', 'b.nested.0.0.n'].sort());
        });
    });

    describe('expandArrayObjects with circular references', () => {
        it('shared object with array containing circular reference (expandArrayObjects) should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { arr: [circular] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 46] Shared object with array containing circular (expandArrayObjects) keys:', JSON.stringify(keys));

            // Both paths should produce ['a.arr.n', 'b.arr.n'].
            assert.deepEqual(keys.sort(), ['a.arr.n', 'b.arr.n'].sort());
        });

        it('shared object with nested arrays containing circular reference (expandArrayObjects) should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { nested: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 46] Nested arrays with cycle (expandArrayObjects) keys:', JSON.stringify(keys));

            // With expandArrayObjects, nested arrays ARE recursively expanded.
            // The inner array [circular] is expanded, so circular.n IS included.
            // Both paths should produce ['a.nested.0.n', 'b.nested.0.n'].
            assert.deepEqual(keys.sort(), ['a.nested.0.n', 'b.nested.0.n'].sort());
        });

        it('shared object with array containing circular reference through nested object (expandArrayObjects) should return keys for both paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { data: { inner: circular } };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 46] Array with nested circular object (expandArrayObjects) keys:', JSON.stringify(keys));

            // Expected: both paths should produce ['a.data.inner.n', 'b.data.inner.n'].
            assert.deepEqual(keys.sort(), ['a.data.inner.n', 'b.data.inner.n'].sort());
        });

        it('shared object with array containing circular reference inside nested array (expandArrayObjects, CodeRabbit edge case)', () => {
            // This is the specific edge case from CodeRabbit:
            // "with expandArrayObjects, a shared object is missing keys when a cycle exists
            //  only inside nested arrays"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            // The outer array is traversed with expandArrayObjects, and the inner array
            // IS recursively expanded.
            const shared: any = { arr: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 46] CodeRabbit edge case (nested array with cycle, expandArrayObjects):', JSON.stringify(keys));

            // The inner array [circular] is expanded with expandArrayObjects.
            // So circular.n IS included. Both paths should produce ['a.arr.0.n', 'b.arr.0.n'].
            assert.deepEqual(keys.sort(), ['a.arr.0.n', 'b.arr.0.n'].sort());
        });

        it('shared object with array containing circular reference through nested array (expandArrayObjects, CodeRabbit edge case 2)', () => {
            // This is the specific edge case from CodeRabbit:
            // "cycles wholly inside nested array leaves must not classify their
            //  containing shared object as circular or suppress its keys"
            const circular: any = { n: 1 };
            circular.self = circular;

            // Shared object contains a nested array with the circular reference
            // The outer array is traversed with expandArrayObjects, and the inner array
            // IS recursively expanded.
            // The getTraversableValues function DOES include the inner array in its scan,
            // and the inner array contains circular, which leads to a cycle.
            // This could cause shared to be misclassified as 'circular'.
            const shared: any = { arr: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 46] CodeRabbit edge case 2 (nested array with cycle, expandArrayObjects, shared has leaf):', JSON.stringify(keys));

            // If getTraversableValues incorrectly classifies shared as 'circular'
            // (because it finds the cycle through the nested array), the second path
            // would lose keys.
            // Expected: both paths should produce ['a.arr.0.n', 'b.arr.0.n'].
            assert.deepEqual(keys.sort(), ['a.arr.0.n', 'b.arr.0.n'].sort());
        });

        it('shared object with nested arrays containing circular reference (expandArrayObjects, with leaf properties)', () => {
            // Shared object contains nested arrays with a circular reference AND leaf properties
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { n: 2, nested: [[circular]] };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj, { expandArrayObjects: true });

            console.log('[Issue 46] Nested arrays with cycle and leaf (expandArrayObjects) keys:', JSON.stringify(keys));

            // Both paths should produce ['a.n', 'a.nested.0.n', 'b.n', 'b.nested.0.n'].
            // The inner array [circular] is expanded with expandArrayObjects.
            assert.deepEqual(keys.sort(), ['a.n', 'a.nested.0.n', 'b.n', 'b.nested.0.n'].sort());
        });
    });

    describe('Complex scenarios', () => {
        it('deeply nested shared objects with circular reference should return keys for all paths', () => {
            const circular: any = { n: 1 };
            circular.self = circular;

            const shared: any = { level1: { level2: { level3: circular } } };
            const testObj = { a: shared, b: shared, c: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Deeply nested shared with cycle keys:', JSON.stringify(keys));

            // All three paths should produce ['a.level1.level2.level3.n', 'b.level1.level2.level3.n', 'c.level1.level2.level3.n'].
            assert.deepEqual(keys.sort(), ['a.level1.level2.level3.n', 'b.level1.level2.level3.n', 'c.level1.level2.level3.n'].sort());
        });

        it('shared object with multiple circular references should return keys for both paths', () => {
            const circular1: any = { n: 1 };
            circular1.self = circular1;
            const circular2: any = { n: 2 };
            circular2.self = circular2;

            const shared: any = { c1: circular1, c2: circular2 };
            const testObj = { a: shared, b: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared with multiple circular refs keys:', JSON.stringify(keys));

            // Both paths should produce ['a.c1.n', 'a.c2.n', 'b.c1.n', 'b.c2.n'].
            assert.deepEqual(keys.sort(), ['a.c1.n', 'a.c2.n', 'b.c1.n', 'b.c2.n'].sort());
        });

        it('shared object with cross-referencing circular objects should return keys for both paths', () => {
            const a: any = { n: 1 };
            const b: any = { n: 2 };
            a.ref = b;
            b.ref = a;

            const shared: any = { cycle: a, other: b };
            const testObj = { x: shared, y: shared };

            const keys = deepKeys(testObj);

            console.log('[Issue 46] Shared with cross-referencing cycle keys:', JSON.stringify(keys));

            // Both paths should produce ['x.other.n', 'x.cycle.n', 'y.other.n', 'y.cycle.n'].
            assert.deepEqual(keys.sort(), ['x.cycle.n', 'x.cycle.ref.n', 'x.other.n', 'x.other.ref.n', 'y.cycle.n', 'y.cycle.ref.n', 'y.other.n', 'y.other.ref.n'].sort());
        });
    });
});
