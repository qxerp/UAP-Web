const assert = require('assert');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const { Base64 } = require('js-base64');
const decodeWorkflowNodeCode = require('../src/pages/workflow/WorkflowSettings/Detail/Code/decodeWorkflowNodeCode').default;

const source = 'output = {output: "hello world"};';
const wire = Base64.encode(source);

assert.strictEqual(decodeWorkflowNodeCode(wire), source, 'Base64 wire must decode to plain source');
assert.strictEqual(decodeWorkflowNodeCode(source), source, 'already-plain legacy payload must stay unchanged');
assert.strictEqual(decodeWorkflowNodeCode(''), '');
assert.strictEqual(decodeWorkflowNodeCode(null), '');
assert.strictEqual(decodeWorkflowNodeCode(undefined), '');

// Valid Base64 that does not round-trip as UTF-8 source should be left alone when encode(decode) !== input.
// "YWJj" decodes to "abc" and Base64.encode("abc") === "YWJj", so it IS accepted as Base64.
assert.strictEqual(decodeWorkflowNodeCode('YWJj'), 'abc');

// Non-base64-looking plain identifiers that happen to be valid base64 of other text stay only when round-trip matches.
const almostPlain = 'output = 1;';
assert.strictEqual(decodeWorkflowNodeCode(almostPlain), almostPlain);

assert.strictEqual(Base64.encode(decodeWorkflowNodeCode(wire)), wire, 'round-trip wire encode after decode');
console.log('workflow Code Base64 decode contract passed');
