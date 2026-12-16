const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
global._l = (text, value) => text.replace('%0', value);
const filename = path.resolve(__dirname, '../src/pages/workflow/WorkflowSettings/EditFlow/PBC/index.jsx');
const originalLoad = Module._load;
let PBC;
try {
 Module._load = function(name,...args) {
  if(name === '../components') return { CreateNode: () => null, NodeOperate: () => null };
  if(name === '../../enum') return { ACTION_ID: { PBC_OUT: '502' } };
  if(name === 'src/util' || name === 'src/util/enum') return {};
  return originalLoad.call(this,name,...args);
 };
 const loaded = new Module(filename,module); loaded.filename=filename; loaded.paths=Module._nodeModulePaths(path.dirname(filename));
 loaded._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename);
 PBC=loaded.exports.default;
} finally { Module._load=originalLoad; }

test('PBC output card displays count without requiring a called process ID',()=>{
 for(const count of [0,2,3]) {
  const component = new PBC({item:{actionId:'502',appId:'',count}});
  const html = renderToStaticMarkup(component.renderContent());
  assert.match(html,new RegExp(`${count}个输出参数`));
  assert.doesNotMatch(html,/设置此节点|已删除/);
 }
});
test('unconfigured PBC call still prompts for configuration',()=>{
 const component=new PBC({item:{actionId:'500',appId:''}});
 assert.match(renderToStaticMarkup(component.renderContent()),/设置此节点/);
});
