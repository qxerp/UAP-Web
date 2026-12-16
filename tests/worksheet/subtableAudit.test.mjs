import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../../src/pages/worksheet/components/WorksheetRecordLog/component/subtableAudit.js', import.meta.url), 'utf8');
const { diffSubtableAudit, parseSubtableAuditRows } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const counts = result => [result.add.length, result.update.length, result.remove.length];
test('legacy field-array snapshot and normalized rows count only the added record', () => {
 const old = JSON.stringify([[{controlId:'tempRowId',value:'temp-one'},{controlId:'text',value:'existing'},{controlId:'reverse',value:[]}]]);
 const next = [{rowId:'one',text:'existing',reverse:'["parent"]'},{rowId:'two',text:'added',reverse:'["parent"]'}];
 assert.deepEqual(counts(diffSubtableAudit(old,JSON.stringify(next),['text','number'])),[1,0,0]);
});
test('counts edited, added and removed rows without counting unchanged common IDs', () => {
 const old = [{rowid:'one',text:'old'},{rowid:'two',text:'same'},{rowid:'removed',text:'gone'}];
 const next = [{rowId:'two',text:'same'},{rowId:'one',text:'new'},{rowId:'added',text:'added'}];
 assert.deepEqual(counts(diffSubtableAudit(old,next)),[1,1,1]);
});
test('row order, identity aliases, object-key order and empty values are not edits', () => {
 assert.deepEqual(counts(diffSubtableAudit([{rowid:'one',text:'same',n:null},{rowid:'two',text:'two'}],[{text:'two',recordId:'two'},{n:'',text:'same',rowId:'one'}])),[0,0,0]);
});
test('wrapped rows and string-only historical IDs remain supported', () => {
 assert.equal(parseSubtableAuditRows({rows:'[{"rowid":"one"}]'})[0].rowid,'one');
 assert.deepEqual(counts(diffSubtableAudit('["one"]','["one","two"]')),[1,0,0]);
});
test('duplicate legacy values are matched once, without hiding a new record', () => {
 assert.deepEqual(counts(diffSubtableAudit([[{controlId:'text',value:'same'}]],[{rowid:'one',text:'same'},{rowid:'two',text:'same'}])),[1,0,0]);
});
test('stable IDs with equal text remain distinct records', () => {
 assert.deepEqual(counts(diffSubtableAudit([{rowid:'one',text:'same'}],[{rowid:'two',text:'same'}])),[1,0,1]);
});

test('numeric audit cells preserve decimals and zero as scalars for the formatter', async () => {
 const { subtableAuditCell, subtableAuditValueList }=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 for(const type of [6,8,31]) {
  assert.equal(subtableAuditCell({type,dot:2},11.1).value,'11.1');
  assert.equal(subtableAuditCell({type,dot:2},0).value,'0');
  assert.equal(subtableAuditCell({type,dot:2},-2.5).value,'-2.5');
 }
 assert.deepEqual(subtableAuditValueList(0),[0]);
 assert.deepEqual(subtableAuditValueList(false),[false]);
 assert.deepEqual(subtableAuditValueList(''),[]);
 assert.deepEqual(subtableAuditValueList(null),[]);
 assert.deepEqual(subtableAuditValueList('["option"]'),['option']);
 assert.equal(subtableAuditCell({type:26},{accountId:'1'}).value,'[{"accountId":"1"}]');
});

test('production number formatter renders money, formulas and zero from audit snapshots', async () => {
 const {createRequire}=await import('node:module');
 const {default:vm}=await import('node:vm');
 const require=createRequire(import.meta.url);
 const [renderSource,utilSource]=await Promise.all([
  readFile(new URL('../../src/pages/worksheet/components/CellControls/renderText.js',import.meta.url),'utf8'),
  readFile(new URL('../../src/util/index.js',import.meta.url),'utf8'),
 ]);
 const fixedStart=utilSource.indexOf('export function toFixed(');
 const fixedEnd=utilSource.indexOf('\n}\n',fixedStart)+3;
 const scope={_:require('lodash'),checkIsTextControl:()=>false,_l:text=>text};
 vm.createContext(scope);
 vm.runInContext(utilSource.slice(fixedStart,fixedEnd).replace('export function toFixed','this.toFixed = function toFixed'),scope);
 const renderStart=renderSource.indexOf('export default function renderText(');
 vm.runInContext(renderSource.slice(renderStart).replace('export default function renderText','this.renderText = function renderText'),scope);
 const {subtableAuditCell}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 for (const [value,expected] of [[11.1,'11.10元'],[2,'2.00元'],[0,'0.00元'],[-2.5,'-2.50元'],[1234.56,'1,234.56元']]) {
  assert.equal(scope.renderText(subtableAuditCell({type:8,dot:2,unit:'元'},value)),expected);
 }
 assert.equal(scope.renderText(subtableAuditCell({type:31,dot:2},224)),'224.00');
});

test('workflow link append does not report hydrated old rows as edited', () => {
 const old=Array.from({length:11},(_,i)=>({rowid:`row-${i}`,name:`明细${i}`,amount:100}));
 const ids=old.map(r=>r.rowid).concat('new-row');
 assert.deepEqual(counts(diffSubtableAudit(old,ids,['name','amount'])),[1,0,0]);
 assert.deepEqual(counts(diffSubtableAudit(ids,old,['name','amount'])),[0,0,1]);
 // A complete snapshot clearing the last populated value remains an edit.
 assert.deepEqual(counts(diffSubtableAudit([{rowid:'one',name:'old'}],[{rowid:'one',name:''}],['name'])),[0,1,0]);
});
