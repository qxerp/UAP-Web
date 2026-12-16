const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const esbuild = require('esbuild');
global.safeParse = value => { try { return typeof value === 'string' ? JSON.parse(value) : value; } catch (_) { return []; } };
global._l = value => value;
const filename = path.resolve(__dirname, '../src/pages/worksheet/views/sheetGroup.js');
const original = Module._load;
let groups;
try {
 Module._load = function(name, ...args) {
  if (name.includes('renderText')) return { __esModule: true, default: cell => cell.value };
  return original.call(this, name, ...args);
 };
 const mod = new Module(filename, module);
 mod.paths = Module._nodeModulePaths(path.dirname(filename));
 mod._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{format:'cjs'}).code,filename);
 groups = mod.exports.buildSheetGroups;
} finally { Module._load = original; }
const view = {advancedSetting:{groupsetting:JSON.stringify([{controlId:'location'}]),groupempty:'1'}};
test('relation group uses title instead of raw JSON in card mode, keeping distinct IDs', () => {
 const result = groups([
  {rowid:'r1',location:JSON.stringify([{sid:'a',name:'1层101'}])},
  {rowid:'r2',location:JSON.stringify([{sid:'a',name:'1层101'}])},
  {rowid:'r3',location:JSON.stringify([{sid:'b',name:'1层101'}])},
 ],view,[{controlId:'location',type:29,enumDefault:2,advancedSetting:{showtype:'2'}}]);
 assert.equal(result.length,2);
 assert.deepEqual(result.map(g=>g.name),['1层101','1层101']);
 assert.deepEqual(result.map(g=>g.rows.length).sort(),[1,2]);
});
test('related worksheet field and empty group have readable headers', () => {
 const result = groups([{rowid:'a',location:[{rowId:'c',name:'2层202'}]},{rowid:'b',location:'[]'}],view,
 [{controlId:'location',type:30,sourceControlType:29}]);
 assert.equal(result[0].name,'2层202');
 assert.equal(result[1].name,'未分组');
});
