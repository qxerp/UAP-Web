const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const lodash = require('lodash');
const requests = [];

function loadActions() {
 const filename = path.resolve(__dirname, '../src/pages/worksheet/redux/actions/hierarchy.js');
 const original = Module._load;
 try {
  Module._load = function(name, ...args) {
   if (name === 'lodash') return original.call(this, name, ...args);
   if (name === 'src/api/worksheet') return {getFilterRows: args => {requests.push(args); return {then() {}};}};
   if (name === './util') return {getParaIds: () => ({worksheetId: 'sheet'})};
   if (name === 'worksheet/util') return {getFilledRequestParams: value => value, formatQuickFilter: () => []};
   if (name === '../../views/util') return {getItem: () => null};
   if (name === '../util') return {getCurrentView: sheet => sheet.views[0]};
   return {};
  };
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), {format:'cjs'}).code,filename);
  return loaded.exports;
 } finally {Module._load = original;}
}
global._ = lodash;
global.localStorage = {getItem: () => null};
const actions = loadActions();
test('multi-sheet hierarchy initializes without accessing childType before declaration', () => {
 const dispatched=[];
 const sheet={views:[{viewId:'view',childType:2,viewControls:[{worksheetId:'root'},{worksheetId:'child'}]}], hierarchyView:{}};
 assert.doesNotThrow(()=>actions.getDefaultHierarchyData()(action=>dispatched.push(action),()=>({sheet})));
 assert.equal(dispatched[0].type,'CHANGE_HIERARCHY_DATA_STATUS');
 assert.equal(dispatched[0].data.pageSize,50);
 assert.equal(typeof dispatched[1],'function');
});

test('self hierarchy sends numeric layer even when the saved setting is a string', () => {
 const sheet={views:[{viewId:'view',childType:1,viewControl:'parent',advancedSetting:{defaultlayer:'2'}}], filters:{}, hierarchyView:{hierarchyDataStatus:{pageSize:1000}}};
 const getState=()=>({sheet});
 const dispatch=action=>{if(typeof action==='function') return action(dispatch,getState);};
 actions.getDefaultHierarchyData()(dispatch,getState);
 assert.equal(requests.at(-1).layer,2);
 assert.equal(typeof requests.at(-1).layer,'number');
});
