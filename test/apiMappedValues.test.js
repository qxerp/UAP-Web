const assert = require('assert');
const Module = require('module');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const load = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === 'src/pages/widgetConfig/util/setting.js') return {};
  if (request === 'src/components/newCustomFields/tools/filterFn.js') return {};
  return load.call(this, request, parent, isMain);
};
const { formatApiMappedControlValue, updateApiMappedControlValue, handleUpdateApi } = require('../src/components/newCustomFields/widgets/Search/util');
for (const value of [true, 'true', 1, '1']) assert.strictEqual(formatApiMappedControlValue({ type: 36 }, value), '1');
for (const value of [false, 'false', 0, '0']) assert.strictEqual(formatApiMappedControlValue({ type: 36 }, value), '0');
assert.strictEqual(formatApiMappedControlValue({ type: 36 }, ''), '');
assert.strictEqual(formatApiMappedControlValue({ type: 2 }, false), 'false');
assert.strictEqual(formatApiMappedControlValue({ type: 2 }, 0), '0');
assert.strictEqual(formatApiMappedControlValue({ type: 2 }, 'hello world'), 'hello world');
console.log('API mapped check/text values passed');

const messages = [];
global._l = text => text;
global.alert = message => messages.push(message);
let changes = [];
const numeric = { type: 6, controlId: 'number', controlName: '数值' };
for (const invalid of ['1.0.0', true, {}, [], Infinity, 'Infinity', 'abc']) {
 assert.strictEqual(updateApiMappedControlValue(numeric, invalid, (...args) => changes.push(args)), false);
}
assert.strictEqual(changes.length, 0);
for (const valid of [30, 0, '30', '-1.5', '', null]) {
 assert.strictEqual(updateApiMappedControlValue(numeric, valid, (...args) => changes.push(args)), true);
}
assert.strictEqual(changes.length, 6);
assert.strictEqual(messages.length, 7);
console.log('Invalid numeric API values preserve existing form value');

global.safeParse = value => JSON.parse(value);
const updates = [];
handleUpdateApi({
 advancedSetting: { responsemap: JSON.stringify([{ cid: 'number' }, { cid: 'text' }]) },
 formData: [numeric, { type: 2, controlId: 'text' }],
 onChange: (...args) => updates.push(args),
}, { number: '1.0.0', text: 'hello world' });
assert.deepStrictEqual(updates, [['hello world', 'text', false]]);
console.log('API mapping rejects invalid numeric field and continues valid fields');
assert.strictEqual(formatApiMappedControlValue({ type: 2 }, { enabled: true, count: 30 }), '{"enabled":true,"count":30}');
assert.strictEqual(formatApiMappedControlValue({ type: 2 }, {}), '{}');
const choice = { type: 11, controlId: 'choice', controlName: '单选', options: [{ key: 'a', value: '选项1' }, { key: 'b', value: '选项2' }] };
const choiceUpdates = [];
assert.strictEqual(updateApiMappedControlValue(choice, 30, (...args) => choiceUpdates.push(args)), false);
assert.strictEqual(choiceUpdates.length, 0);
assert.strictEqual(updateApiMappedControlValue(choice, '选项2', (...args) => choiceUpdates.push(args)), true);
assert.strictEqual(choiceUpdates[0][0], '["b"]');
assert.strictEqual(updateApiMappedControlValue(choice, '["a"]', (...args) => choiceUpdates.push(args)), true);
assert.strictEqual(choiceUpdates[1][0], '["a"]');
assert.strictEqual(updateApiMappedControlValue(choice, '["a","b"]', (...args) => choiceUpdates.push(args)), false);
console.log('JSON text and API option matching passed');

// PBC input maps must retain explicit zero and false, both static and dynamic.
global._ = require('lodash');
global.safeParse = value => typeof value === 'string' ? JSON.parse(value || '[]') : value;
const { getParamsByConfigs } = require('../src/components/newCustomFields/widgets/Search/util');
assert.deepStrictEqual(getParamsByConfigs([
 { id: 'zero', type: 6, defsource: '[{"staticValue":0}]' },
 { id: 'flag', type: 36, defsource: '[{"staticValue":false}]' },
 { id: 'number', type: 6, defsource: '[{"cid":"n"}]' },
 { id: 'boolean', type: 36, defsource: '[{"cid":"b"}]' },
], [{ controlId: 'n', type: 6, value: 0 }, { controlId: 'b', type: 36, value: false }]),
{ zero: '0', flag: false, number: '0', boolean: false });
console.log('PBC zero and false input mapping passed');
