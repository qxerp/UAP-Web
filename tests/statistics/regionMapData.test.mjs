import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const component = await readFile(new URL('../../src/pages/Statistics/Charts/CountryLayer.js', import.meta.url), 'utf8');
const extract = (name, next) => {
  const start = component.indexOf(`  ${name} = `);
  const end = component.indexOf(`  ${next}`, start);
  const source = component.slice(start, end);
  return runInNewContext(`(function(){ return ${source.slice(source.indexOf('=') + 1).trim()}; })`, { setTimeout: callback => callback() });
};
const clickFactory = extract('handleClick', 'handleRequestOriginalData');
const detailFactory = extract('handleRequestOriginalData', 'handleDrillDownTriggerData');

test('region element clicks preserve native and MCP field identities and area codes', () => {
  for (const xaxes of [{ controlId: 'region' }, { cid: 'legacy', controlId: 'region' }]) {
    for (const thumbnail of [false, true]) {
      let requested;
      const instance = {
        state: { path: [] },
        props: {
          isThumbnail: thumbnail,
          reportData: { xaxes, country: { particleSizeType: 1 } },
          requestOriginalData: data => { requested = { route: 'detail', ...data }; },
          onOpenChartDialog: data => { requested = { route: 'dialog', ...data }; },
        },
        setState(update) { this.state = { ...this.state, ...update }; },
      };
      clickFactory.call(instance)({ feature: { properties: { code: '330000', value: 60 } }, x: 5, y: 7 });
      const key = xaxes.cid || xaxes.controlId;
      assert.equal(instance.state.match[key], '330000');
      assert.equal(Object.hasOwn(instance.state.match, 'undefined'), false);
      assert.equal(instance.state.dropdownVisible, true);
      assert.equal(instance.state.offset.x, 5);
      detailFactory.call(instance)();
      assert.equal(requested.route, thumbnail ? 'dialog' : 'detail');
      assert.equal(requested.match[key], '330000');
      assert.equal(instance.state.dropdownVisible, false);
    }
  }
});

test('region drilldown uses the native depth suffix and rejects absent identity', () => {
  for (const [level, path, suffix] of [[1, ['全国', '浙江省'], 2], [2, ['浙江省', '杭州市'], 3]]) {
    const instance = { state: { path }, props: { reportData: { xaxes: { controlId: 'region' }, country: { particleSizeType: level } } }, setState(update) { this.state = { ...this.state, ...update }; } };
    clickFactory.call(instance)({ feature: { properties: { code: '330100', value: 30 } }, x: 0, y: 0 });
    assert.equal(instance.state.match[`region-${suffix}`], '330100');
  }
  const invalid = { state: { path: [] }, props: { reportData: { xaxes: {}, country: { particleSizeType: 1 } } }, setState() { assert.fail('missing identity updated selection'); } };
  clickFactory.call(invalid)({ feature: { properties: { code: '330000', value: 60 } }, x: 0, y: 0 });
});
