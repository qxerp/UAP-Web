const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const _ = require('lodash');

const list = [{ type: 'connectList', txt: 'My connections', icon: 'connect' }];
const dataIntegrationList = ['dataConnect', 'source', 'task'].map(type => ({ type, txt: type }));
const ConnectList = () => null;
const Connector = () => null;

function load(file, config, project = { projectId: 'p', isSuperAdmin: true }, onNavigate = () => assert.fail('unexpected navigation during allowed render')) {
  const module = { exports: {} };
  const dependencies = {
    react: React,
    lodash: _,
    classnames: require('classnames'),
    'styled-components': { __esModule: true, default: { div: () => 'section' } },
    'react-router-dom': { Link: ({ children }) => React.createElement('a', null, children), Route: 'route', Switch: 'switch' },
    './config': { list, dataIntegrationList },
    'src/pages/integration/config.js': { integrationConfig: [], dataIntegrationList },
    'src/util': { getCurrentProject: () => project, emitter: {}, upgradeVersionDialog: () => 'service-not-deployed' },
    './apiIntegration/ConnectList': { __esModule: true, default: ConnectList },
    './dataIntegration/connector': { __esModule: true, default: Connector },
    'src/router/navigateTo': { navigateTo: onNavigate },
  };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
    module, exports: module.exports, _l: key => key, _, md: { global: { Config: config } },
    window: {}, localStorage: { getItem: () => 'p' },
    require: name => dependencies[name] || { __esModule: true, default: () => null },
  });
  return module.exports.default;
}

function descendants(node, predicate) {
  if (!React.isValidElement(node)) return [];
  return (predicate(node) ? [node] : []).concat(React.Children.toArray(node.props.children).flatMap(child => descendants(child, predicate)));
}

test('disabled pipeline hides its sidebar while preserving API connections and default selection', () => {
  const Nav = load('src/pages/integration/Sidenav.jsx', { EnableDataPipeline: false });
  const html = renderToStaticMarkup(React.createElement(Nav, { isSuperAdmin: true, match: { params: {} } }));
  assert.ok(html.includes('My connections'));
  assert.ok(!html.includes('数据集成'));
  assert.match(html, /class="Bold Font14 cur"/);
});

test('enabled pipeline remains visible for administrators but not ordinary members', () => {
  const Nav = load('src/pages/integration/Sidenav.jsx', { EnableDataPipeline: true });
  const render = isSuperAdmin => renderToStaticMarkup(React.createElement(Nav, { isSuperAdmin, match: { params: {} } }));
  assert.ok(render(true).includes('数据集成'));
  assert.ok(!render(false).includes('数据集成'));
});

test('default integration route opens connections instead of the ETL connector', () => {
  const Hub = load('src/pages/integration/index.jsx', { IsLocal: true, EnableDataPipeline: false });
  const routes = descendants(new Hub({ match: { params: {} } }).render(), n => n.type === 'route');
  assert.equal(routes.find(n => n.props.path === '*').props.component().type, ConnectList);
});

test('disabled enterprise pipeline keeps deployment guidance without mounting a task page', () => {
  const Hub = load('src/pages/integration/index.jsx', { IsLocal: true, EnableDataPipeline: false });
  const routes = descendants(new Hub({ match: { params: { type: 'task' } } }).render(), n => n.type === 'route');
  const output = routes.find(n => n.props.path === '/integration/task').props.component();
  assert.match(renderToStaticMarkup(output), /service-not-deployed/);
});

test('ordinary members cannot open any ETL route including task configuration', () => {
  for (const type of ['dataConnect', 'source', 'task', 'taskCon']) {
    const destinations = [];
    const Hub = load('src/pages/integration/index.jsx', { EnableDataPipeline: true },
      { projectId: 'p', isSuperAdmin: false }, path => destinations.push(path));
    assert.equal(new Hub({ match: { params: { type } } }).render(), '');
    assert.deepEqual(destinations, ['/integration/connectList']);
  }
});

test('enabled enterprise administrator can still mount the connector page', () => {
  const Hub = load('src/pages/integration/index.jsx', { IsLocal: true, EnableDataPipeline: true });
  const routes = descendants(new Hub({ match: { params: { type: 'dataConnect' } } }).render(), n => n.type === 'route');
  assert.equal(routes.find(n => n.props.path === '/integration/dataConnect').props.component().type, Connector);
});
