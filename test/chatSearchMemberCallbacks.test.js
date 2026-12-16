const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

global._l = value => value;
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const originalLoad = Module._load;
Module._load = function loadSearchMemberDependency(request, parent, isMain) {
  if (request === '../../utils/ajax') {
    return {};
  }
  if (request === 'ming-ui/components/ScrollView' || request === 'ming-ui/components/LoadDiv') {
    return () => React.createElement('div');
  }
  return originalLoad.call(this, request, parent, isMain);
};

const SearchMember = require('../src/pages/chat/components/SearchMember').default;
Module._load = originalLoad;

const searchMember = new SearchMember({});
searchMember.state.value = '';
assert.doesNotThrow(() => searchMember.handleBlur());

console.log('chat search member callback regression passed');
