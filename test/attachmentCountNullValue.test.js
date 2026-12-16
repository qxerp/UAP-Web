const assert = require('assert');
const Module = require('module');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
  plugins: ['transform-decorators-legacy'],
});

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (
    parent &&
    /components\/newCustomFields\/tools\/utils\.js$/.test(parent.filename) &&
    request !== 'lodash' &&
    request !== 'moment' &&
    request !== 'src/utils/subtableCount'
  ) {
    return new Proxy(
      {},
      {
        get: (_, key) => {
          if (key === '__esModule') return true;
          if (key === 'RELATE_RECORD_SHOW_TYPE') return { TABLE: 2 };
          return () => undefined;
        },
      },
    );
  }
  return originalLoad.call(this, request, parent, isMain);
};

const { renderCount } = require('../src/components/newCustomFields/tools/utils');

assert.doesNotThrow(() => renderCount({ type: 14, value: 'null', advancedSetting: {} }));
assert.strictEqual(renderCount({ type: 14, value: 'null', advancedSetting: {} }), null);

console.log('attachment null count regression passed');

const snapshot = JSON.stringify([[{controlId:'name',value:'aaa'}],[{controlId:'name',value:'bbb'}]]);
assert.strictEqual(renderCount({type:34,value:{num:snapshot,action:'reset'},advancedSetting:{}}), '(2)', '取消子表编辑后只能显示行数，不能泄露原始 JSON');

const { getSubtableCount } = require('../src/utils/subtableCount');
assert.strictEqual(getSubtableCount('2'), 2);
assert.strictEqual(getSubtableCount({num: 0, action:'reset'}), 0);
assert.strictEqual(getSubtableCount({num: '[]', action:'reset'}), 0);
assert.strictEqual(getSubtableCount({num: 'broken JSON', action:'reset'}), undefined);
assert.strictEqual(getSubtableCount(snapshot), 2);
