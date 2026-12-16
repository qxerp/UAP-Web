const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
const catalog = {};
vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), catalog);
const translate = key => catalog.translations[key] || key;

function load(file, dependencies = {}, tr = translate) {
  const module = { exports: {} };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
    module, exports: module.exports, _l: tr,
    require: name => {
      if (Object.prototype.hasOwnProperty.call(dependencies, name)) return dependencies[name];
      if (name.endsWith('.less')) return {};
      return require(name);
    },
  });
  return module.exports;
}

test('Display Columns localizes six reserved system fields without mutating saved names or selection IDs', () => {
  global._l = translate;
  const columns = [
    { controlId: 'rowid', controlName: '记录ID', type: 2 },
    { controlId: 'caid', controlName: '创建人', type: 26 },
    { controlId: 'ownerid', controlName: '拥有者', type: 26 },
    { controlId: 'uaid', controlName: '最近修改人', type: 26 },
    { controlId: 'ctime', controlName: '创建时间', type: 16 },
    { controlId: 'utime', controlName: '最近修改时间', type: 16 },
    { controlId: 'business', controlName: '创建人', type: 2 },
    { controlId: 'rowid', controlName: 'Custom ID', type: 2 },
  ];
  const before = JSON.stringify(columns);
  let changed;
  const SortColumns = load('src/pages/worksheet/components/SortColumns/SortColumns.jsx', {
    'worksheet/components/DropdownWrapper': () => null,
    'worksheet/common/ChangeColumn': props => React.createElement('div', null,
      props.columns.map((c, i) => React.createElement('span', { key: i }, c.controlName))),
    'src/pages/worksheet/common/WorkSheetFilter/components/controlLocale': loadModule('src/pages/worksheet/common/WorkSheetFilter/components/controlLocale.js'),
  }).default;
  const component = new SortColumns({ ...SortColumns.defaultProps, layout: 2, columns, onChange: value => { changed = value; } });
  const output = component.render();
  const html = renderToStaticMarkup(output);
  for (const text of ['Row ID', 'Creator', 'Owner', 'Last modified by', 'Create Date', 'Last modification time']) {
    assert.ok(html.includes(`>${text}</span>`), `missing ${text}`);
  }
  assert.ok(html.includes('>创建人</span>'), 'business label must remain unchanged');
  assert.ok(html.includes('>Custom ID</span>'));
  assert.equal(JSON.stringify(columns), before);
  output.props.children.props.onChange({ selected: ['rowid', 'ownerid'], newControlSorts: ['ownerid', 'rowid'] });
  assert.deepEqual(changed.newShowControls, ['rowid', 'ownerid']);
  delete global._l;
});

test('View settings navigation translates table type with the active catalog even when constants loaded before it', () => {
  const constants = load('src/pages/worksheet/constants/enum.js', {
    'src/pages/widgetConfig/config/widget.js': { WIDGETS_TO_API_TYPE_ENUM: {} },
  }, key => key);
  const SideNav = load('src/pages/worksheet/common/ViewConfig/components/SideNav.jsx', {
    'src/pages/worksheet/constants/enum': constants,
    'ming-ui': { Icon: () => null },
    'src/pages/FormSet/config.js': { permitList: {} },
    'src/pages/FormSet/util.js': { isOpenPermit: () => false },
    'src/pages/widgetConfig/config/widget.js': { SYS_CONTROLS_WORKFLOW: [] },
    '../config': { viewTypeConfig: [{ type: 'Setting', name: '视图设置' }], viewTypeGroup: [{ name: 'base', list: ['Setting'] }], baseSetList: { sheet: ['Setting'] } },
  }).default;
  const html = renderToStaticMarkup(React.createElement(SideNav, { view: { viewType: 0 }, currentSheetInfo: {} }));
  assert.ok(html.includes('Grid view'), html);
  assert.ok(!html.includes('表格视图'), html);
});
