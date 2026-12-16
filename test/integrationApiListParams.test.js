const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});

global.localStorage = {
  getItem: key => (key === 'currentProjectId' ? 'undefined' : null),
};

const { buildGetApiListParams } = require('../src/pages/integration/util');

assert.strictEqual(typeof buildGetApiListParams, 'function', 'getApiList should have a shared parameter builder');
assert.deepStrictEqual(
  buildGetApiListParams({
    companyId: localStorage.getItem('currentProjectId'),
    relationId: 'connection-1',
    pageIndex: 1,
    pageSize: 100000,
    keyword: '',
  }),
  {
    relationId: 'connection-1',
    pageIndex: 1,
    pageSize: 100000,
    keyword: '',
  },
  'getApiList params must not trust tenant identity from localStorage',
);

console.log('integration getApiList params regression passed');
