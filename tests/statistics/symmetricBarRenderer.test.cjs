const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dependencies = process.env.QXERP_WEB_DEPENDENCIES;
if (!dependencies) throw new Error('QXERP_WEB_DEPENDENCIES must point to installed node_modules');
const jsdom = require(path.join(dependencies, 'jsdom'));
// Load before installing the DOM so optional browser workers remain disabled.
const { BidirectionalBar } = require(path.join(dependencies, '@antv/g2plot'));
(async () => {
  const source = fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics/Charts/symmetricBarData.js'), 'utf8');
  const { mergeSymmetricBarData, LEFT_VALUE_KEY, RIGHT_VALUE_KEY } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  const doc = jsdom.jsdom('<!doctype html><div id="chart"></div>');
  const win = doc.defaultView;
  Object.assign(global, { window: win, document: doc, HTMLElement: win.HTMLElement, getComputedStyle: win.getComputedStyle, requestAnimationFrame: callback => setTimeout(callback, 16), cancelAnimationFrame: clearTimeout });
  win.requestAnimationFrame = global.requestAnimationFrame;
  win.cancelAnimationFrame = clearTimeout;
  // SVG renderer uses canvas only for text measurement in this headless test.
  win.HTMLCanvasElement.prototype.getContext = () => ({ save() {}, restore() {}, measureText: text => ({ width: String(text).length * 7 }) });
  const data = mergeSymmetricBarData([{ originalId: 'A', name: 'A', controlId: 'amount', value: 30 }], [{ originalId: 'A', name: 'A', controlId: 'amount', value: 15 }, { originalId: 'B', name: 'B', controlId: 'amount', value: 6 }]);
  for (const layout of ['vertical', undefined]) {
    const plot = new BidirectionalBar(doc.getElementById('chart'), { width: 600, height: 400, autoFit: false, renderer: 'svg', animation: false, data, layout, xField: 'originalId', yField: [LEFT_VALUE_KEY, RIGHT_VALUE_KEY] });
    try {
      plot.render();
      assert.equal(doc.querySelectorAll('svg').length, 1);
      assert.equal(plot.chart.views.length, 2);
      const series = plot.chart.views.map(view => view.getData());
      assert.deepEqual(Object.fromEntries(series[0].map(row => [row.originalId, row[LEFT_VALUE_KEY]])), { A: 30, B: 0 });
      assert.deepEqual(Object.fromEntries(series[1].map(row => [row.originalId, row[RIGHT_VALUE_KEY]])), { A: 15, B: 6 });
      assert.ok(plot.chart.views.every(view => view.geometries[0].elements.length === 2));
      console.log(`Real G2Plot SVG rendering passed: ${layout || 'horizontal'}`);
    } finally { plot.destroy(); }
  }
  win.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
