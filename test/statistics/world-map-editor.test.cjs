const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('babel-core');
function loadCommon() {
 const compile = (file, dependency) => {
  const exports = {};
  const code = babel.transform(fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics', file), 'utf8'), { babelrc: false, presets: [['env', { targets: { node: 'current' } }], 'react', 'stage-2'] }).code;
  vm.runInNewContext(code, { exports, require: dependency, _l: x => x, window: {}, location: {} });
  return exports;
 };
 const dependencies = name => {
  if (name === 'lodash' || name === 'moment') return require(name);
  if (name === './Charts/common') return compile('Charts/common.js', dependencies);
  if (name === './Charts/worldMapData') return compile('Charts/worldMapData.js', dependencies);
  if (name.endsWith('.png')) return name;
  if (name.includes('/config/widget')) return { WIDGETS_TO_API_TYPE_ENUM: {} };
  return {};
 };
 return compile('common.js', dependencies);
}

test('native world data passes common statistics normalization without Cartesian series conversion', () => {
 const { fillValueMap } = loadCommon();
 const input = { reportType: 17, map: [{ code: 'USA', value: 40 }], unmatchedCount: 2, xaxes: { controlId: 'place' }, valueMap: { place: { USA: '美国' } }, contrastMap: [], status: 1 };
 const normalized = fillValueMap(input);
 assert.equal(normalized.map[0].code, 'USA'); assert.equal(normalized.map[0].value, 40); assert.equal(normalized.unmatchedCount, 2);
});

test('world map editor exposes geography labels and fill/bubble options', () => {
 const common = loadCommon();
 assert.equal(common.getAxisText(17).x, '地理区域(维度)');
 assert.ok(common.chartNav.some(chart => chart.type === 17));
 assert.equal(common.isWorldMapControl(40), true); assert.equal(common.isWorldMapControl(24), true); assert.equal(common.isWorldMapControl(2), false);
});

test('world legacy coordinate selection requires explicit user choice and preserves native country settings', () => {
 const exports = {};
 const code = babel.transform(fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics/components/ChartSetting/components/WorldMapSettings.js'), 'utf8'), { babelrc: false, presets: [['env', { targets: { node: 'current' } }], 'react', 'stage-2'] }).code;
 vm.runInNewContext(code, { exports, require: name => { assert.equal(name, 'react'); return require('react'); }, _l: x => x });
 let saved;
 const element = exports.default({ country: { retained: true }, onChangeCurrentReport: (patch, request) => { saved = { patch, request }; } });
 const select = element.props.children.find(child => child.type === 'select');
 assert.equal(select.props.value, '');
 select.props.onChange({ target: { value: 'WGS84' } });
 assert.equal(saved.patch.country.retained, true); assert.equal(saved.patch.country.world, true); assert.equal(saved.patch.country.geoDataLevel, 1); assert.equal(saved.patch.country.legacyCoordinateSystem, 'WGS84'); assert.equal(saved.request, true);
});
