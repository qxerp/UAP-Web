const assert = require('assert');
global._l = text => text;
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'react', 'stage-2'] });
const Module = require('module');
const load = Module._load;
Module._load = function(request, parent, isMain) {
 if (request.startsWith('src/') || request.startsWith('worksheet/')) return {};
 return load.call(this, request, parent, isMain);
};
const { formatControlToServer } = require('../src/components/newCustomFields/tools/utils');
for (const type of [10, 11]) {
 for (const value of [30, '30', true, '{}', '["a"]']) {
  const result = formatControlToServer({ controlId: 'choice', controlName: '选项', type, value });
  assert.strictEqual(result.value, value === '["a"]' ? '["a"]' : '[]');
 }
}
console.log('Actual formatControlToServer rejects malformed option containers without crashing');
