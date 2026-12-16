const test = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const path = require('node:path'); const Module = require('node:module');
const babel = require('babel-core'); const esbuild = require('esbuild');
global._l = v => v; global.md = { global: { Config: { WebUrl: '/' } } };
function fixture(country) {
  let scenes = 0; let layers = 0; const loaded = []; let release;
  const gate = new Promise(resolve => { release = resolve; });
  const delayed = value => ({ __esModule: true, then: (resolve, reject) => gate.then(() => resolve(value), reject) });
  const sceneClass = class { constructor() { scenes += 1; } on(event, fn) { loaded.push(fn); } destroy() {} };
  const layer = name => class { constructor(scene, config) { layers += 1; this.name = name; this.options = config; } destroy() {} };
  const mocks = {
    './common': { formatrChartValue: () => '1', formatYaxisList: () => [], getChartColors: () => ['#2196f3'] },
    'statistics/common': { formatSummaryName: () => '' }, '../common': { fillValueMap: v => v },
    'antd': {}, 'ming-ui': {}, 'styled-components': { __esModule: true, default: { div: () => () => null } },
    'react-redux': { connect: () => value => value }, 'statistics/redux/actions': {}, 'redux': { bindActionCreators() {} },
    '../api/report': {}, '@ant-design/colors': { generate: () => ['#2196f3', '#1976d2'] },
    '@antv/l7': delayed({ Scene: sceneClass }), '@antv/l7-maps': delayed({ Mapbox: class {} }),
    '@antv/l7-district': delayed({ CountryLayer: layer('country'), ProvinceLayer: layer('province'), CityLayer: layer('city'), DrillDownLayer: layer('drill'), setDataConfig() {} }),
  };
  const filename = path.resolve('src/pages/Statistics/Charts/CountryLayer.js');
  const mod = new Module(filename, module); mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = mod.require.bind(mod); mod.require = name => Object.hasOwn(mocks, name) ? mocks[name] : original(name);
  const transformed = babel.transform(fs.readFileSync(filename, 'utf8'), { babelrc: false,
    plugins: ['transform-decorators-legacy'], presets: ['stage-2', 'react'] }).code;
  mod._compile(esbuild.transformSync(transformed, { loader: 'jsx', format: 'cjs', supported: { 'dynamic-import': false } }).code, filename);
  const View = mod.exports.default;
  const component = new View({ isThumbnail: true, isViewOriginalData: false, customPageConfig: {}, reportData: { country, map: [], yaxisList: [{ controlId: 'count' }], summary: { sum: 1 }, sorts: [], style: {}, displaySetup: { showChartType: 1 } } });
  component.chartEl = {}; component.setState = () => {};
  return { component, release, loaded, get scenes() { return scenes; }, get layers() { return layers; } };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
test('real regional renderer selects national/province/municipality configuration', async () => {
  for (const [country, name] of [[{ particleSizeType: 1, municipality: false, filterCode: '' }, 'country'], [{ particleSizeType: 2, municipality: false, filterCode: '330000' }, 'province'], [{ particleSizeType: 3, municipality: true, filterCode: '110000' }, 'province']]) {
    const f = fixture(country); f.component.componentDidMount(); f.release(); await flush();
    assert.equal(f.scenes, 1); f.loaded[0](); assert.equal(f.component.CountryLayerChart.name, name);
    f.component.componentWillUnmount();
  }
});
test('deferred L7 import and loaded event create no resources after unmount/resize', async () => {
  const f = fixture({ particleSizeType: 1 }); f.component.componentDidMount(); f.component.componentWillUnmount(); f.component.chartEl = null; f.release(); await flush();
  assert.equal(f.scenes, 0, 'unmounted cold map created a scene'); assert.equal(f.layers, 0);
  const g = fixture({ particleSizeType: 1 }); g.component.componentDidMount(); g.release(); await flush();
  g.component.componentWillUnmount(); g.loaded.forEach(fn => fn()); assert.equal(g.layers, 0, 'destroyed scene created a late layer');
});
