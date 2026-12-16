const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');

function harness(projectId = '102') {
  const pending = [];
  const saves = [];
  const bindings = [];
  const api = {
    getSuposConfig(args, options) {
      const request = { args, options, then(fn) { this.resolve = fn; return this; }, fail(fn) { this.reject = fn; return this; } };
      pending.push(request);
      return request;
    },
    saveSuposConfig(value) { saves.push(value); return { then() { return this; }, always() { return this; } }; },
    manageSuposBindings(args, options) {
      const request = { args, options, then(fn) { this.resolve = fn; return this; }, fail(fn) { this.reject = fn; return this; } };
      bindings.push(request);
      return request;
    },
  };
  const filename = path.resolve(__dirname, '../src/pages/Admin/integration/platformIntegration/supos/index.jsx');
  const original = Module._load;
  let Supos;
  try {
    Module._load = function(name, ...args) {
      if (name === 'src/api/extensions') return api;
      if (name === 'ming-ui') return {
        Button: ({ loading, ...props }) => React.createElement('button', props),
        Switch: ({ disabled }) => React.createElement('span', { 'data-disabled': String(disabled) }),
        Icon: () => null, LoadDiv: () => React.createElement('div'),
      };
      if (name.endsWith('.png') || name.endsWith('.less')) return {};
      return original.call(this, name, ...args);
    };
    const mod = new Module(filename, module);
    mod.filename = filename;
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    mod._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
    Supos = mod.exports.default;
  } finally { Module._load = original; }
  global._l = value => value;
  global.alert = () => {};
  const component = new Supos({ projectId, onClose() {} });
  component.setState = update => { component.state = { ...component.state, ...update }; };
  return { component, pending, saves, bindings };
}

const value = { tenantProjectId: '101', connectionId: 'one', url: 'https://supos.test', ak: '******', skConfigured: true, version: 1 };

test('an authorized organization can save a private copy of a loaded source', () => {
  const h = harness();
  h.component.loadConfig(); h.pending[0].resolve({ ...value, platformProjectId: '102' });
  const before = h.component.state.config;
  h.component.updateConfig('ak', 'changed'); h.component.saveConfig();
  assert.equal(before.ak, '******');
  assert.equal(h.saves.length, 1);
  assert.equal(h.component.renderInput('ak', 'AK').props.children[1].props.children.props.disabled, false);
  const html = require('react-dom/server').renderToStaticMarkup(h.component.render());
  assert.match(html, /首次保存/);
});

test('root organization retains editing and sends the existing config version', () => {
  const h = harness('101');
  h.component.loadConfig(); h.pending[0].resolve(value);
  h.component.updateConfig('ak', 'replacement'); h.component.saveConfig();
  assert.equal(h.saves.length, 1);
  assert.equal(h.saves[0].version, 1);
  assert.equal(h.saves[0].ak, 'replacement');
});

test('failed configuration loading stays read-only instead of enabling an empty save', () => {
  const h = harness('101');
  h.component.loadConfig(); h.pending[0].reject();
  h.component.saveConfig();
  assert.equal(h.saves.length, 0);
  assert.equal(h.component.renderInput('ak', 'AK').props.children[1].props.children.props.disabled, true);
  assert.match(require('react-dom/server').renderToStaticMarkup(h.component.render()), /无法加载当前组织的 supOS 配置/);
});

test('changing organization discards stale config responses and permits only its own loaded config', () => {
  const h = harness('101');
  h.component.loadConfig();
  const previous = h.component.props;
  h.component.props = { ...previous, projectId: '202' };
  h.component.componentDidUpdate(previous);
  assert.equal(h.pending[0].options.projectId, '101');
  assert.equal(h.pending[1].options.projectId, '202');
  h.pending[0].resolve(value);
  assert.equal(h.component.state.config.tenantProjectId, undefined);
  h.pending[1].resolve({ ...value, tenantProjectId: '201', connectionId: 'two' });
  assert.equal(h.component.state.config.connectionId, 'two');
  h.component.saveConfig();
  assert.equal(h.saves.length, 0);
});

