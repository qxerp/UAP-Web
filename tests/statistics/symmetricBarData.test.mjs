import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
const source = await readFile(new URL('../../src/pages/Statistics/Charts/symmetricBarData.js', import.meta.url), 'utf8');
const { mergeSymmetricBarData, LEFT_VALUE_KEY, RIGHT_VALUE_KEY } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const left = [{ originalId: 'A', name: 'A', controlId: 'amount', value: 30 }, { originalId: 'C', name: 'C', controlId: 'amount', value: -5 }];
const right = [{ originalId: 'B', name: 'B', controlId: 'amount', value: 6 }, { originalId: 'A', name: 'A', controlId: 'amount', value: 15 }];
test('same source field preserves both aggregates and all categories', () => {
  assert.deepEqual(mergeSymmetricBarData(left, right), [
    { originalId: 'A', name: 'A', [LEFT_VALUE_KEY]: 30, [RIGHT_VALUE_KEY]: 15 },
    { originalId: 'C', name: 'C', [LEFT_VALUE_KEY]: -5, [RIGHT_VALUE_KEY]: 0 },
    { originalId: 'B', name: 'B', [LEFT_VALUE_KEY]: 0, [RIGHT_VALUE_KEY]: 6 },
  ]);
  assert.equal(left[0].value, 30);
  assert.equal(right[1].value, 15);
});
test('right sorting retains side identity and missing left values', () => {
  const result = mergeSymmetricBarData(left, right, true);
  assert.deepEqual(result.map(item => item.originalId), ['B', 'A', 'C']);
  assert.equal(result[1][LEFT_VALUE_KEY], 30);
  assert.equal(result[1][RIGHT_VALUE_KEY], 15);
  assert.deepEqual(mergeSymmetricBarData([], []), []);
});

test('chart config, axes, labels and tooltips retain distinct side keys', async () => {
  const { runInNewContext } = await import('node:vm');
  const component = await readFile(new URL('../../src/pages/Statistics/Charts/BidirectionalBarChart.js', import.meta.url), 'utf8');
  const start = component.indexOf('  getComponentConfig(props) {');
  const end = component.indexOf('  handleClick =', start);
  const method = runInNewContext(`({${component.slice(start, end)}}).getComponentConfig`, {
    mergeSymmetricBarData, LEFT_VALUE_KEY, RIGHT_VALUE_KEY,
    _: { get: (object, key) => key.split('.').reduce((value, part) => value && value[part], object), findKey: object => Object.keys(object)[0], isNumber: value => typeof value === 'number', find: (items, match) => items.find(item => Object.keys(match).every(key => item[key] === match[key])) },
    getLegendType: () => ({ position: 'top' }), getChartColors: () => ['red', 'blue'],
    formatBarChartData: value => value, formatrChartValue: value => String(value), formatrChartAxisValue: value => String(value),
  });
  const metric = { controlId: 'amount', controlName: 'Sum' };
  const reportData = { map: left, contrastMap: right, yaxisList: [metric], summary: {}, split: {}, xaxes: {}, sorts: [], style: {}, displaySetup: { showNumber: true, showChartType: 2, xdisplay: {}, ydisplay: {} }, rightY: { yaxisList: [{ ...metric, controlName: 'Average' }], display: { ydisplay: {} }, summary: {} } };
  const config = method.call({ setCount() {} }, { reportData });
  assert.deepEqual(Array.from(config.yField), [LEFT_VALUE_KEY, RIGHT_VALUE_KEY]);
  assert.equal(config.meta[LEFT_VALUE_KEY].alias, 'Sum');
  assert.equal(config.meta[RIGHT_VALUE_KEY].alias, 'Average');
  assert.ok(config.yAxis[LEFT_VALUE_KEY]);
  assert.ok(config.yAxis[RIGHT_VALUE_KEY]);
  for (const [key, expected] of [[LEFT_VALUE_KEY, 30], [RIGHT_VALUE_KEY, 15]]) {
    const datum = { ...config.data[0], 'series-field-key': key };
    assert.equal(config.label.content(datum), String(expected));
    assert.equal(config.tooltip.formatter(datum).value, expected);
  }
});

test('symmetric click keeps native and MCP dimension filters', async () => {
 const { runInNewContext }=await import('node:vm');
 const shared=await readFile(new URL('../../src/pages/Statistics/Charts/chartPointMatch.js',import.meta.url),'utf8');
 const {chartPointMatch}=await import(`data:text/javascript;base64,${Buffer.from(shared).toString('base64')}`);
 const component=await readFile(new URL('../../src/pages/Statistics/Charts/BidirectionalBarChart.js',import.meta.url),'utf8');
 const start=component.indexOf('  handleClick = '),end=component.indexOf('  handleRequestOriginalData',start);
 const arrow=component.slice(start,end).split(' = ').slice(1).join(' = ').trim();
 const factory=runInNewContext(`(function(){return ${arrow};})`,{chartPointMatch,isFormatNumber:type=>type===6});
 for(const axis of [{controlId:'category',controlType:6},{cid:'category',controlType:6}]) {
  const instance={props:{reportData:{xaxes:axis}},setState(update){this.state=update;}};
  factory.call(instance)({data:{data:{originalId:'0',[LEFT_VALUE_KEY]:30,[RIGHT_VALUE_KEY]:15}},gEvent:{x:1,y:2}});
  assert.deepEqual(instance.state.match,{category:0});
 }
});
