const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('./load-module.cjs');

test('Raven builder defaults to enabled when deployment metadata omits the feature flag', () => {
  const { isRavenBuilderGoEnabled } = loadModule('src/components/Mingo/ravenBuilderGate.js');

  assert.equal(isRavenBuilderGoEnabled({}, {}), true);
});
