const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = path.join(__dirname, '../../src/pages/Statistics/Charts/worldMapData.js');
const load = () => import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(source, 'utf8')).toString('base64'));

test('world map preserves country identity, zero and negative values without mutating input', async () => {
 const { worldMapValues } = await load();
 const input = [{ code: 'USA', value: 0 }, { code: 'CHN', value: -5 }];
 const values = worldMapValues(input);
 assert.deepEqual(values, input);
 assert.notEqual(values[0], input[0]);
 assert.throws(() => worldMapValues([{ code: 'China', value: 5 }]));
 assert.throws(() => worldMapValues([{ code: 'USA', value: Infinity }]));
 assert.throws(() => worldMapValues([{ code: 'USA', value: 1 }, { code: 'USA', value: 2 }]));
 assert.deepEqual(worldMapValues([]), []);
});

test('world popups escape country names and values', async () => {
 const { worldMapPopup } = await load();
 assert.equal(worldMapPopup({ NAME_CHN: '<img src=x>', value: 0 }), '<span>&lt;img src=x&gt;: 0</span>');
 assert.equal(worldMapPopup({ SOC: 'USA' }), '<span>USA</span>');
});

test('world geometry loader validates both local resources and propagates failures', async () => {
 const { loadWorldMapGeometry } = await load();
 const fill = { type: 'FeatureCollection', features: [{ properties: { SOC: 'USA' }, geometry: { type: 'MultiPolygon' } }] };
 const line = { type: 'FeatureCollection', features: [{ properties: { type: '1' }, geometry: { type: 'MultiLineString' } }] };
 const calls = [];
 const fetcher = async url => { calls.push(url); return { ok: true, json: async () => url.includes('countries') ? fill : line }; };
 const geometry = await loadWorldMapGeometry(fetcher);
 assert.equal(geometry.fill, fill); assert.equal(geometry.line, line);
 assert.deepEqual(calls, ['/report_api/map/world/countries.geojson', '/report_api/map/world/lines.geojson']);
 await assert.rejects(loadWorldMapGeometry(async () => ({ ok: false, status: 503 })));
 await assert.rejects(loadWorldMapGeometry(async () => ({ ok: true, json: async () => ({ type: 'FeatureCollection', features: [] }) })));
});

const loadRuntime = async () => {
 const dependency = 'data:text/javascript;base64,' + Buffer.from(fs.readFileSync(source, 'utf8')).toString('base64');
 const code = fs.readFileSync(path.join(path.dirname(source), 'worldMapRuntime.js'), 'utf8').replace("'./worldMapData'", JSON.stringify(dependency));
 return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
};

test('world runtime uses SOC join, local geometry, deduplicated bubbles and owns cleanup', async () => {
 const { createWorldMapRuntime } = await loadRuntime();
 const scenes = []; const layers = [];
 class Scene { constructor(options) { this.options = options; this.events = {}; this.destroyed = 0; scenes.push(this); } on(event, cb) { this.events[event] = cb; } destroy() { this.destroyed++; } }
 class Mapbox { constructor(options) { this.options = options; } }
 class WorldLayer {
  constructor(scene, options) { this.options = options; this.events = {}; this.destroyed = 0; layers.push(this); this.ready = this.loadData().then(data => { this.geometry = data; this.events.loaded(); this.loaded = true; }); }
  on(event, cb) { this.events[event] = cb; }
  addBubbleLayer(labels) { this.labels = labels; }
  destroy() { this.destroyed++; }
 }
 const options = { container: {}, Scene, Mapbox, WorldLayer, geometry: { fill: { pinned: true }, line: { pinned: true } }, values: [{ code: 'USA', value: 40 }] };
 let ready = 0;
 const runtime = createWorldMapRuntime({ ...options, bubble: true, onReady: () => ready++ });
 scenes[0].events.loaded(); await layers[0].ready;
 assert.deepEqual(layers[0].options.joinBy, ['SOC', 'code']);
 assert.equal(layers[0].geometry[0], options.geometry.fill);
 layers[0].addBubbleLayer([{ SOC: 'USA' }, { SOC: 'USA' }, { SOC: 'CHN' }]);
 assert.deepEqual(layers[0].labels, [{ SOC: 'USA' }]); assert.equal(ready, 1);
 runtime.dispose(); runtime.dispose(); assert.equal(scenes[0].destroyed, 1); assert.equal(layers[0].destroyed, 1);
 const early = createWorldMapRuntime(options); early.dispose(); scenes[1].events.loaded(); assert.equal(layers.length, 1); assert.equal(scenes[1].destroyed, 1);
 const pending = createWorldMapRuntime(options); scenes[2].events.loaded(); pending.dispose(); assert.equal(scenes[2].destroyed, 0); await layers[1].ready; assert.equal(scenes[2].destroyed, 1);
 assert.notEqual(scenes[0].options.map, scenes[2].options.map);
});

test('world fill colors distinguish metric magnitudes and leave missing countries neutral', async () => {
 const { worldMapColorScale } = await load();
 const color = worldMapColorScale([{ code: 'USA', value: -5 }, { code: 'CHN', value: 10 }], '#2196f3');
 assert.notEqual(color(-5), color(10));
 assert.equal(color(undefined), '#e5eaf0');
 assert.equal(color(10), 'rgb(33,150,243)');
});

test('world runtime catches asynchronous layer initialization failure and destroys the scene', async () => {
 const { createWorldMapRuntime } = await loadRuntime();
 let scene, layer, errors = 0;
 class Scene { constructor() { scene = this; this.events = {}; this.destroyed = 0; } on(event, callback) { this.events[event] = callback; } destroy() { this.destroyed++; } }
 class WorldLayer { constructor() { layer = this; this.destroyed = 0; this.ready = this.loadData().then(() => { throw new Error('WebGL layer failed'); }); } on() {} destroy() { this.destroyed++; } }
 const runtime = createWorldMapRuntime({ container: {}, Scene, Mapbox: class {}, WorldLayer, geometry: { fill: {}, line: {} }, values: [], onError: () => errors++ });
 scene.events.loaded();
 await assert.doesNotReject(layer.ready);
 assert.equal(errors, 1); assert.equal(scene.destroyed, 1); assert.equal(layer.destroyed, 1);
 runtime.dispose(); assert.equal(scene.destroyed, 1);
});
