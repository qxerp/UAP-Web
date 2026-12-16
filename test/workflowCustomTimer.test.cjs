const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const DATE_TYPE = { DAY: 1, WEEK: 2, MONTH: 3, YEAR: 4, WORK: 5, CUSTOM: 6, HOUR: 7 };
global._l = text => text;
global.md = { global: { Config: { IsLocal: true } } };
global.alert = () => {};
const filename = path.resolve(__dirname, '../src/pages/workflow/WorkflowSettings/Detail/Start/LoopConfig.jsx');
const original = Module._load;
let LoopConfig, checkTimingTriggerConfig;
try {
  Module._load = function(name, ...args) {
    if (['react', 'lodash', 'moment', 'classnames'].includes(name)) return original.call(this, name, ...args);
    if (name === 'styled-components') return { div: () => function Wrapper() { return null; } };
    if (name === '../../enum') return { DATE_TYPE };
    return { Dropdown: function Dropdown() {}, Icon: function Icon() {}, RadioGroup: function RadioGroup() {}, DateTime: function DateTime() {} };
  };
  const m = new Module(filename, module);
  m.filename = filename;
  m.paths = Module._nodeModulePaths(path.dirname(filename));
  m._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
  LoopConfig = m.exports.default;
  checkTimingTriggerConfig = m.exports.checkTimingTriggerConfig;
} finally { Module._load = original; }
function walk(node, visit) {
  if (!node) return;
  if (Array.isArray(node)) return node.forEach(x => walk(x, visit));
  visit(node);
  if (node.props) walk(node.props.children, visit);
}
test('switching custom timing renders only a complete config in the first update', () => {
  let updates = 0;
  const data = { executeTime: '2026-10-19 08:01', repeatType: 0, config: {}, weekDays: [] };
  const component = new LoopConfig({ data, updateSource: (patch, callback) => {
    updates++;
    component.props = { ...component.props, data: { ...component.props.data, ...patch } };
    if (component.props.data.repeatType === DATE_TYPE.CUSTOM) {
      assert.doesNotThrow(() => component.renderContent());
      assert.ok(checkTimingTriggerConfig(component.props.data.config));
    }
    if (callback) callback();
  } });
  let dropdown;
  walk(component.render(), node => {
    if (node.props?.data?.some(x => x.value === DATE_TYPE.CUSTOM)) dropdown = node;
  });
  dropdown.props.onChange(DATE_TYPE.CUSTOM);
  assert.equal(updates, 1);
  assert.deepEqual(component.props.data.config.minute.values, ['1']);
  assert.deepEqual(component.props.data.config.hour.values, ['8']);
  const roundTrip = JSON.parse(JSON.stringify(component.props.data));
  assert.doesNotThrow(() => new LoopConfig({ data: roundTrip }).renderContent());
});
test('incomplete custom configs are rejected without crashing; numeric zero is valid', () => {
  for (const config of [undefined, null, {}, { minute: {} }]) {
    assert.equal(checkTimingTriggerConfig(config), false);
  }
  const config = { minute: { type: 3, values: [0] }, hour: { type: 3, values: [0] }, day: { type: 1, values: [] }, week: { type: 0, values: [] }, month: { type: 1, values: [] } };
  assert.equal(checkTimingTriggerConfig(config), true);
});
test('switching back to a preset resets custom config in the same update', () => {
  let patch;
  const component = new LoopConfig({ data: { executeTime: '2026-10-19 08:01', repeatType: DATE_TYPE.CUSTOM, config: {} }, updateSource: value => patch = value });
  component.disposeDateRule(DATE_TYPE.WORK);
  assert.equal(patch.repeatType, DATE_TYPE.WORK);
  assert.equal(patch.frequency, DATE_TYPE.WEEK);
  assert.equal(patch.interval, 1);
  assert.equal(patch.config, null);
  assert.deepEqual(patch.weekDays, [1, 2, 3, 4, 5]);
});
