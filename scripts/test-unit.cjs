const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const files = [];
function discover(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) discover(filename);
    else if (/\.test\.(?:js|cjs|mjs)$/.test(entry.name)) files.push(filename);
  }
}
for (const directory of ['test', 'tests']) discover(path.join(root, directory));
files.sort();
if (!files.length) throw new Error('No frontend unit tests discovered');
const result = spawnSync(process.execPath, ['--test', ...files], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, QXERP_WEB_DEPENDENCIES: path.join(root, 'node_modules') },
});
if (result.error) throw result.error;
process.exit(result.status === null ? 1 : result.status);
