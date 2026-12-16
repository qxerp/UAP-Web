const test = require('node:test');
const assert = require('node:assert/strict');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const fs = require('node:fs');
const vm = require('node:vm');
const parser = require('@babel/parser');

test('all chart entries normalize optional styles without mutating saved settings', () => {
  const { normalizeChartReportData, withChartConfigDefaults } = loadReactModule('src/pages/Statistics/Charts/chartConfigDefaults.js');
  for (const style of [undefined, null, {}]) {
    const input = { style, displaySetup: { showNumber: false, xdisplay: null }, map: [] };
    const before = JSON.stringify(input);
    const result = normalizeChartReportData(input);
    assert.deepEqual(result.style, {});
    assert.deepEqual(result.displaySetup.xdisplay, {});
    assert.deepEqual(result.displaySetup.ydisplay, {});
    assert.equal(result.displaySetup.showNumber, false);
    assert.equal(result.map, input.map);
    assert.equal(JSON.stringify(input), before);
    const Chart = withChartConfigDefaults(() => null);
    assert.deepEqual(Chart({ reportData: input, themeColor: 'blue' }).props.reportData, result);
  }
  assert.deepEqual(normalizeChartReportData(null).style, {});
  const custom = { style: { showLabelPercent: true, tooltipValueType: 0 }, displaySetup: { xdisplay: { title: 'Name' } } };
  assert.equal(normalizeChartReportData(custom).style, custom.style);
  assert.equal(normalizeChartReportData(custom).displaySetup.xdisplay.title, 'Name');
});

function barReceive() {
  const source = fs.readFileSync('src/pages/Statistics/Charts/BarChart.js', 'utf8');
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx', 'classProperties'] });
  const cls = ast.program.body.find(n => n.type === 'ExportDefaultDeclaration').declaration;
  const m = cls.body.body.find(n => n.key && n.key.name === 'componentWillReceiveProps');
  return vm.runInNewContext(`(function(nextProps) ${source.slice(m.body.start, m.body.end)})`, { _: require('lodash') });
}
test('bar chart tolerates missing old/new styles and still updates label settings', () => {
  const receive = barReceive();
  const displaySetup = { xdisplay: {}, ydisplay: {} };
  let updates = 0;
  const instance = { props: { reportData: { displaySetup } }, BarChart: { update: () => updates++ }, getComponentConfig: () => ({ BarChartConfig: {} }) };
  assert.doesNotThrow(() => receive.call(instance, { reportData: { displaySetup } }));
  receive.call(instance, { reportData: { displaySetup, style: { showLabelPercent: true } } });
  assert.equal(updates, 1);
  instance.BarChart = null;
  assert.doesNotThrow(() => receive.call(instance, { reportData: { displaySetup, style: { showLabelPercent: true } } }));
});
