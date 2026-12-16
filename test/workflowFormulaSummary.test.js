const assert = require('assert');
const Module = require('module');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require.extensions['.less'] = () => {};
require.extensions['.css'] = () => {};
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
  plugins: ['transform-decorators-legacy'],
});

global._l = text => text;
global._ = require('lodash');
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (
    request === '../components' &&
    parent &&
    /WorkflowSettings\/EditFlow\/Formula\/index\.jsx$/.test(parent.filename)
  ) {
    return {
      CreateNode: () => null,
      NodeOperate: () => null,
    };
  }
  if (
    request === 'src/pages/worksheet/util' &&
    parent &&
    /WorkflowSettings\/EditFlow\/Formula\/index\.jsx$/.test(parent.filename)
  ) {
    return { SUMMARY_LIST: [] };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const Formula = require('../src/pages/workflow/WorkflowSettings/EditFlow/Formula').default;

const component = new Formula({
  item: {
    actionId: '106',
    formulaValue:
      'CONCAT($6a6a978902024f4a9fccadc1-94b4dd0f-c5cc-4e12-bff2-14ab00e26073$,$6a6a978902024f4a9fccadc1-rowid$)',
  },
});

assert.doesNotThrow(() => component.renderContent());
console.log('workflow formula summary missing-map regression passed');

const namedFormula = new Formula({
  item: {
    actionId: '100',
    formulaValue: '$6ad2d5f21a413c7a38a3d68c-a$+$6ad2d5f21a413c7a38a3d68c-b$*$6ad2d5f21a413c7a38a3d68c-c$',
    formulaMap: {
      '6ad2d5f21a413c7a38a3d68c-a': { name: 'aaa' },
      '6ad2d5f21a413c7a38a3d68c-b': { name: 'bbb' },
      '6ad2d5f21a413c7a38a3d68c-c': { name: 'ccc' },
    },
  },
});
const namedMarkup = require('react-dom/server').renderToStaticMarkup(namedFormula.renderContent());
assert.match(namedMarkup, /aaa \+ bbb \* ccc/);
console.log('workflow numeric formula summary renders input names');
