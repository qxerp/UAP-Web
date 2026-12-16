const assert = require('assert');
const Module = require('module');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
});

const EmptyComponent = () => null;
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'ming-ui') {
    return { Icon: ({ icon }) => React.createElement('i', { 'data-icon': icon }) };
  }
  if (request.endsWith('/api/delegation') || request === '../../api/delegation') {
    return { __esModule: true, default: { getList: () => Promise.resolve([]) } };
  }
  if (request === './TodoEntrustList' || request === './TodoEntrustModal') {
    return { __esModule: true, default: EmptyComponent };
  }
  return originalLoad.call(this, request, parent, isMain);
};

global._l = text => text;

const delegationModule = require('../src/pages/workflow/MyProcess/TodoEntrust');
const TodoEntrust = delegationModule.default;

assert.deepStrictEqual(delegationModule.normalizeDelegationList(undefined), []);
assert.deepStrictEqual(delegationModule.normalizeDelegationList({}), []);
assert.deepStrictEqual(delegationModule.normalizeDelegationList([{ id: 'one' }]), [{ id: 'one' }]);

const markup = ReactDOMServer.renderToStaticMarkup(React.createElement(TodoEntrust));
assert.ok(markup.includes('data-icon="lift"'), markup);
assert.ok(markup.includes('委托'), markup);

console.log('workflow todo delegation entry regression passed');
