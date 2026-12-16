const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const React = require('react');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });
global._l = value => value;

test('process selector only fetches a real different application and retains inputs', async () => {
  let info;
  const appCalls = [];
  const settings = [];
  const load = Module._load;
  Module._load = function(request, parent, isMain) {
    if (request === 'react') return { ...React, useState: value => [value, () => {}], useEffect: effect => effect() };
    if (request === 'ming-ui') return { Dropdown: 'dropdown' };
    if (request === './ProcessInput' || request.endsWith('/SelectOtherPBCDialog')) return () => null;
    if (request.endsWith('/api/process')) return { getProcessApiInfo: () => Promise.resolve(info) };
    if (request.endsWith('/api/processVersion')) return { list: () => Promise.resolve([]) };
    if (request === 'src/api/homeApp') return { getApp: args => { appCalls.push(args); return Promise.resolve({ name: 'Other' }); } };
    return load.call(this, request, parent, isMain);
  };
  try {
    const SelectProcess = require('../src/pages/customPage/components/editWidget/button/SelectProcess.jsx').default;
    for (const relationId of [undefined, '', 'current', 'other']) {
      info = { relationId, name: 'Calculation', inputs: [{ controlId: 'aaa', controlName: 'aaa' }] };
      SelectProcess({ appId: 'current', btnSetting: { id: 'button', processId: 'flow', config: { inputs: [{ controlId: 'aaa', value: ['111'] }] } },
        setDataSource: () => {}, setBtnSetting: value => settings.push(value), hasPBCFeature: true });
      await new Promise(resolve => setImmediate(resolve));
    }
    assert.deepEqual(appCalls, [{ appId: 'other' }]);
    assert.equal(settings.length, 4);
    assert.deepEqual(settings[3].config.inputs[0].value, ['111']);
  } finally {
    Module._load = load;
  }
});
