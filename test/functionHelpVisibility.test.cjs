const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const ReactDOM = require('react-dom');
const { act, Simulate } = require('react-dom/test-utils');
const jsdom = require('jsdom');

function load(file, env = {}, dependencies = {}) {
  const module = { exports: {} };
  const code = esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code;
  vm.runInNewContext(code, { module, exports: module.exports, URL, _l: text => text, ...env,
    require: name => Object.prototype.hasOwnProperty.call(dependencies, name) ? dependencies[name] : require(name) });
  return module.exports;
}

test('help bootstrap preserves false and normalizes legacy boolean forms without forced hiding', () => {
  const helper = load('src/common/helpSettings.js');
  for (const value of [false, 0, 'false', '0']) assert.equal(helper.isHelpHidden({ hideHelpTip: value }), false);
  for (const value of [true, 1, 'true', undefined, null, 'unknown']) assert.equal(helper.isHelpHidden({ hideHelpTip: value }), true);
  assert.doesNotMatch(fs.readFileSync('src/common/preall.js', 'utf8'), /SysSettings\.hideHelpTip\s*=\s*true/);
});

test('help destinations use existing documentation or configured center, without executable URLs', () => {
  const { resolveHelpUrl } = load('src/common/helpSettings.js');
  assert.equal(resolveHelpUrl('https://help.nocode.com/flow51'), 'https://www.qxerp.com/help.html');
  assert.equal(resolveHelpUrl('https://help.nocode.com/integration2'), 'https://www.qxerp.com/help.html');
  assert.equal(resolveHelpUrl('https://help.mingdao.com/view8'), 'https://www.qxerp.com/help.html');
  assert.equal(resolveHelpUrl('https://help.nocode.com/sheet43#example', 'https://docs.example.com/help/'), 'https://docs.example.com/help/sheet43#example');
  assert.equal(resolveHelpUrl('https://help.mingdao.com/flow51', '/docs'), '/docs/flow51');
  assert.equal(resolveHelpUrl('https://help.mingdao.com/getting-started'), 'https://www.qxerp.com/help.html');
  assert.equal(resolveHelpUrl('https://www.qxerp.com/help.html'), 'https://www.qxerp.com/help.html');
  assert.equal(resolveHelpUrl('https://www.qxerp.com/help.html', 'https://docs.example.com/index.html'), 'https://docs.example.com/index.html');
  assert.equal(resolveHelpUrl('https://help.mingdao.com/flow51', 'https://docs.example.com/index.html'), 'https://docs.example.com/index.html');
  assert.equal(resolveHelpUrl('https://example.com/reference'), 'https://example.com/reference');
  assert.equal(resolveHelpUrl('javascript:alert(1)'), '');
  assert.equal(resolveHelpUrl('https://help.nocode.com/', 'javascript:alert(1)'), '');
});

test('shared help renders menu content, reacts to live settings and opens the resolved document', () => {
  const document = jsdom.jsdom('<div id="root"></div>'); const window = document.defaultView;
  const previous = { window: global.window, document: global.document }; Object.assign(global, { window, document });
  const md = { global: { SysSettings: { hideHelpTip: true }, Config: {} } }; const opened = [];
  window.open = (...args) => opened.push(args);
  const helper = load('src/common/helpSettings.js', { window, md });
  const Support = load('src/ming-ui/components/Support.jsx', { window, md }, {
    'ming-ui': { Icon: () => React.createElement('i'), Tooltip: ({ children }) => children },
    'src/common/helpSettings': helper,
  }).default;
  const root = document.getElementById('root');
  try {
    act(() => ReactDOM.render(React.createElement(Support, { href: 'https://help.nocode.com/flow51' }, React.createElement('div', null, 'Help menu')), root));
    assert.equal(root.textContent, '');
    act(() => helper.applyHelpSettings({ hideHelpTip: false }));
    assert.equal(root.textContent, 'Help menu');
    Simulate.click(root.querySelector('[role="link"]'));
    assert.equal(opened[0][0], 'https://www.qxerp.com/help.html');
    act(() => helper.applyHelpSettings({ hideHelpTip: true })); assert.equal(root.textContent, '');
  } finally { ReactDOM.unmountComponentAtNode(root); window.close(); Object.assign(global, previous); }
});

test('system-help update applies only successful persistence; failed save leaves visibility unchanged', () => {
  for (const outcome of ['success', 'false', 'failure']) {
    const md = { global: { SysSettings: { hideHelpTip: true } } }; let finished = 0; const alerts = [];
    const window = { Event: class {}, dispatchEvent() {} };
    const helper = load('src/common/helpSettings.js', { window, md });
    let done; let fail;
    const settings = load('src/pages/NewPrivateDeployment/common.js', { md, window, alert: (...args) => alerts.push(args) }, {
      'src/api/privateSysSetting': { editSysSettings: () => ({ then: (success, failure) => { done = success; fail = failure; } }) },
      'src/common/helpSettings': helper,
      './parseForbidSuites': { parseForbidSuiteIds: () => [] },
    });
    settings.updateSysSettings({ hideHelpTip: false }, () => finished++);
    assert.equal(md.global.SysSettings.hideHelpTip, true);
    if (outcome === 'failure') fail(new Error('offline')); else done(outcome === 'success');
    assert.equal(md.global.SysSettings.hideHelpTip, outcome !== 'success');
    assert.equal(finished, outcome === 'success' ? 1 : 0);
    assert.equal(alerts.length, outcome === 'success' ? 1 : 0);
  }
});
