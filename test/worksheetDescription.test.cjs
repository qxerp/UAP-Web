const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { transformSync } = require('esbuild');
const React = require('react');

function loadComponent(file, dependencies, globals = {}) {
  const module = { exports: {} };
  const source = readFileSync(`src/pages/worksheet/common/${file}`, 'utf8');
  const { code } = transformSync(source, { loader: 'jsx', format: 'cjs' });
  vm.runInNewContext(code, { module, require: name => dependencies[name], _l: text => text, ...globals });
  return module.exports.default;
}

function findDescriptionItem(node) {
  if (Array.isArray(node)) {
    return node.map(findDescriptionItem).find(Boolean);
  }
  if (node?.type === 'menu-item' && node.props.children?.props?.children === '工作表说明') {
    return node;
  }
  return node?.props ? findDescriptionItem(node.props.children) : undefined;
}

function renderDescriptionMenu(onEditSheetDesc) {
  const changes = [];
  const SheetMoreOperate = loadComponent(
    'Sheet/SheetMoreOperate.jsx',
    {
      react: { ...React, useState: () => [true, visible => changes.push(visible)] },
      'prop-types': require('prop-types'),
      'ming-ui': { Menu: 'menu', MenuItem: 'menu-item', Icon: 'icon' },
      'rc-trigger': 'trigger',
      'src/pages/FormSet/util.js': { isOpenPermit: () => false },
      'src/pages/FormSet/config.js': { permitList: {} },
      lodash: require('lodash'),
      'src/pages/worksheet/redux/actions/util': { canEditApp: () => true, canEditData: () => false },
    },
    { md: { global: { SysSettings: {} } } },
  );
  const menu = SheetMoreOperate({
    isCharge: true,
    worksheetInfo: { worksheetId: 'sheet', desc: '' },
    controls: [],
    onEditSheetDesc,
  });
  return { item: findDescriptionItem(menu), changes };
}

test('a worksheet without a description offers the edit action in the more menu', () => {
  let opened = false;
  const { item, changes } = renderDescriptionMenu(() => {
    opened = true;
  });
  assert.ok(item);
  item.props.onClick();
  assert.deepEqual(changes, [false]);
  assert.equal(opened, true);
});

test('the menu does not offer description editing without permission', () => {
  assert.equal(renderDescriptionMenu().item, undefined);
});

for (const success of [true, false]) {
  test(`saving a new description with API result ${success}`, () => {
    const requests = [];
    const alerts = [];
    const saved = [];
    const SheetDesc = loadComponent(
      'SheetDesc/SheetDesc.jsx',
      {
        react: React,
        'src/api/worksheet': {
          updateWorksheetDec: args => {
            requests.push({ ...args });
            return {
              then: resolve => {
                resolve(success);
                return { fail: () => {} };
              },
            };
          },
        },
      },
      { alert: message => alerts.push(message) },
    );
    const dialog = new SheetDesc({ worksheetId: 'sheet', desc: '', onSave: desc => saved.push(desc) });
    dialog.state.desc = '业务说明';
    dialog.handleSave();
    assert.deepEqual(requests, [{ worksheetId: 'sheet', dec: '业务说明' }]);
    assert.deepEqual(saved, success ? ['业务说明'] : []);
    assert.deepEqual(alerts, [success ? '修改成功' : '修改描述失败']);
  });
}
