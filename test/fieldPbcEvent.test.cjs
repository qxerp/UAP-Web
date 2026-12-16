const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const _ = require('lodash');
function compile(relative) {
 const filename = path.resolve(__dirname, relative);
 const child = new Module(filename, module); child.filename=filename; child.paths=Module._nodeModulePaths(path.dirname(filename));
 child._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs',target:'node18'}).code,filename);
 return child.exports;
}
test('real field event maps inputs and applies PBC output to the numeric form field', async () => {
 global.alert=message=>{throw new Error(message);};
 global._=_;global._l=text=>text;global.window={};global.md={global:{Config:{pushUniqueId:'test'}}};
 global.safeParse=value=>typeof value==='string'?JSON.parse(value||'[]'):value;
 let request;let requestOptions;let calls=0;const changes=[];const original=Module._load;
 let util;let runner;
 Module._load=function(name,...args){
  if(name==='lodash'||name==='react'||name==='moment'||name==='uuid') return original.call(this,name,...args);
  if(name==='../../tools/optionValue') return {parseOptionValue:JSON.parse};
  if(name==='src/components/newCustomFields/tools/filterFn.js')return {isEmptyValue:value=>value===null||value===undefined||value===''};
  if(name==='../widgets/Search/util.js')return util;
  if(name==='./pbcActionRunner')return runner;
  if(name==='src/api/worksheet')return {excuteApiQuery:async (payload,options)=>{calls++;request=payload;requestOptions=options;return {code:1,apiQueryData:{total:Number(payload.data.a)+Number(payload.data.b)*Number(payload.data.c)}};}};
  if(name==='src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.js')return {ACTION_VALUE_ENUM:{OPERATION_FLOW:'13',API:'8'},ADD_EVENT_ENUM:{CHANGE:'1',HIDE:'3'},SPLICE_TYPE_ENUM:{AND:'and'},FILTER_VALUE_ENUM:{},VOICE_FILE_LIST:[]};
  return {};
 };
 let dealCustomEvent;
 try {
  util=compile('../src/components/newCustomFields/widgets/Search/util.js');
  runner=compile('../src/components/newCustomFields/tools/pbcActionRunner.js');
  ({dealCustomEvent}=compile('../src/components/newCustomFields/tools/customEvent.js'));
 } finally {Module._load=original;}
 const requestmap=JSON.stringify(['a','b','c'].map(id=>({id,type:6,defsource:JSON.stringify([{cid:id}])})));
 const responsemap='[{"id":"r1","cid":"total","type":6}]';
 const custom_event=JSON.stringify([{eventType:'1',eventActions:[{filters:[],actions:[{actionType:'13',dataSource:'pbc',advancedSetting:{requestmap,responsemap,apiEventId:'action'}}]}]}]);
 let applied;const completion=new Promise(resolve=>{applied=resolve;});
 const props={customEventOwner:{},triggerType:'1',controlId:'a',worksheetId:'sheet',appId:'app',projectId:'2001',advancedSetting:{custom_event},formData:[{controlId:'a',type:6,value:'2'},{controlId:'b',type:6,value:'3'},{controlId:'c',type:6,value:'4'},{controlId:'total',controlName:'总计',type:6,value:''}],handleChange:(value,cid)=>{changes.push([value,cid]);applied();}};
 dealCustomEvent(props);
 await completion;
 assert.equal(request.actionType,'13');assert.equal(request.apiTemplateId,'pbc');assert.deepEqual(request.data,{a:'2',b:'3',c:'4'});
 assert.deepEqual(request.responseMap,[{id:'r1',cid:'total',type:6}]);
 assert.deepEqual(changes,[[14,'total']]);
 assert.equal(requestOptions?.ajaxOptions?.timeout,180000);
 dealCustomEvent({...props,handleChange:()=>assert.fail('duplicate event applied')});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,1);
});
