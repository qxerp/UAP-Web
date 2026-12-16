const assert = require('assert');
const { ensureArray } = require('../src/pages/AppHomepage/collectionUtils');

assert.deepStrictEqual(ensureArray(null), []);
assert.deepStrictEqual(ensureArray(undefined), []);
assert.deepStrictEqual(ensureArray({}), []);
assert.deepStrictEqual(ensureArray(['project']), ['project']);

console.log('homepage nullable collection regression passed');
