const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { transformSync } = require('esbuild');
const React = require('react');

const trigger = 'test-trigger';
const dependencies = {
  react: { ...React, useState: initial => [initial, () => {}] },
  'ming-ui': { Icon: 'test-icon' },
  antd: { Input: Object.assign(() => null, { Group: 'test-input-group' }), Button: 'test-button' },
  'rc-trigger': trigger,
  'styled-components': { div: () => 'test-button-wrap' },
  'src/pages/AppHomepage/components/SelectIcon': 'test-select-icon',
  'src/components/SvgIcon': 'test-svg-icon',
};
const compiled = transformSync(
  readFileSync('src/pages/customPage/components/editWidget/button/BtnName.jsx', 'utf8'),
  { loader: 'jsx', format: 'cjs' },
).code;
const moduleStub = { exports: {} };
vm.runInNewContext(compiled, { module: moduleStub, require: name => dependencies[name], _l: text => text });
const BtnName = moduleStub.exports.default;

function pickerFor(setting, update) {
  const root = BtnName({ btnSetting: setting, setBtnSetting: update });
  const inputGroup = root.props.children[1];
  const chooser = inputGroup.props.children.find(child => child.type === trigger);
  return chooser.props.popup.props;
}

test('changing the color of a button with an icon writes one patch without discarding its icon', () => {
  const setting = { name: 'My employee record', color: '#f69926', config: { icon: 'plus', iconUrl: '/plus.svg' } };
  const changes = [];
  const picker = pickerFor(setting, patch => changes.push(patch));
  picker.onModify({ iconColor: '#2f54eb', icon: picker.icon, iconUrl: picker.iconUrl });
  assert.equal(changes.length, 1);
  assert.equal(changes[0].color, '#2f54eb');
  const updated = { ...setting, ...changes[0] };
  assert.equal(updated.config.iconUrl, '/plus.svg');
  assert.equal(pickerFor(updated, () => {}).iconColor, '#2f54eb');
});

test('a picker result changing both color and icon applies both in the same update', () => {
  const setting = { color: '#f69926', config: { icon: 'plus', iconUrl: '/plus.svg', confirm: true } };
  const changes = [];
  pickerFor(setting, patch => changes.push(patch)).onModify({ iconColor: '#2f54eb', icon: 'star', iconUrl: '/star.svg' });
  assert.equal(changes.length, 1);
  assert.equal(changes[0].color, '#2f54eb');
  assert.equal(changes[0].config.icon, 'star');
  assert.equal(changes[0].config.iconUrl, '/star.svg');
  assert.equal(changes[0].config.confirm, true);
});
