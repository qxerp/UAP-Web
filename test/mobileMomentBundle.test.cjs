const test = require('node:test');
const assert = require('node:assert/strict');
const webpack = require('webpack');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

test('single-page bundles include supported Moment locales without shipping the entire locale catalog', async () => {
  const { plugins } = require('../CI/webpack.single.config')('single');
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mobile-moment-'));
  const compiler = webpack({
    mode: 'production',
    entry: require.resolve('moment'),
    plugins: plugins.filter(plugin => plugin instanceof webpack.ContextReplacementPlugin),
    optimization: { minimize: false },
    output: { path: output, filename: 'moment.js', library: { type: 'commonjs2' } },
  });
  try {
    const stats = await new Promise((ok, fail) => compiler.run((err, result) => err ? fail(err) : ok(result)));
    assert.equal(stats.hasErrors(), false, stats.toString('errors-only'));
    const ctx = { module: { exports: {} } };
    vm.runInNewContext(fs.readFileSync(path.join(output, 'moment.js'), 'utf8'), ctx);
    const moment = ctx.module.exports;
    for (const lang of ['zh-cn', 'zh-tw', 'ja', 'ko', 'vi', 'ms', 'es-us', 'en']) {
      assert.equal(moment.locale(lang), lang);
    }
    assert.equal(moment.locale('af'), 'en');
  } finally {
    await new Promise((ok, fail) => compiler.close(err => err ? fail(err) : ok()));
    fs.rmSync(output, { recursive: true, force: true });
  }
});
