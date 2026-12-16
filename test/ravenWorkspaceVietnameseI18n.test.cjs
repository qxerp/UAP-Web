const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { gettextToI18next } = require('i18next-conv');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const Workspace = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx').default;
const catalog = {};
vm.runInNewContext(fs.readFileSync('locale/vi/mdTranslation.js', 'utf8'), catalog);
const translate = (key, ...args) => (catalog.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);

for (const section of ['overview', 'roles', 'worksheets', 'customPages', 'customActions', 'workflows', 'assistants']) {
  test(`Vietnamese workspace ${section} renders without Chinese fixed copy`, () => {
    const previous = global._l;
    global._l = translate;
    try {
      const plan = { overview: { applicationName: 'Quản lý Marketing' }, worksheets: [{ logicalKey: 'campaign', label: 'Chiến dịch', fields: [], views: [] }] };
      const html = renderToStaticMarkup(React.createElement(Workspace, { plan, activeSection: section }));
      assert.doesNotMatch(html, /[\u3400-\u9fff]/);
      assert.match(html, /Quản lý Marketing/);
    } finally { global._l = previous; }
  });
}

test('Vietnamese workspace controller messages and footer have usable translations in both catalogs', async () => {
  const po = JSON.parse(await gettextToI18next('vi', fs.readFileSync('locale/vi/mdTranslation.po', 'utf8')));
  const source = fs.readFileSync('src/components/Mingo/modules/RavenBuilderGo/index.jsx', 'utf8');
  const keys = [...new Set([...source.matchAll(/_l\('([^']+)'/g)].map(match => match[1])), '确认方案并开始搭建'];
  for (const key of keys) {
    assert.doesNotMatch(translate(key), /[\u3400-\u9fff]/, key);
    assert.equal(po[key], catalog.translations[key], key);
  }
});
