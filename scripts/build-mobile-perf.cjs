// Build an isolated mobile candidate for iCode emulator QA. Never publishes assets.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.NODE_ENV = 'production';
process.env.NO_THREAD_LOADER = '1';
const webpack = require('webpack');
const { getEntryFromHtml, getEntryName } = require('../CI/utils');
const config = require('../CI/webpack.single.config')('single');
const entry = getEntryFromHtml('mobile.html', 'single');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icode-h5-candidate-'));
config.entry[getEntryName(entry.src, 'mobile.html')] = entry.src;
config.output = { ...config.output, path: path.join(dir, 'pack') };
config.plugins = config.plugins.filter(p => p.constructor.name !== 'AssetsWebpackPlugin');
console.log(dir);
const compiler = webpack(config);
compiler.run((error, stats) => compiler.close(closeError => {
  if (error || closeError || stats.hasErrors()) {
    console.error(error || closeError || stats.toString('errors-only'));
    process.exitCode = 1;
    return;
  }
  const info = stats.toJson({ all: false, entrypoints: true, chunkGroups: true });
  fs.writeFileSync(path.join(dir, 'entrypoints.json'), JSON.stringify(info.entrypoints));
  const assets = info.namedChunkGroups['mobile-app'].assets;
  console.log('Mobile app route:', assets.length, 'assets,', assets.reduce((n, a) => n + a.size, 0), 'bytes');
  fs.writeFileSync(path.join(dir, 'route-assets.json'), JSON.stringify(assets));
}));
