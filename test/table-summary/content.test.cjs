const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const root = '../../src/pages/worksheet/components/WorksheetTable/components/SummaryCell/';
function load(name) {
  const filename = path.resolve(__dirname, root + name);
  const loaded = new Module(filename, module);
  loaded.require = dependency => {
    if (['react', 'lodash', 'classnames', 'prop-types'].includes(dependency)) return require(dependency);
    if (dependency === 'worksheet/util') return {
      SUMMARY_TYPE: { COMPLETED: 1, INCOMPLETE: 2, SUM: 3, AVERAGE: 4, MAXIMUM: 5, MINIMUM: 6 },
      checkCellIsEmpty: value => value == null || value === '' || value === '[]' || value === '["",""]',
      controlIsNumber: () => true, getSummaryNameByType: () => '统计', getSummaryInfo: () => ({ list: [] }), emitter: {},
    };
    if (dependency === 'src/util') return { toFixed: (value, dot) => Number(value).toFixed(dot) };
    if (dependency === 'ming-ui') return { Menu: 'Menu', MenuItem: 'MenuItem' };
    if (dependency === 'rc-trigger') return 'Trigger';
    if (dependency.includes('createDecoratedComponent')) return () => 'ClickAway';
    if (dependency === './SummaryContent') return load('SummaryContent.jsx');
    return {};
  };
  loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8').replace(/@autobind/g, ''), { loader: 'jsx', format: 'cjs' }).code, filename);
  return loaded.exports;
}
const Content = load('SummaryContent.jsx').default;
function value(props) {
  const result = Content({ control: { controlId: 'amount', type: 6, dot: 2 }, type: 6, rows: [], selectedIds: [], ...props });
  return React.Children.toArray(result.props.children).find(child => child.props && child.props.className === 'summaryValue').props.children;
}
test('selected row average excludes blank and invalid numeric values', () => {
  const rows = [10, '', null, 'bad', 20].map((amount, index) => ({ rowid: `${index}`, amount }));
  assert.equal(value({ summaryType: 4, rows, selectedIds: rows.map(row => row.rowid) }), '15.00');
  assert.equal(value({ summaryType: 4, summaryValue: null }), '-');
});
test('restored footer renders its trigger and opens the controlled popup', () => {
  const Cell = load('SummaryCell.jsx').default;
  const instance = new Cell({ control: { type: 2, controlId: 'title' }, rows: [], selectedIds: [] });
  instance.setState = patch => { instance.state = { ...instance.state, ...patch }; };
  instance.addListener = () => {};
  const trigger = React.Children.toArray(instance.render().props.children).find(child => child.type === 'Trigger');
  assert.ok(trigger, 'statistics trigger must be mounted');
  trigger.props.onPopupVisibleChange(true);
  assert.equal(instance.state.menuVisible, true);
});
global._l = text => text;
