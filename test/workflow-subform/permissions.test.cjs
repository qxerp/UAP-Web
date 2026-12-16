const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const React = require('react');
const esbuild = require('esbuild');

const filename = path.resolve(__dirname, '../../src/pages/workflow/WorkflowSettings/Detail/components/WriteFields/index.jsx');
const compiled = esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code;
const loaded = new Module(filename, module);
loaded.filename = filename;
loaded.require = name => {
  if (name === 'react') return React;
  if (name === 'lodash' || name === 'classnames') return require(name);
  if (name === 'styled-components') return { __esModule: true, default: new Proxy({}, { get: (_, tag) => () => tag }) };
  if (name === 'ming-ui') return { Checkbox: 'Checkbox', Icon: 'Icon', Dialog: 'Dialog', Switch: 'Switch' };
  if (name === 'antd') return { Tooltip: 'Tooltip' };
  if (name.endsWith('/enum')) return { NODE_TYPE: { LINK: 17 } };
  if (name.endsWith('/config.js')) return { DEF_TYPES: [], DEF_R_TYPES: [] };
  if (name.endsWith('/Inputs')) return { __esModule: true, default: 'Input' };
  throw new Error(`Unexpected UI dependency: ${name}`);
};
loaded._compile(compiled, filename);
const WriteFields = loaded.exports.default;
const find = (tree, predicate) => {
  if (!tree || typeof tree !== 'object') return undefined;
  if (Array.isArray(tree)) return tree.map(item => find(item, predicate)).find(Boolean);
  if (predicate(tree)) return tree;
  return find(tree.props && tree.props.children, predicate);
};
global._l = text => text;

test('native subform opens operation and column permissions and saves changes', () => {
  const detail = { id: 'detail', name: '子表', type: 34, property: 1, detailTable: true, workflow: false,
    subFormProperties: [{ id: 'title', name: '名称', type: 2, property: 1 }] };
  let saved;
  const component = new WriteFields({ ...WriteFields.defaultProps, data: [detail], updateSource: value => { saved = value; } });
  component.setState = patch => { component.state = { ...component.state, ...patch }; };
  const gear = find(component.render(), element => element.props && element.props['data-tip'] === '设置子表操作和列权限');
  assert.ok(gear, 'type-34 subform must expose its permission settings');
  gear.props.onClick();
  const toggle = find(component.render(), element => element.type === 'Switch');
  toggle.props.onClick();
  const add = find(component.render(), element => element.type === 'Checkbox' && element.props.text === '可新增明细');
  assert.ok(add);
  add.props.onClick(false);
  const dialog = find(component.render(), element => element.type === 'Dialog');
  assert.ok(find(dialog, element => element.props && element.props.title === '名称'), 'child column should render');
  dialog.props.onOk();
  assert.equal(saved.formProperties[0].workflow, true);
  assert.equal(saved.formProperties[0].allowAdd, '1');
  assert.equal(saved.formProperties[0].subFormProperties[0].id, 'title');
});
