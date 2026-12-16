const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require('esbuild');
const { combineReducers } = require('redux');

test('mobile store combines its static reducers once, not per startup action', () => {
  let combinations = 0;
  const module = {};
  const source = fs.readFileSync(path.join(__dirname, '../src/redux/mobileReducers.js'), 'utf8');
  vm.runInNewContext(esbuild.transformSync(source, { format: 'cjs' }).code, {
    module,
    require: id => id === 'redux'
      ? { combineReducers: reducers => { combinations++; return combineReducers(reducers); } }
      : (state = 0, action) => state + Number(action.type === id),
  });
  const reduce = module.exports.makeMobileRootReducer();
  let state = reduce(undefined, { type: 'init' });
  for (let i = 0; i < 100; i++) state = reduce(state, { type: 'pages/Mobile/redux/reducers' });
  assert.equal(state.mobile, 100);
  assert.equal(state.sheet, 0);
  assert.equal(reduce(state, { type: 'noop' }), state);
  assert.equal(combinations, 1);
});
