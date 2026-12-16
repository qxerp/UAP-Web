const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const esbuild = require('esbuild');

async function loadImportApp() {
  const project = path.resolve(__dirname, '..');
  const result = await esbuild.build({
    absWorkingDir: project,
    entryPoints: ['src/pages/Admin/app/appManagement/modules/ImportApp.jsx'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    external: ['react', 'classnames'],
    plugins: [{
      name: 'import-check-dependencies',
      setup(build) {
        build.onResolve({ filter: /^(antd|ming-ui|src\/.*|.*\.png|.*\.less|\.\/pollingImport|\.\.\/\.\.\/\.\.\/config)$/ }, args => ({
          path: args.path, namespace: 'test',
        }));
        build.onLoad({ filter: /.*/, namespace: 'test' }, args => ({
          contents: args.path === 'src/util/pssId'
            ? 'export const getPssId = () => "test-session";'
            : 'module.exports = {};',
        }));
      },
    }],
  });
  const compiled = new Module(path.join(project, 'import-check-test.cjs'), module);
  compiled.paths = Module._nodeModulePaths(project);
  compiled._compile(result.outputFiles[0].text, compiled.id);
  return compiled.exports.default;
}

test('app import check uses the session and handles an expired session without losing the upload key', async () => {
  const previous = { $: global.$, md: global.md, _l: global._l };
  global._l = value => value;
  global.md = { global: { Account: { accountId: '1' }, Config: { AppFileServer: '/wwwapi/package' } } };
  let request;
  let onDone;
  let onFail;
  global.$ = {
    ajax: options => {
      request = options;
      return { done(handler) { onDone = handler; return this; }, fail(handler) { onFail = handler; return this; } };
    },
  };
  try {
    const ImportApp = await loadImportApp();
    const dialog = new ImportApp({ projectId: '6032573333520416' });
    const url = 'sapk/11111111111/20261203/test-package.sapk';
    dialog.state.url = url;
    dialog.uploader = { destroy() {} };
    dialog.setState = (update, callback) => { Object.assign(dialog.state, update); if (callback) callback(); };
    dialog.checkPassword();
    assert.equal(request.url, '/wwwapi/package/appFile/check');
    assert.equal(request.headers.Authorization, 'test-session');
    assert.equal(JSON.parse(request.data).projectId, '6032573333520416');
    onFail({ status: 401 });
    assert.equal(dialog.state.errTip, '登录状态已过期');
    assert.equal(dialog.state.url, url);
    dialog.checkPassword();
    onDone({ data: { errorCode: 0, apps: [{ appId: 'app' }], sourceId: 'checked-package' } });
    assert.equal(dialog.state.step, 3);
    assert.equal(dialog.state.sourceId, 'checked-package');
    assert.equal(dialog.state.errTip, '');
  } finally {
    Object.assign(global, previous);
  }
});
