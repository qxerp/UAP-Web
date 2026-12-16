const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const parser = require('@babel/parser');
const source = fs.readFileSync('src/pages/Statistics/Charts/PieChart.js', 'utf8');
const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx', 'classProperties'] });
const declaration = ast.program.body.find(node => node.type === 'ExportDefaultDeclaration').declaration;
const method = declaration.body.body.find(node => node.key && node.key.name === 'componentWillReceiveProps');
const receive = vm.runInNewContext(`(function(nextProps) ${source.slice(method.body.start, method.body.end)})`, { _: require('lodash') });
function chart(style) {
  const calls = [];
  return { props: { reportData: { displaySetup: {}, style } }, getPieConfig: props => props.reportData, PieChart: { update: value => calls.push(value) }, calls };
}
test('pie chart accepts old and new configs with missing or null optional styles', () => {
  for (const oldStyle of [undefined, null, {}]) for (const style of [undefined, null, {}]) {
    assert.doesNotThrow(() => receive.call(chart(oldStyle), { reportData: { displaySetup: {}, style } }));
  }
});
test('a tooltip style change still updates the rendered pie chart', () => {
  const instance = chart();
  receive.call(instance, { reportData: { displaySetup: {}, style: { tooltipValueType: 1 } } });
  assert.equal(instance.calls.length, 1);
});
test('prop changes before the chart library finishes loading are safe', () => {
  const instance = chart(); instance.PieChart = null;
  assert.doesNotThrow(() => receive.call(instance, { reportData: { displaySetup: { showLegend: true } } }));
});
