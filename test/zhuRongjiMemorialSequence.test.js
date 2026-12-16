const assert = require('assert');
const path = require('path');
const Module = require('module');
const jsdom = require('jsdom');

const document = jsdom.jsdom(`<!doctype html><html><body>
  <input id="input"><textarea id="textarea"></textarea><select id="select"><option>one</option></select>
  <div id="editable" contenteditable="true"><span class="child">editable child</span></div>
  <div id="plaintext" contenteditable="plaintext-only"><span class="child">plaintext child</span></div>
  <div id="disabled" contenteditable="false"><span class="child">disabled child</span></div>
</body></html>`);

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const {
  SEQUENCE_TIMEOUT,
  advanceSequence,
  createSequenceState,
  isEditableTarget,
} = require('../src/components/ZhuRongjiMemorial/sequenceDetector');

const plainTarget = { closest: () => null };
const editableTarget = { closest: selector => (selector.includes('input') ? {} : null) };
const event = (key, overrides = {}) => ({ key, target: plainTarget, ...overrides });

function press(keys, times) {
  let state = createSequenceState();
  let result;
  keys.forEach((key, index) => {
    result = advanceSequence(state, event(key), times[index]);
    state = result.state;
  });
  return result;
}

assert.strictEqual(SEQUENCE_TIMEOUT, 2000);
assert.strictEqual(press(['z', 'r', 'j'], [100, 500, 1200]).triggered, true);
assert.strictEqual(press(['Z', 'r', 'J'], [100, 500, 1200]).triggered, true);
assert.strictEqual(press(['z', 'j', 'r'], [100, 500, 900]).triggered, false);
assert.strictEqual(press(['z', 'r', 'j'], [100, 500, 2101]).triggered, false);

let result = advanceSequence(createSequenceState(), event('z'), 100);
result = advanceSequence(result.state, event('z'), 300);
result = advanceSequence(result.state, event('r'), 500);
result = advanceSequence(result.state, event('j'), 700);
assert.strictEqual(result.triggered, true, 'a mismatched z should restart the sequence');

const modifierState = advanceSequence(createSequenceState(), event('z', { ctrlKey: true }), 100);
assert.deepStrictEqual(modifierState, { state: createSequenceState(), triggered: false });
['altKey', 'metaKey'].forEach(modifier => {
  const modified = advanceSequence(createSequenceState(), event('z', { [modifier]: true }), 100);
  assert.deepStrictEqual(modified, { state: createSequenceState(), triggered: false });
});
assert.strictEqual(isEditableTarget(editableTarget), true);
assert.strictEqual(
  advanceSequence(createSequenceState(), event('z', { target: editableTarget }), 100).triggered,
  false,
);
assert.strictEqual(isEditableTarget(plainTarget), false);

['input', 'textarea', 'select', 'editable', 'plaintext'].forEach(id => {
  const target = document.querySelector(`#${id} .child`) || document.getElementById(id);
  assert.strictEqual(isEditableTarget(target), true, `${id} and its descendants should be treated as editable`);
  assert.strictEqual(
    advanceSequence(createSequenceState(), event('z', { target }), 100).triggered,
    false,
    `${id} should not start the memorial sequence`,
  );
});
assert.strictEqual(isEditableTarget(document.querySelector('#disabled .child')), false);

console.log('Zhu Rongji memorial sequence detector passed');
