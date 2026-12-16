require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }]],
});

const assert = require('assert');
const { parseForbidSuiteIds } = require('../src/pages/NewPrivateDeployment/parseForbidSuites');

assert.deepStrictEqual(parseForbidSuiteIds('1|2|4'), ['1', '2', '4']);
assert.deepStrictEqual(parseForbidSuiteIds('1|5|2'), ['1', '2']);
assert.deepStrictEqual(parseForbidSuiteIds(''), []);
assert.deepStrictEqual(parseForbidSuiteIds(null), []);
assert.deepStrictEqual(parseForbidSuiteIds(undefined), []);
assert.deepStrictEqual(parseForbidSuiteIds([]), []);
assert.deepStrictEqual(parseForbidSuiteIds(['1', '2', '5', '1']), ['1', '2']);
assert.deepStrictEqual(parseForbidSuiteIds(true), []);
assert.deepStrictEqual(parseForbidSuiteIds(false), []);
assert.deepStrictEqual(parseForbidSuiteIds(1), ['1']);
assert.deepStrictEqual(parseForbidSuiteIds(' 2 | 4 '), ['2', '4']);

console.log('parseForbidSuiteIds ok');
