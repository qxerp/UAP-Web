const Module = require('node:module');
const path = require('node:path');
const esbuild = require('esbuild');

function loadModule(relativePath) {
  const projectRoot = path.resolve(__dirname, '..', '..');
  const entryPoint = path.resolve(projectRoot, relativePath);
  const result = esbuild.buildSync({
    absWorkingDir: projectRoot,
    entryPoints: [entryPoint],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
  });
  const loaded = new Module(entryPoint, module);
  loaded.filename = entryPoint;
  loaded.paths = Module._nodeModulePaths(path.dirname(entryPoint));
  loaded._compile(result.outputFiles[0].text, entryPoint);
  return loaded.exports;
}

module.exports = { loadModule };
