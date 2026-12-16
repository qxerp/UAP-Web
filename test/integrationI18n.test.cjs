const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
function files(dir) { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):/\.jsx?$/.test(e.name)?[path.join(dir,e.name)]:[]); }
const keys = new Set();
for (const file of files('src/pages/integration')) for (const match of fs.readFileSync(file,'utf8').matchAll(/_l\(\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/g)) {
 const key=vm.runInNewContext(match[1]);if(key)keys.add(key);
}
for (const lang of ['en','ja','zh-Hant','vi','ms','ko']) test(`integration literal translations are complete in ${lang}`,()=>{
 const ctx={};vm.runInNewContext(fs.readFileSync(`locale/${lang}/mdTranslation.js`,'utf8'),ctx);
 assert.deepEqual([...keys].filter(k=>!ctx.translations[k]),[]);
 global._l=(key,...args)=>(ctx.translations[key]||key).replace(/%([0-9]+)/g,(_,i)=>args[i]);
 const {getIntegrationTypeLabel}=loadModule('src/pages/integration/typeLabel.js');
 const source={type:'TABLE',name:'工作表',id:1};
 assert.equal(getIntegrationTypeLabel(source),ctx.translations['工作表']);
 assert.equal(source.name,'工作表');
 assert.equal(source.type,'TABLE');
 assert.equal(getIntegrationTypeLabel({type:'MYSQL',name:'MySQL'}),'MySQL');
 assert.equal(getIntegrationTypeLabel({name:'客户专用连接'}),'客户专用连接');
 if(lang==='en')assert.equal(getIntegrationTypeLabel(source),'Worksheet');
});
