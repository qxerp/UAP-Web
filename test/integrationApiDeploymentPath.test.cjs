const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const esbuild = require('esbuild');

function compile(entry) {
  return esbuild.buildSync({
    entryPoints: [entry],
    alias: { src: './src' },
    bundle: true,
    write: false,
    format: 'cjs',
  }).outputFiles[0].text;
}

const packageVersion = compile('src/pages/workflow/api/packageVersion.js');
const baseV2 = compile('src/pages/workflow/apiV2/base.js');
const datasource = compile('src/pages/integration/api/datasource.js');
const syncTask = compile('src/pages/integration/api/syncTask.js');
const report = compile('src/pages/Statistics/api/report.js');
const deploymentConfig = compile('src/util/deploymentConfig.js');

function load(code, subPath, override, global = defaultGlobal(), namedExports = false) {
  const module = { exports: {} };
  const $ = {
    extend: Object.assign,
    api: (_controller, _action, _body, options) => options.ajaxOptions,
  };
  vm.runInNewContext(code, {
    module,
    window: { subPath },
    location: { href: 'http://site.example/integration/connectList' },
    __api_server__: { integration: override },
    md: { global },
    $,
  });
  return namedExports ? module.exports : module.exports.default;
}

test('connection list posts to the active deployment prefix', () => {
  for (const prefix of ['', '/nocode', '/x-nocode']) {
    const request = load(packageVersion, prefix).getList({}, { isIntegration: true });
    assert.equal(request.type, 'POST');
    assert.equal(request.url, `${prefix}/wwwapi/integration/v1/package/getList`);
  }
});

test('integration base preserves external overrides and prefixes local overrides once', () => {
  for (const [override, expected] of [
    ['/x-nocode/wwwapi/integration', '/x-nocode/wwwapi/integration'],
    ['/integration_api', '/x-nocode/integration_api'],
    ['https://api.example/integration', 'https://api.example/integration'],
    ['//api.example/integration', '//api.example/integration'],
  ]) {
    assert.equal(load(baseV2, '/x-nocode', override).server({ isIntegration: true }), expected);
  }
  assert.equal(load(baseV2, '/x-nocode').server(), '/wwwapi/workflow');
});

function defaultGlobal() {
  return {
    Config: {
      IntegrationAPIUrl: '/wwwapi/integration',
      WorkFlowUrl: '/wwwapi/workflow',
      DataPipelineUrl: '/wwwapi/dataPipeline',
      WsReportUrl: '/wwwapi/report',
      WorksheetDownUrl: '/api',
      AppFileServer: '/wwwapi/package',
      filePreviewApi: '/preview/onlinePreview',
      WebUrl: '/',
    },
    FileStoreConfig: {
      attachmentUploadHost: '/wwwapi/file/upload/',
      pictureHost: 'https://cdn.example/images/',
      uploadHost: '//upload.example/',
      documentHost: '/nocode',
    },
  };
}

test('global endpoints and module requests follow the active deployment prefix', () => {
  for (const prefix of ['', '/nocode', '/x-nocode']) {
    const global = defaultGlobal();
    load(deploymentConfig, prefix, undefined, global, true).applyDeploymentPaths(global);
    const sourceRequest = load(datasource, prefix, undefined, global).getTypes({});
    const taskRequest = load(syncTask, prefix, undefined, global).list({});
    const reportRequest = load(report, prefix, undefined, global).getReportData({});
    assert.equal(sourceRequest.type, 'POST');
    assert.equal(sourceRequest.url, `${prefix}/wwwapi/dataPipeline/datasource/getTypes`);
    assert.equal(taskRequest.url, `${prefix}/wwwapi/dataPipeline/syncTask/list`);
    assert.equal(reportRequest.url, `${prefix}/wwwapi/report/report/get`);
    assert.equal(load(baseV2, prefix, undefined, global).server(), `${prefix}/wwwapi/workflow`);
    assert.equal(global.Config.AppFileServer, `${prefix}/wwwapi/package`);
    assert.equal(global.Config.WorksheetDownUrl, `${prefix}/api`);
    assert.equal(global.Config.filePreviewApi, `${prefix}/preview/onlinePreview`);
    assert.equal(global.Config.WebUrl, '/');
    assert.equal(global.FileStoreConfig.attachmentUploadHost, `${prefix}/wwwapi/file/upload/`);
    assert.equal(global.FileStoreConfig.pictureHost, 'https://cdn.example/images/');
    assert.equal(global.FileStoreConfig.uploadHost, '//upload.example/');
    assert.equal(global.FileStoreConfig.documentHost, prefix || '/nocode');
  }
});
