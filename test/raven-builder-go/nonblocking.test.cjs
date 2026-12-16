const assert = require('node:assert/strict');
const test = require('node:test');
const { loadReactModule } = require('./render-module.cjs');
const { createWorkbenchController } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');
const { createBuilderState } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/model.js');

test('context answer safely refreshes stale revision once and preserves skip', async () => {
  let state = createBuilderState({ sessionId: 's', revision: 1, state: 'CLARIFYING', capabilities: { nonBlockingClarification: true }, currentQuestionIndex: 0, currentQuestion: { questionId: 'q' }, clarificationAnswers: [] });
  const calls = [];
  const api = {
    getSession: async () => ({ ...state, revision: 2 }),
    answerClarification: async payload => {
      calls.push(payload);
      if (calls.length === 1) throw Object.assign(new Error('AI Builder session revision is stale'), { code: 'STALE_REVISION' });
      return { ...state, revision: 3, clarificationAnswers: [{ questionId: 'q', answer: '', skipped: true }] };
    },
  };
  const controller = createWorkbenchController({ api, getState: () => state, setState: next => { state = next; } });
  await controller.answerClarification({ answer: '', skipped: true });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].revision, 2);
  assert.equal(calls[1].skipped, true);
});

test('completion is available without a current question', async () => {
  let state = createBuilderState({ sessionId: 's', revision: 2, state: 'CLARIFYING', capabilities: { nonBlockingClarification: true }, currentQuestion: null });
  let calls = 0;
  const controller = createWorkbenchController({
    getState: () => state, setState: next => { state = next; },
    api: { getSession: async () => state, completeClarification: async () => { calls++; return { ...state, revision: 3, state: 'PLAN_READY' }; } },
  });
  await controller.completeClarification();
  assert.equal(calls, 1);
  assert.equal(state.state, 'PLAN_READY');
});

test('requirement confirmation refuses a snapshot changed in another tab', async () => {
  let state = createBuilderState({ sessionId: 's', revision: 2, state: 'CLARIFYING', currentRequirementSnapshotId: 'r1' });
  let calls = 0;
  const controller = createWorkbenchController({ getState: () => state, setState: next => { state = next; }, api: {
    getSession: async () => ({ ...state, revision: 3, currentRequirementSnapshotId: 'r2' }),
    completeClarification: async () => { calls++; },
  } });
  await assert.rejects(controller.completeClarification({ sessionId: 's', revision: 2, snapshotId: 'r1' }), /需求已更新/);
  assert.equal(calls, 0);
  assert.equal(state.currentRequirementSnapshotId, 'r2');
});

test('failed completion refreshes the persisted generation failure without resubmitting', async () => {
  let state = createBuilderState({ sessionId: 's', revision: 2, state: 'PLANNING', finalizing: true, generationStatus: 'INTERRUPTED' });
  let reads = 0;
  let commands = 0;
  const failure = Object.assign(new Error('gateway timeout'), { code: 'HTTP_504' });
  const controller = createWorkbenchController({ getState: () => state, setState: next => { state = next; }, api: {
    getSession: async () => (++reads === 1 ? state : { ...state, revision: 4, generationStatus: 'INTERRUPTED', generationFailure: 'PLAN_VALIDATION_FAILED', generationFailureMessage: 'INVALID_RELATION_CONTROL:field:customer.contacts' }),
    completeClarification: async () => { commands++; throw failure; },
  } });
  await assert.rejects(controller.completeClarification(), error => error === failure);
  assert.equal(state.revision, 4);
  assert.equal(state.generationFailure, 'PLAN_VALIDATION_FAILED');
  assert.match(state.generationFailureMessage, /INVALID_RELATION_CONTROL/);
  assert.equal(commands, 1);
});

test('lost completion response recovers an already published plan instead of reporting failure', async () => {
  let state = createBuilderState({ sessionId: 's', revision: 2, state: 'PLANNING', finalizing: true });
  let reads = 0;
  const controller = createWorkbenchController({ getState: () => state, setState: next => { state = next; }, api: {
    getSession: async () => (++reads === 1 ? state : { ...state, revision: 6, state: 'PLAN_READY', currentPlanVersion: 1, finalizing: false }),
    completeClarification: async () => { throw new Error('connection closed'); },
  } });
  const result = await controller.completeClarification();
  assert.equal(result.state, 'PLAN_READY');
  assert.equal(result.currentPlanVersion, 1);
});

test('failed recovery preserves original error when snapshot is unavailable', async () => {
  let state = createBuilderState({ sessionId: 's', revision: 2, state: 'PLANNING', finalizing: true });
  let reads = 0;
  const failure = new Error('original gateway failure');
  const controller = createWorkbenchController({ getState: () => state, setState: next => { state = next; }, api: {
    getSession: async () => { if (++reads === 1) return state; throw new Error('snapshot unavailable'); },
    completeClarification: async () => { throw failure; },
  } });
  await assert.rejects(controller.completeClarification(), error => error === failure);
});

test('completion preflight stops a stalled session read and does not send a model command', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let state = createBuilderState({ sessionId: 's', revision: 2, state: 'PLANNING', finalizing: true });
  let commands = 0;
  const controller = createWorkbenchController({ getState: () => state, setState: next => { state = next; }, api: {
    getSession: async (id, { signal }) => {
      if (!signal) throw new Error('session read is not bounded');
      return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true }));
    },
    completeClarification: async () => { commands++; },
  } });
  const pending = controller.completeClarification();
  const rejected = assert.rejects(pending, error => error.code === 'BUILDER_SESSION_TIMEOUT');
  t.mock.timers.tick(15000);
  await rejected;
  assert.equal(commands, 0);
  assert.equal(state.revision, 2);
});
