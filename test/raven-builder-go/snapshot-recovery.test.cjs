const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('./load-module.cjs');
const { sessionFixture } = require('./fixtures.cjs');
const { synchronizeBuilderSnapshot } = loadModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');

test('terminal session continues reconciling until its job has a final result', () => {
  const { needsBuilderSnapshot } = loadModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');
  const state = sessionFixture({ state: 'PARTIAL_SUCCESS', activeJob: { status: 'RUNNING' } });
  assert.equal(needsBuilderSnapshot(state), true);
  assert.equal(needsBuilderSnapshot({ ...state, activeJob: { status: 'PARTIAL_SUCCESS' } }), false);
});

test('planning failure is recovered from the session without requiring a nonexistent plan', async () => {
  const current = sessionFixture({ state: 'PLANNING', currentPlanVersion: 0, activeJobId: '', plans: [] });
  const session = { ...current, revision: current.revision + 1, finalizing: true, generationStatus: 'INTERRUPTED', generationFailure: 'MODEL_OUTPUT_LIMIT' };
  const result = await synchronizeBuilderSnapshot({ current, api: {
    getSession: async () => session,
    getPlans: async () => { throw new Error('no plan has been published'); },
  } });
  assert.equal(result.accepted, true);
  assert.equal(result.state.generationFailure, 'MODEL_OUTPUT_LIMIT');
});

test('authoritative snapshot recovers a stalled progress display without replaying events or executing the job', async () => {
  const current = sessionFixture({ state: 'CORE_BUILDING', lastEventId: 'stalled-cursor' });
  const session = { ...current, revision: 9, state: 'SUCCEEDED' };
  const job = { jobId: 'job-1', sessionId: 'session-1', planVersion: 2, planHash: 'plan-hash-2', status: 'SUCCEEDED', state: 'SUCCEEDED', retryGeneration: 0, updatedAt: '2026-09-08T14:00:00Z', availableActions: null, steps: [{ status: 'SUCCEEDED' }] };
  const result = await synchronizeBuilderSnapshot({ current, api: { getSession: async () => session, getJob: async () => job } });
  assert.equal(result.state.state, 'SUCCEEDED');
  assert.equal(result.state.activeJob.status, 'SUCCEEDED');
  assert.equal(result.state.lastEventId, 'stalled-cursor');
});

test('snapshot recovery rejects a job bound to a different plan', async () => {
  const current = sessionFixture({ state: 'CORE_BUILDING' });
  const result = await synchronizeBuilderSnapshot({ current, api: { getSession: async () => ({ ...current, revision: 9, state: 'SUCCEEDED' }), getJob: async () => ({ jobId: 'foreign' }) } });
  assert.equal(result.accepted, false);
  assert.equal(result.state, current);
});
