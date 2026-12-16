const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('babel-core');

function componentFixture(geometryLoader) {
 const runtimes = [];
 class Component { constructor(props) { this.props = props; } setState(patch) { this.state = { ...this.state, ...patch }; } }
 const react = { Component, createElement: () => ({}) };
 const modules = {
  react, 'ming-ui': { LoadDiv: () => null }, './common': { getChartColors: () => ['#2196f3'] },
  './worldMapData': { loadWorldMapGeometry: geometryLoader },
  './worldMapRuntime': { createWorldMapRuntime: options => { const runtime = { options, disposed: 0, dispose() { this.disposed++; } }; runtimes.push(runtime); return runtime; } },
  '@antv/l7': { Scene: class {} }, '@antv/l7-maps': { Mapbox: class {} }, '@antv/l7-district': { WorldLayer: class {} },
 };
 const code = babel.transform(fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics/Charts/WorldMap.js'), 'utf8'), { babelrc: false, presets: [['env', { targets: { node: 'current' } }], 'react', 'stage-2'], plugins: ['dynamic-import-node'] }).code;
 const exports = {};
 vm.runInNewContext(code, { exports, require: name => { if (!(name in modules)) throw new Error(name); return modules[name]; }, AbortController, setTimeout, clearTimeout, window: { fetch: () => {} }, _l: x => x });
 return { WorldMap: exports.default, runtimes };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('world component ignores fetch completion after unmount and aborts its request', async () => {
 let resolve, signal;
 const fixture = componentFixture((fetcher, abortSignal) => { signal = abortSignal; return new Promise(done => { resolve = done; }); });
 const component = new fixture.WorldMap({ reportData: { map: [] } });
 component.componentDidMount(); component.componentWillUnmount();
 assert.equal(signal.aborted, true);
 resolve({ fill: {}, line: {} }); await flush();
 assert.equal(fixture.runtimes.length, 0);
});

test('world component transitions ready/error and cleans up old runtime on reload', async () => {
 const fixture = componentFixture(async () => ({ fill: {}, line: {} }));
 const component = new fixture.WorldMap({ reportData: { map: [{ code: 'USA', value: 0 }], displaySetup: { showChartType: 2 } } });
 component.componentDidMount(); await flush();
 assert.equal(fixture.runtimes[0].options.bubble, true);
 fixture.runtimes[0].options.onReady(); assert.equal(component.state.loading, false);
 const previous = component.props; component.props = { reportData: { map: [] } }; component.componentDidUpdate(previous); await flush();
 assert.equal(fixture.runtimes[0].disposed, 1); assert.equal(fixture.runtimes.length, 2);
 fixture.runtimes[1].options.onError(new Error('failed')); assert.equal(component.state.error, true); assert.equal(fixture.runtimes[1].disposed, 1);
 component.componentWillUnmount();
});
