const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const esbuild=require('esbuild');
global._=require('lodash');
const filename=path.resolve(__dirname,'../src/pages/customPage/util.js');
const original=Module._load;
let functions;
try {
 Module._load=function(name,...args){
  if(name==='styled-components')return {div:()=>''};
  if(name==='uuid')return {v4:()=> 'generated-id'};
  if(name==='lodash'||name.startsWith('lodash/'))return original.call(this,name,...args);
  return {};
 };
 const loaded=new Module(filename,module);loaded.filename=filename;loaded.paths=Module._nodeModulePaths(path.dirname(filename));
 loaded._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{format:'cjs'}).code,filename);
 functions=loaded.exports;
} finally {Module._load=original;}

test('missing/null custom page components render an empty layout for both grid versions',()=>{
 for(const value of [null,undefined])for(const config of [null,{webNewCols:48}]){
  assert.deepEqual(functions.updateLayout(functions.fillObjectId(value),config),[]);
 }
});
test('legacy layout conversion and existing component identities remain intact',()=>{
 const components=[{id:'chart',type:1,config:{objectId:'kept'},web:{layout:{x:3,y:2,w:6,h:4}}}];
 const converted=functions.updateLayout(functions.fillObjectId(components),{});
 assert.deepEqual(converted[0].web.layout,{x:12,y:4,w:24,h:8});
 assert.equal(converted[0].config.objectId,'kept');
 assert.deepEqual(components[0].web.layout,{x:3,y:2,w:6,h:4});
 assert.strictEqual(functions.updateLayout(components,{webNewCols:48}),components);
});
