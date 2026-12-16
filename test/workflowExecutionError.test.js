const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});

global._l = text => text;

const {
  normalizeWorkflowExecutionError,
  formatWorkflowExecutionErrorForCopy,
} = require('../src/pages/workflow/WorkflowSettings/Header/workflowExecutionError');

const normalized = normalizeWorkflowExecutionError({
  errorCode: 'WORKFLOW_ERROR',
  errorMessage: 'workflow formula: DATEIF date argument is invalid',
  data: {
    nodeId: 'formula-node',
    nodeName: '计算保养间隔',
    nodeType: 'formula',
    category: 'FORMULA',
    reason: 'DATEIF 的日期参数无效',
    suggestion: '请检查 DATEIF 的两个日期参数。',
    detail: 'workflow formula: DATEIF date argument is invalid',
  },
});

assert.strictEqual(normalized.code, 'WORKFLOW_ERROR');
assert.strictEqual(normalized.nodeId, 'formula-node');
assert.strictEqual(normalized.nodeName, '计算保养间隔');
assert.strictEqual(normalized.reason, 'DATEIF 的日期参数无效');
assert.ok(formatWorkflowExecutionErrorForCopy(normalized).includes('失败节点：计算保养间隔'));
assert.ok(formatWorkflowExecutionErrorForCopy(normalized).includes('错误码：WORKFLOW_ERROR'));

const fallback = normalizeWorkflowExecutionError({
  errorCode: 500,
  errorMessage: '服务端发生错误',
});
assert.strictEqual(fallback.reason, '流程执行失败，请检查流程配置后重试');
assert.strictEqual(fallback.nodeId, '');

console.log('workflow execution error regression passed');
