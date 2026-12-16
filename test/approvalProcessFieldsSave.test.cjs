const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });
global._l = value => value;
global.alert = () => {};
test('approval process saves field permissions and new-field visibility', async () => {
  let saved;
  const original = Module._load;
  Module._load = function(request, parent, isMain) {
    if (request === '../../../api/flowNode') return { saveNode: args => { saved = args; return Promise.resolve({}); } };
    if (request === 'ming-ui' || request === 'antd' || request === '../components') return {};
    if (request === '../../enum') return { OPERATION_TYPE: { BEFORE: '101' } };
    if (request === '../../utils') return { clearFlowNodeMapParameter: value => value };
    return original.call(this, request, parent, isMain);
  };
  try {
    const Panel = require('../src/pages/workflow/WorkflowSettings/Detail/ApprovalProcess/index.jsx').default;
    const panel = new Panel({ processId: 'parent', selectNodeId: 'launch', selectNodeType: 26, updateNodeData: () => {}, closeDetail: () => {} });
    panel.setState = value => { panel.state = { ...panel.state, ...value }; };
    panel.state.data = { name: 'Approval', appId: 'child', selectNodeId: 'source', accounts: [{ roleId: '1' }],
      processConfig: { initiatorMaps: {}, userTaskNullMaps: {} }, fields: [], flowNodeMap: {},
      formProperties: [{ id: 'title', property: 3 }], addNotAllowView: true };
    panel.onSave();
    assert.deepEqual(saved.formProperties, [{ id: 'title', property: 3 }]);
    assert.equal(saved.addNotAllowView, true);
    await Promise.resolve();
  } finally { Module._load = original; }
});
