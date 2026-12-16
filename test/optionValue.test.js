const assert = require('assert');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const { formatOptionValueForSubmit, parseOptionValue } = require('../src/components/newCustomFields/tools/optionValue');
const legacy = [{ key: 'shift-middle', value: '中班' }, 'other:临时班', { value: '无可用键' }, { key: {} }];
assert.deepStrictEqual(parseOptionValue(JSON.stringify(legacy)), ['shift-middle', 'other:临时班']);
assert.deepStrictEqual(parseOptionValue(legacy), ['shift-middle', 'other:临时班']);
for (const value of [30, '30', true, 'true', {}, '{}', null, undefined]) {
 assert.strictEqual(formatOptionValueForSubmit(value), '[]');
}
assert.strictEqual(formatOptionValueForSubmit('["a","b"]'), '["a","b"]');
assert.strictEqual(formatOptionValueForSubmit(['a', 30, null]), '["a"]');
assert.strictEqual(formatOptionValueForSubmit('"a"'), '["a"]');
assert.strictEqual(formatOptionValueForSubmit('a'), '["a"]');
const added = JSON.parse(formatOptionValueForSubmit('["add_new"]'));
assert.deepStrictEqual(JSON.parse(added[0]), { color: '#2196f3', value: 'new' });
console.log('Option submit handles malformed scalar values and preserves selected options');
