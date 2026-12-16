import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
const sharedSource = await readFile(new URL('../../src/pages/Statistics/Charts/chartPointMatch.js', import.meta.url), 'utf8');
const sharedURL = `data:text/javascript;base64,${Buffer.from(sharedSource).toString('base64')}`;
let source = await readFile(new URL('../../src/pages/Statistics/Charts/scatterData.js', import.meta.url), 'utf8');
source = source.replace("'./chartPointMatch'", JSON.stringify(sharedURL));
const { formatScatterData, SCATTER_SPLIT_KEY, scatterPointMatch } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('split groups retain their own categories and values without phantom points', () => {
 const data = [{ originalKey: 'red', value: [{ x: 'A label', originalX: 'A', m: { x: 10, y: 20 } }] }, { originalKey: 'blue', value: [{ x: 'B label', originalX: 'B', m: { x: 30, y: 40 } }] }];
 assert.deepEqual(formatScatterData(data, 'team'), [{ name: 'A label', originalId: 'A', [SCATTER_SPLIT_KEY]: 'red', x: 10, y: 20 }, { name: 'B label', originalId: 'B', [SCATTER_SPLIT_KEY]: 'blue', x: 30, y: 40 }]);
});
test('unsplit metrics preserve category union, zero values and legacy identity', () => {
 assert.deepEqual(formatScatterData([{ c_id:'x',value:[{x:'A',v:0}] },{c_id:'y',value:[{x:'A',v:20},{x:'B',v:30}]}],''), [{name:'A',originalId:'A',x:0,y:20},{name:'B',originalId:'B',y:30}]);
 assert.deepEqual(formatScatterData([],''),[]);
});

test('empty raw split identities remain distinct from matching display labels', () => {
 const native = JSON.parse('[{"originalKey":"","key":"未选择","value":[{"x":"A","originalX":"A","m":{"x":10,"y":20}}]},{"originalKey":"other","key":"未选择","value":[{"x":"B","originalX":"B","m":{"x":30,"y":40}}]}]');
 const points = formatScatterData(native,'team');
 assert.equal(points[0][SCATTER_SPLIT_KEY],'');
 assert.equal(points[1][SCATTER_SPLIT_KEY],'other');
 assert.equal(points[0].y,20);
 assert.equal(points[1].y,40);
});

test('split source can also be an aggregated coordinate without overwriting group identity', () => {
 const points=formatScatterData([{originalKey:'10',key:'Ten',value:[{x:'A',originalX:'A',m:{amount:30,y:20}}]}],'amount');
 assert.equal(points[0].amount,30);
 assert.equal(points[0][SCATTER_SPLIT_KEY],'10');
});

test('native and MCP drilldown use original identities and finite numeric values', () => {
 const numeric=type=>type===6;
 const point={originalId:'0',[SCATTER_SPLIT_KEY]:'10',amount:30};
 assert.deepEqual(scatterPointMatch(point,{controlId:'category',controlType:6},{controlId:'amount',controlType:6},numeric),{category:0,amount:10});
 assert.deepEqual(scatterPointMatch({...point,[SCATTER_SPLIT_KEY]:''},{cid:'old-category',controlId:'category',controlType:2},{cid:'old-group',controlType:6},numeric),{'old-category':'0','old-group':''});
 assert.deepEqual(scatterPointMatch({originalId:'bad'}, {controlId:'category',controlType:6},{},numeric),{category:'bad'});
 assert.deepEqual(scatterPointMatch({}, {},{},numeric),{});
});

test('component click and detail request carry raw filters through both entry points', async () => {
 const { runInNewContext } = await import('node:vm');
 const component = await readFile(new URL('../../src/pages/Statistics/Charts/ScatterChart.js', import.meta.url), 'utf8');
 const extract = (name, next) => {
  const start=component.indexOf(`  ${name} = `);
  const end=component.indexOf(`  ${next}`,start);
  const arrow=component.slice(start,end).slice(component.slice(start,end).indexOf('=')+1).trim();
  return runInNewContext(`(function(){ return ${arrow}; })`,{scatterPointMatch,isFormatNumber:type=>type===6});
 };
 const clickFactory=extract('handleClick','handleRequestOriginalData');
 const detailFactory=extract('handleRequestOriginalData','getComponentConfig');
 for(const thumbnail of [false,true]) {
  let requested;
  const instance={state:{},props:{isThumbnail:thumbnail,reportData:{xaxes:{controlId:'category',controlType:6},split:{controlId:'amount',controlType:6}},requestOriginalData:data=>{requested={route:'detail',...data};},onOpenChartDialog:data=>{requested={route:'dialog',...data};}},setState(update){this.state={...this.state,...update};}};
  clickFactory.call(instance)({data:{data:{originalId:'0',amount:30,[SCATTER_SPLIT_KEY]:'10'}},gEvent:{x:5,y:7}});
  assert.deepEqual(instance.state.match,{category:0,amount:10});
  assert.equal(instance.state.offset.y,27);
  detailFactory.call(instance)();
  assert.equal(requested.route,thumbnail?'dialog':'detail');
  assert.deepEqual(requested.match,{category:0,amount:10});
  assert.equal(requested.isPersonal,false);
  assert.equal(instance.state.dropdownVisible,false);
 }
});
