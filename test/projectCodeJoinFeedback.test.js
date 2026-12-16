const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
process.env.NODE_PATH = [path.resolve(__dirname,'..'),path.resolve(__dirname,'../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less']=()=>{};
require('babel-register')({babelrc:false,presets:[['env',{modules:'commonjs'}],'stage-2','react']});
const load=Module._load;
let rejectRequest=false;
Module._load=function(id,parent,main){
 if(id==='src/api/register')return{checkProjectCode:()=>rejectRequest?Promise.reject(new Error('503')):Promise.resolve({joinProjectResult:2})};
 if(id==='src/components/captcha')return()=>{};
 if(id==='../util'||id==='src/util')return{};
 if(id==='ming-ui')return{Support:()=>null};
 return load.call(this,id,parent,main);
};
global._l=x=>x;global.alert=()=>{};global.navigator={userAgent:'test'};
const Add=require('../src/pages/account/container/add').default;
Module._load=load;
(async()=>{
 for(const fail of [false,true]){
  rejectRequest=fail;let progressed=false;
  const component=new Add({registerData:{regcode:'NC12345'},onChangeData:()=>{throw Error('pending must not require userCard/token');}});
  component.setState=update=>Object.assign(component.state,update);
  component.doAddProjectCode(null,()=>{progressed=true;});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(component.state.loading,false,'failed or pending requests must release the submit button');
  assert.equal(progressed,false,'pending membership must not progress to joined state');
 }
 console.log('project-code join feedback handles pending and transport errors');
})().catch(error=>{console.error(error);process.exitCode=1;});
