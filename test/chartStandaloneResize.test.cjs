const test = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const vm = require('node:vm'); const esbuild = require('esbuild');
test('hidden-to-visible resize coalesces and cleans up observer/frame/listener', () => {
  const callbacks = []; const frames = new Map(); let observer; let disconnected = false; let removed = false; let id = 0;
  const host = { ResizeObserver: class { constructor(fn) { observer = fn; } observe() {} disconnect() { disconnected = true; } },
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; }, cancelAnimationFrame: key => frames.delete(key),
    addEventListener() {}, removeEventListener() { removed = true; } };
  const mod = { exports: {} };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync('src/pages/Statistics/StandaloneChart/resize.js', 'utf8'), { format: 'cjs' }).code, { module: mod, exports: mod.exports, window: host });
  let rect = { width: 0, height: 0 }; const element = { getBoundingClientRect: () => rect };
  const cleanup = mod.exports.observeChartSize(element, size => callbacks.push(size));
  const flush = () => { const jobs = [...frames.values()]; frames.clear(); jobs.forEach(fn => fn()); };
  flush(); assert.equal(callbacks.length, 0);
  rect = { width: 1200, height: 600 }; observer(); observer(); assert.equal(frames.size, 1); flush();
  assert.equal(callbacks[0].width, 1200);
  rect = { width: 320, height: 280 }; observer(); flush(); assert.equal(callbacks[1].height, 280);
  observer(); cleanup(); flush(); assert.equal(callbacks.length, 2); assert.ok(disconnected && removed);
});
