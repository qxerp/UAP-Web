const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
global._l = text => text;
const filename = path.resolve(__dirname, '../src/pages/workflow/WorkflowSettings/EditFlow/Start/index.jsx');
const original = Module._load;
let Start;
try {
 Module._load = function(name, ...args) {
  if (name === '../components') return {};
  if (name === '../../enum') return { APP_TYPE: { DATE: 6, SHEET: 1 }, EXEC_TIME_TYPE: { BEFORE: 1, AFTER: 2, CURRENT: 0 }, TIME_TYPE_NAME: { 1: '分钟', 2: '小时', 3: '天' }, DATE_TYPE: {} };
  if (['../../utils','src/util','src/util/enum'].includes(name)) return {};
  return original.call(this, name, ...args);
 };
 const m = new Module(filename, module); m.filename = filename; m.paths = Module._nodeModulePaths(path.dirname(filename));
 m._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename);
 Start = m.exports.default;
} finally { Module._load = original; }
test('date-start canvas shows offset and repeat settings, including zero', () => {
 for (const number of [0,3]) {
  const html = renderToStaticMarkup(new Start({item:{appType:6,appName:'得到的',assignFieldName:'日期',executeTimeType:2,number,unit:1,frequency:0}}).renderContent());
  assert.match(html,/之后/); assert.match(html,new RegExp(`${number}分钟`)); assert.match(html,/不重复/);
 }
});
test('date-only source shows the execution clock and recurrence', () => {
 const html = renderToStaticMarkup(new Start({item:{appType:6,appName:'得到的',assignFieldName:'日期',assignFieldType:15,time:'09:30',executeTimeType:1,number:2,unit:3,frequency:3}}).renderContent());
 assert.match(html,/之前/);assert.match(html,/2天/);assert.match(html,/09:30/);assert.match(html,/每周/);
});
