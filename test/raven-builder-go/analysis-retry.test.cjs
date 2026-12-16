const assert = require('node:assert/strict');
const test = require('node:test');
const { loadReactModule } = require('./render-module.cjs');
const { sessionFixture } = require('./fixtures.cjs');
const { createWorkbenchController } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');

test('failed analysis refreshes the command revision so an explicit retry does not replay the failed receipt', async () => {
  let state = sessionFixture({ revision: 1, state: 'IDLE', plans: [], currentPlanVersion: 0, activeJobId: '' });
  const inputs = [];
  const failure = Object.assign(new Error('invalid requirement'), { code: 'INVALID_REQUIREMENT' });
  const api = {
    getSession: async () => ({ ...state, revision: 3, state: 'IDLE' }),
    submitMessage: async input => {
      inputs.push(input);
      if (input.revision === 1) throw failure;
      return { ...state, revision: 5, state: 'CLARIFYING' };
    },
  };
  const controller = createWorkbenchController({ api, getState: () => state, setState: next => { state = next; } });
  const input = { text: '游艇管理', files: [{ fileId: 'word-1', status: 'uploaded' }] };
  await assert.rejects(controller.submitRequirement(input), error => error === failure);
  assert.equal(state.revision, 3);
  assert.equal(inputs.length, 1, 'must not automatically spend another model request');
  await controller.submitRequirement(input);
  assert.deepEqual(inputs[1], { sessionId: 'session-1', revision: 3, text: '游艇管理', fileIds: ['word-1'] });
  assert.equal(input.files[0].fileId, 'word-1');
  assert.equal(state.state, 'CLARIFYING');
});

test('analysis error does not refresh another session after switching conversations', async () => {
  let state = sessionFixture({ revision: 1, state: 'IDLE', plans: [], currentPlanVersion: 0, activeJobId: '' });
  let reads = 0;
  const controller = createWorkbenchController({
    api: {
      getSession: async () => { reads++; return state; },
      submitMessage: async () => { state = { ...state, sessionId: 'other-session' }; throw new Error('failed'); },
    },
    getState: () => state,
    setState: next => { state = next; },
  });
  await assert.rejects(controller.submitRequirement({ text: '游艇' }));
  assert.equal(reads, 0);
  assert.equal(state.sessionId, 'other-session');
});
