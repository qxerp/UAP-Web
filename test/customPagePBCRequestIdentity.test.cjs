const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const document = require('jsdom').jsdom('<div id="root"></div>', { url: 'http://localhost:30002/app/app/page' });
global.window = document.defaultView; global.document = document;
global.navigator = window.navigator; global.location = window.location; global.MessageChannel = undefined;
window.requestAnimationFrame = callback => setTimeout(callback,0); window.cancelAnimationFrame = clearTimeout;
global._ = require('lodash');global._l = text => text;
global.md = {global:{Account:{accountId:'1'},Config:{pushUniqueId:'page-connection'}}};
const uuid = require('uuid');
const React = require('react'); const ReactDOM = require('react-dom'); const {act} = require('react-dom/test-utils');

test('independent page button invocations use independent request IDs and retain connection ID', async()=>{
 const calls=[];const original=Module._load;
 const filename=path.resolve(__dirname,'../src/pages/customPage/components/WidgetContent/ButtonList.jsx');
 let ButtonList;
 try {
  Module._load=function(name,...args){
   if(name==='uuid')return uuid;
   if(name==='styled-components')return {div:()=>props=>React.createElement('div',null,props.children)};
   if(['react','lodash','moment'].includes(name))return original.call(this,name,...args);
   if(name==='react-redux')return {connect:()=>component=>component};
   if(name==='src/util')return {browserIsMobile:()=>false,getFeatureStatus:()=> '1',getRequest:()=>({})};
   if(name==='src/util/enum')return {VersionProductType:{encapsulatingBusinessProcess:'pbc'}};
   if(name==='src/pages/workflow/api/process')return {startProcessByPBC:payload=>{calls.push(payload);return Promise.resolve({});}};
   if(name==='../editWidget/button/ButtonDisplay')return props=>React.createElement('button',{onClick:()=>props.onClick(props.buttonList[0])},'报表');
   return {};
  };
  const loaded=new Module(filename,module);loaded.filename=filename;loaded.paths=Module._nodeModulePaths(path.dirname(filename));
  loaded._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename);
  ButtonList=loaded.exports.ButtonList;
 }finally{Module._load=original;}
 const item={id:'button-id',action:6,processId:'pbc',name:'报表',config:{clickType:1,inputs:[{controlId:'a',type:6,value:[{staticValue:'11'}]}]}};
 const root=document.getElementById('root');
 await act(async()=>{ReactDOM.render(React.createElement(ButtonList,{button:{buttonList:[item]},info:{appId:'app',projectId:'2001'}}),root);});
 await act(async()=>{root.querySelector('button').click();await Promise.resolve();});
 item.config.inputs[0].value[0].staticValue='12';
 await act(async()=>{root.querySelector('button').click();await Promise.resolve();});
 assert.equal(calls.length,2);
 assert.ok(calls[0].requestId,'each invocation needs its own request ID');
 assert.notEqual(calls[0].requestId,calls[1].requestId);
 assert.equal(calls[0].pushUniqueId,'page-connection');assert.equal(calls[1].pushUniqueId,'page-connection');
 assert.equal(calls[0].controls[0].value,'11');assert.equal(calls[1].controls[0].value,'12');
 act(()=>ReactDOM.unmountComponentAtNode(root));window.close();
});
