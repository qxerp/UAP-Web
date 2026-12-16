const Module = require('node:module');
const path = require('node:path');
const esbuild = require('esbuild');

function loadReactModule(relativePath) {
  // The browser installs _l before mounting components; provide that contract in Node tests.
  if (typeof global._l !== 'function') global._l = (key, ...args) => key.replace(/%([0-9]+)/g, (_, index) => args[index]);
  const projectRoot = path.resolve(__dirname, '..', '..');
  const entryPoint = path.resolve(projectRoot, relativePath);
  const result = esbuild.buildSync({
    absWorkingDir: projectRoot,
    entryPoints: [entryPoint],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    external: ['react', 'react-dom', 'react-dom/*'],
    loader: {
      '.less': 'text',
      '.png': 'dataurl',
      '.jpg': 'dataurl',
      '.jpeg': 'dataurl',
      '.svg': 'dataurl',
    },
  });
  const loaded = new Module(entryPoint, module);
  loaded.filename = entryPoint;
  loaded.paths = Module._nodeModulePaths(path.dirname(entryPoint));
  loaded._compile(result.outputFiles[0].text, entryPoint);
  return loaded.exports;
}

module.exports = { loadReactModule };
