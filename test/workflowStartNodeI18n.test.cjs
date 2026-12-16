const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function fixture(language, item) {
  const catalog = {};
  vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), catalog);
  const loaded = { exports: {} };
  const file = 'src/pages/workflow/WorkflowSettings/EditFlow/components/NodeOperate.jsx';
  const dependencies = {
    'ming-ui': {}, antd: {},
    '../../../api/flowNode': {}, './CopyNode': {},
    '../../enum': { NODE_TYPE: { FIRST: 0, BRANCH_ITEM: 2 }, APP_TYPE: { SHEET: 1 } },
    'ming-ui/decorators/withClickAway': {},
    'ming-ui/decorators/createDecoratedComponent': () => () => null,
    'styled-components': { __esModule: true, default: { span: () => () => null } },
    'rc-trigger': {}, 'rc-trigger/assets/index.css': {},
  };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
    module: loaded, exports: loaded.exports,
    _l: key => catalog.translations[key] || key,
    require: name => Object.prototype.hasOwnProperty.call(dependencies, name) ? dependencies[name] : require(name),
  });
  return new loaded.exports.default({ item });
}

test('Vietnamese canvas translates the persisted default worksheet trigger title without rewriting it', () => {
  const item = { typeId: 0, appType: 1, name: '工作表事件触发' };
  const component = fixture('vi', item);
  const html = renderToStaticMarkup(component.renderNodeName());
  assert.match(html, /Kích hoạt từ Bảng tính/);
  assert.doesNotMatch(html, /工作表事件触发/);
  assert.equal(item.name, '工作表事件触发');
});

test('canvas preserves custom trigger titles and names on non-trigger nodes', () => {
  for (const item of [
    { typeId: 0, appType: 1, name: '客户变更通知' },
    { typeId: 0, appType: 1, name: 'Marketing trigger' },
    { typeId: 4, appType: 1, name: '工作表事件触发' },
  ]) assert.ok(renderToStaticMarkup(fixture('vi', item).renderNodeName()).includes(item.name));
});

test('editing retains the original saved node name', () => {
  const component = fixture('vi', { typeId: 0, appType: 1, name: '工作表事件触发' });
  component.state.isEdit = true;
  assert.match(renderToStaticMarkup(component.renderNodeName()), /value="工作表事件触发"/);
});
