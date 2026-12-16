const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const esbuild = require('esbuild');
const React = require('react');
global._ = require('lodash');
global._l = value => value;
global.alert=()=>{};
function load(file,stubs,react=React) {
 const filename=path.resolve(__dirname,'../src',file);
 const original=Module._load;
 try {
  Module._load=function(name,...args){if(name==='react')return react;if(name in stubs)return stubs[name];return original.call(this,name,...args);};
  const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
  m._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename);
  return m.exports;
 } finally { Module._load=original; }
}
const ConfirmButton=load('ming-ui/components/Dialog/ConfirmButton.jsx',{'ming-ui/components/Button':()=>null}).default;
test('confirmation actions may own dialog closing without a second callback',async()=>{
 for(const action of [undefined,()=>{},()=>Promise.resolve(),()=>Promise.reject(new Error('request failed'))]) {
  const button=new ConfirmButton({action});button.setState=()=>{};
  assert.doesNotThrow(()=>button.handleClick());
  await new Promise(resolve=>setImmediate(resolve));
 }
});
test('existing promise close/no-close semantics remain intact',async()=>{
 for(const value of [undefined,false,true]) {
  let closed=0;
  const button=new ConfirmButton({action:()=>Promise.resolve(value),onClose:()=>closed++});button.setState=()=>{};
  button.handleClick();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(closed,value?0:1);
 }
});
for(const file of ['pages/worksheet/redux/actions/sheetList.js','pages/worksheet/redux/actions/index.js']) {
 test(`${file}: copy response must resolve to a scalar page ID`,async()=>{
  let response;const dispatched=[];
  const stubs=new Proxy({'src/api/appManagement':{copyCustomPage:()=>Promise.resolve(response)},'immutability-helper':require('immutability-helper'),'lodash':require('lodash')},{has:()=>true,get:(o,k)=>o[k]||{}});
  const actions=load(file,stubs);
  for(response of [{},true,false,null,{unexpected:'object'}]) {
   dispatched.length=0;
   actions.copyCustomPage({appId:'app',appSectionId:'section',id:'source',name:'copy'},{})(a=>dispatched.push(a),()=>({sheetList:{data:[]}}));
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(dispatched.length,0,`invalid response ${JSON.stringify(response)} was added to navigation`);
  }
 });
}

test('valid copied ID is inserted once in both navigation implementations',async()=>{
 for(const file of ['pages/worksheet/redux/actions/sheetList.js','pages/worksheet/redux/actions/index.js']) {
  const dispatched=[];
  const stubs=new Proxy({'src/api/appManagement':{copyCustomPage:()=>Promise.resolve('new-page')},'immutability-helper':require('immutability-helper'),'lodash':require('lodash')},{has:()=>true,get:(o,k)=>o[k]||{}});
  const actions=load(file,stubs);
  await actions.copyCustomPage({appId:'app',appSectionId:'section',id:'source',name:'copy'},{})(a=>dispatched.push(a),()=>({sheetList:{data:[]}}));
  assert.equal(dispatched.length,1);
  const item=Array.isArray(dispatched[0].data)?dispatched[0].data[0]:dispatched[0].data;
  assert.equal(item.workSheetId,'new-page');
 }
});
test('failed copy requests do not cause unhandled rejection or insert a navigation item',async()=>{
 for(const file of ['pages/worksheet/redux/actions/sheetList.js','pages/worksheet/redux/actions/index.js']) {
  const dispatched=[];
  const stubs=new Proxy({'src/api/appManagement':{copyCustomPage:()=>Promise.reject(new Error('server failed'))},'immutability-helper':require('immutability-helper'),'lodash':require('lodash')},{has:()=>true,get:(o,k)=>o[k]||{}});
  await load(file,stubs).copyCustomPage({id:'source'},{})(a=>dispatched.push(a),()=>({sheetList:{data:[]}}));
  assert.equal(dispatched.length,0);
 }
});

test('operation menu ignores object IDs and safely locates IDs containing CSS punctuation',()=>{
 const lookups=[];const removed=[];
 global.document={querySelector:()=>{throw new Error('unsafe CSS selector');},getElementsByClassName:key=>{lookups.push(key);return [{classList:{remove:value=>removed.push(value),add:()=>{}}}];}};
 const fake=()=>null;
 const stubs=new Proxy({'ming-ui':{Icon:fake,Menu:fake,MenuItem:fake,Tooltip:fake,Dialog:{},DeleteReconfirm:fake,LoadDiv:fake,Checkbox:fake,Input:fake},'src/pages/worksheet/redux/actions/util':{canEditApp:()=>true,canEditData:()=>true},'worksheet/redux/actions/util':{canEditApp:()=>true,canEditData:()=>true},'src/pages/worksheet/constants/enum.js':{APP_ROLE_TYPE:{}}},{has:()=>true,get:(o,k)=>o[k]||fake});
 const MoreOperation=load('pages/worksheet/common/WorkSheetLeft/MoreOperation.jsx',stubs,{...React,useState:value=>[value,()=>{}],useEffect:callback=>callback()}).default;
 const props={appPkg:{permissionType:100},appItem:{type:1,workSheetId:{}},sheetListActions:{}};
 assert.doesNotThrow(()=>MoreOperation(props));
 assert.equal(lookups.length,0);
 assert.doesNotThrow(()=>MoreOperation({...props,appItem:{type:1,workSheetId:'page:123.4'}}));
 assert.deepEqual(lookups,['workSheetItem-page:123.4']);
 assert.deepEqual(removed,['hover']);
});