test('missing trusted root metadata never enables shared configuration writes', () => {
  const h = harness('101');
  h.component.loadConfig(); h.pending[0].resolve({ ...value, tenantProjectId: undefined });
  h.component.saveConfig();
  assert.equal(h.saves.length, 0);
});

test('an unbound organization offers a connection action and keeps credential inputs disabled', () => {
  const h = harness('102');
  h.component.loadConfig(); h.pending[0].reject({ errorCode: 'EXTENSION_TENANT_UNBOUND' });
  const html = require('react-dom/server').renderToStaticMarkup(h.component.render());
  assert.match(html, /接入已有 supOS 连接/);
  assert.match(html, /配置来源组织 ID/);
  assert.equal(h.component.canEditConfig(), false);
});

test('binding targets the current organization using the selected root revision and reloads its config', () => {
  const h = harness('9007199254740993');
  h.component.loadConfig();
  h.pending[0].reject({ errorCode: 'EXTENSION_TENANT_UNBOUND' });
  h.component.setState({ sourceProjectId: '101' });
  h.component.bindConnection();
  assert.deepEqual(h.bindings[0].options, { projectId: '101' });
  h.bindings[0].resolve({ tenant: { revision: 4 }, independentCopy: true });
  assert.deepEqual(h.bindings[1].args, {
    projectId: '9007199254740993', expectedTenantRevision: 4, expectedBindingRevision: 0, status: 'active', syncEnabled: true,
  });
  h.bindings[1].resolve();
  assert.equal(h.pending[1].options.projectId, '9007199254740993');
});

test('an older API cannot silently turn a copy into a shared binding', () => {
  const h = harness('102');
  h.component.setState({ unbound: true, sourceProjectId: '101' });
  h.component.bindConnection();
  h.bindings[0].resolve({ tenant: { revision: 4 } });
  assert.equal(h.bindings.length, 1);
  assert.equal(h.component.state.binding, false);
});

test('moving to a new remote requires fresh credentials before saving', () => {
  const h = harness('101');
  h.component.loadConfig(); h.pending[0].resolve(value);
  h.component.updateConfig('url', 'https://new.example'); h.component.saveConfig();
  assert.equal(h.saves.length, 0);
  h.component.updateConfig('ak', 'new-ak'); h.component.updateConfig('sk', 'new-sk'); h.component.saveConfig();
  assert.equal(h.saves.length, 1);
  assert.equal(h.saves[0].replaceSource, true);
});

const chrome = process.env.CHROME_BIN || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(file => fs.existsSync(file));

test('all supOS footer actions are reachable by scrolling a short admin panel at normal zoom', { skip: !chrome }, async () => {
  const h = harness('101');
  h.component.loadConfig();
  h.pending[0].resolve(value);
  const admin = path.resolve(__dirname, '../src/pages/Admin');
  const css = await require('less').render(['index.less', 'integration/platformIntegration/supos/style.less']
    .map(file => fs.readFileSync(path.join(admin, file), 'utf8')).join('\n'));
  const markup = require('react-dom/server').renderToStaticMarkup(h.component.render());
  const html = `<!doctype html><style>${css.css}
    body { margin: 0; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    header { height: 64px; flex: none; }
  </style><header></header>${markup}<output hidden></output><script>
    const buttons = [...document.querySelectorAll('.suposFooter button')];
    const visible = b => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)); };
    const belowFold = buttons.every(b => !visible(b));
    let pane = buttons[0].parentElement;
    while (pane && !(/^(auto|scroll)$/.test(getComputedStyle(pane).overflowY) && pane.scrollHeight > pane.clientHeight)) pane = pane.parentElement;
    if (pane) pane.scrollTop = pane.scrollHeight;
    document.querySelector('output').textContent = belowFold && buttons.length === 2 && buttons.every(visible) ? 'reachable' : 'clipped';
  </script>`;
  const output = require('node:child_process').execFileSync(chrome, [
    '--headless', '--disable-gpu', '--disable-background-networking', '--window-size=1280,720', '--dump-dom',
    'data:text/html;charset=utf-8,' + encodeURIComponent(html),
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 });
  assert.equal(output.match(/<output hidden="">([^<]+)<\/output>/)?.[1], 'reachable');
});
