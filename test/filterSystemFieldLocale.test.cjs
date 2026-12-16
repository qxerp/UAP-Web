const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const translations = { '拥有者': 'Owner', '创建人': 'Created by', '创建时间': 'Created time', '最近修改时间': 'Last modified time', '最近修改人': 'Last modified by' };
function load(file, keyword) {
  const module = { exports: {} };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
    module, exports: module.exports, _l: text => translations[text] || text,
    require: name => {
      if (name === 'react' && keyword !== undefined) return { ...React, useState: () => React.useState(keyword) };
      if (name === 'ming-ui') return { Menu: props => React.createElement('ul', null, props.children), MenuItem: props => React.createElement('li', null, props.children), Input: () => null };
      if (name === 'worksheet/components/Basics') return { VerticalMiddle: props => React.createElement('div', null, props.children) };
      if (name === 'src/pages/widgetConfig/util') return { getIconByType: () => 'text' };
      if (name.endsWith('.less')) return {};
      if (name.startsWith('.')) return load(path.resolve(path.dirname(file), `${name}.js`));
      return require(name);
    },
  });
  return module.exports;
}
const SelectControls = load(path.join(root, 'src/pages/worksheet/common/WorkSheetFilter/components/SelectControls.jsx')).default;
test('filter selector localizes native system labels without translating business fields', () => {
  const controls = [
    ...Object.keys(translations).map((controlName, i) => ({ controlId: ['ownerid', 'caid', 'ctime', 'utime', 'uaid'][i], controlName, type: 26 })),
    { controlId: 'custom', controlName: '拥有者', type: 2 },
    { controlId: 'name', controlName: 'Name', type: 2 },
    { controlId: 'rowid', controlName: 'Custom identifier', type: 2 },
  ];
  const before = JSON.stringify(controls);
  const html = renderToStaticMarkup(React.createElement(SelectControls, { controls }));
  for (const text of Object.values(translations)) assert.ok(html.includes(`>${text}</span>`), `missing ${text}`);
  assert.ok(html.includes('>拥有者</span>'));
  assert.ok(html.includes('>Name</span>'));
  assert.ok(html.includes('>Custom identifier</span>'));
  assert.equal(JSON.stringify(controls), before);
  const custom = renderToStaticMarkup(React.createElement(SelectControls, { controls: [
    { controlId: 'caid', controlName: 'Author override', type: 26 },
  ] }));
  assert.ok(custom.includes('>Author override</span>'));
  assert.ok(!custom.includes('>Created by</span>'));
});

test('filter selector searches the translated system name', () => {
  const Component = load(path.join(root, 'src/pages/worksheet/common/WorkSheetFilter/components/SelectControls.jsx'), 'owner').default;
  const html = renderToStaticMarkup(React.createElement(Component, { controls: [
    { controlId: 'ownerid', controlName: '拥有者', type: 26 },
    { controlId: 'caid', controlName: '创建人', type: 26 },
  ] }));
  assert.ok(html.includes('>Owner</span>'));
  assert.ok(!html.includes('>Created by</span>'));
});
