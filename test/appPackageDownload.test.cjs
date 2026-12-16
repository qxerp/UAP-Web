const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const esbuild = require('esbuild');

async function loadDownloader(fetch) {
  const { outputFiles } = await esbuild.build({
    absWorkingDir: path.resolve(__dirname, '..'),
    entryPoints: ['src/util/appPackageDownload.js'],
    bundle: true,
    format: 'cjs',
    write: false,
    external: ['file-saver', 'src/util/pssId'],
  });
  const files = [];
  const alerts = [];
  const opened = [];
  const module = { exports: {} };
  vm.runInNewContext(outputFiles[0].text, {
    module,
    URL,
    fetch,
    window: {
      location: new URL('http://localhost:30002/app/test/settings/export'),
      open: url => opened.push(url),
    },
    _l: text => text,
    alert: text => alerts.push(text),
    require: name => {
      if (name === 'file-saver') return { saveAs: (data, filename) => files.push({ data, filename }) };
      if (name === 'src/util/pssId') return { getPssId: () => 'test-session' };
      throw new Error(`Unexpected dependency ${name}`);
    },
  });
  return { ...module.exports, files, alerts, opened };
}

test('export links and backup actions use authenticated attachment requests', async () => {
  const requests = [];
  const bytes = new Blob(['package']);
  const { handleAppPackageDownload, downloadAppPackage, files } = await loadDownloader((url, options) => {
    requests.push({ url, authorization: options.headers.Authorization, redirect: options.redirect });
    return new Response(bytes, { headers: { 'Content-Disposition': "attachment; filename*=UTF-8''%E4%BA%BA%E4%BA%8B.sapk" } });
  });
  const exportURL = 'http://localhost:30002/wwwapi/package/appFile/export/download?sourceId=export';
  let prevented = false;
  await handleAppPackageDownload({ target: { closest: () => ({ href: exportURL }) }, preventDefault: () => { prevented = true; } });
  const backupPath = '/wwwapi/package/backup/download?sourceId=backup&accountId=1';
  await downloadAppPackage(backupPath);

  assert.equal(prevented, true);
  assert.deepEqual(requests, [exportURL, `http://localhost:30002${backupPath}`].map(url => ({ url, authorization: 'test-session', redirect: 'error' })));
  assert.deepEqual(files.map(file => file.filename), ['人事.sapk', '人事.sapk']);
  assert.equal(await files[0].data.text(), 'package');
});

test('package download handles expired sessions and never sends the session to external links', async () => {
  let requests = 0;
  const { downloadAppPackage, files, alerts, opened } = await loadDownloader(() => {
    requests += 1;
    return new Response('{}', { status: 401 });
  });
  await downloadAppPackage('/wwwapi/package/backup/download?sourceId=one');
  const externalURL = 'https://files.example.com/package.sapk';
  await downloadAppPackage(externalURL);

  assert.equal(requests, 1);
  assert.deepEqual(alerts, ['登录状态已过期']);
  assert.deepEqual(files, []);
  assert.deepEqual(opened, [externalURL]);
});
