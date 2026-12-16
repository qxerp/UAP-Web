const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function renderCreateWorksheet(appInfo) {
  let Page;
  const imports = {
    react: React,
    'react-dom': { render: element => { Page = element.type; } },
    lodash: require('lodash'),
    'src/common/preall': Component => Component,
    'styled-components': { div: () => 'div' },
    'src/pages/workflow/WorkflowSettings/enum': { FIELD_TYPE_LIST: [] },
    './config': { MENU_LIST: [], ADD_API_CONTROLS: [] },
  };
  // Mount the real page class without preall's unrelated login/bootstrap HOC.
  const source = fs.readFileSync('src/pages/worksheetApi/index.jsx', 'utf8').replace('@preall\n', '');
  vm.runInNewContext(esbuild.transformSync(source, { loader: 'jsx', format: 'cjs' }).code, {
    require: id => imports[id] || {}, _l: key => key, document: { getElementById: () => ({}) },
  });
  const page = new Page({});
  page.state = { data: [{ apiUrl: '/api/v1/open/', name: 'Example' }], appInfo };
  let example;
  page.renderRightContent = ({ data }) => { example = data; return null; };
  const html = renderToStaticMarkup(page.renderCreateWorksheet());
  return { html, example };
}

test('create worksheet documentation handles missing or empty section metadata', () => {
  for (const info of [{}, { apiResponse: { sections: [] } }, { apiResponse: { sections: null } }]) {
    const result = renderCreateWorksheet(info);
    assert.match(result.html, /worksheet\/addWorksheet/);
    assert.equal(result.example.sectionId, 'sectionId');
  }
});

test('create worksheet documentation uses real section and subgroup IDs', () => {
  const { html, example } = renderCreateWorksheet({ apiResponse: { sections: [
    { sectionId: 'root', name: 'Root', items: [{ id: 'child', name: 'Child', type: 2 }] },
    { sectionId: 'empty', name: 'Empty' },
  ] } });
  assert.equal(example.sectionId, 'root');
  assert.match(html, /Root-Child/);
  assert.match(html, /empty/);
});
