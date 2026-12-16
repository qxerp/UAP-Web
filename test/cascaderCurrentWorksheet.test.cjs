const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const babel = require('babel-core');

test('cascader sources include the current worksheet and require a single-sheet hierarchy view', () => {
  const filename = path.join(__dirname, '../src/pages/widgetConfig/widgetSetting/components/SelectDataSource.jsx');
  const { code } = babel.transform(fs.readFileSync(filename, 'utf8'), {
    babelrc: false,
    presets: [['env', { modules: 'commonjs' }], 'react', 'stage-2'],
    filename,
  });
  const picker = Symbol('worksheet picker');
  const react = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: initial => [initial, () => {}],
  };
  const imports = {
    react,
    'prop-types': {},
    'ming-ui': {},
    'react-use': { useSetState: initial => [initial, () => {}] },
    'styled-components': { div: () => Symbol('styled div') },
    classnames: () => '',
    'src/api/appManagement': {},
    './SelectSheetFromApp': picker,
    lodash: require('lodash'),
    moment: () => {},
  };
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: name => imports[name], _l: text => text });
  const tree = module.exports.default({
    editType: 1,
    appId: 'app',
    globalSheetInfo: { appId: 'app', worksheetId: 'departments' },
  });
  const findPicker = node => node && (node.type === picker ? node : (node.children || []).map(findPicker).find(Boolean));
  const { config } = findPicker(tree).props;
  const sheet = config.find(item => item.key === 'sheet');
  const view = config.find(item => item.key === 'view');
  assert.ok(!sheet.filter || sheet.filter({ value: 'departments' }));
  assert.ok(view.filter({ viewType: 2, childType: 1 }));
  assert.ok(!view.filter({ viewType: 2, childType: '2' }));
  assert.ok(!view.filter({ viewType: 0, childType: 1 }));
});
