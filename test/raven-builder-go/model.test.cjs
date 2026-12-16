const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('./load-module.cjs');

const { createBuilderState, reduceAuthoritativeSession } = loadModule(
  'src/components/Mingo/modules/RavenBuilderGo/model.js',
);

function session(overrides = {}) {
  return {
    sessionId: 's1',
    revision: 4,
    state: 'PLAN_READY',
    currentQuestionIndex: 2,
    currentPlanVersion: 2,
    activeJobId: '',
    scope: { accountId: 42, projectId: 7, ownerId: '42' },
    updatedAt: '2026-08-15T10:00:00Z',
    ...overrides,
  };
}

test('rejects a late older session projection', () => {
  const current = createBuilderState(session());
  const next = reduceAuthoritativeSession(current, session({ revision: 3, state: 'CLARIFYING' }));
  assert.deepEqual(next, current);
});

test('rejects a projection from a different session even when its revision is newer', () => {
  const current = createBuilderState(session());
  const next = reduceAuthoritativeSession(current, session({ sessionId: 's2', revision: 99, state: 'SUCCEEDED' }));
  assert.deepEqual(next, current);
});

test('rejects same-session projections whose authenticated owner binding changes', () => {
  const current = createBuilderState(session());
  const next = reduceAuthoritativeSession(
    current,
    session({ revision: 5, scope: { accountId: 42, projectId: 8, ownerId: '42' } }),
  );
  assert.deepEqual(next, current);
});

test('rejects ownerless projections once a session has an authenticated owner binding', () => {
  const current = createBuilderState(session());
  const incoming = session({ revision: 5 });
  delete incoming.scope;
  assert.deepEqual(reduceAuthoritativeSession(current, incoming), current);
});

test('accepts equal-or-newer same-session projections without losing nested state', () => {
  const current = {
    ...createBuilderState(session()),
    plans: [{ sessionId: 's1', planVersion: 2, contentHash: 'plan-2' }],
    lastEventId: 'event-4',
  };
  const next = reduceAuthoritativeSession(current, session({ revision: 5, state: 'CORE_BUILDING', activeJobId: 'j1' }));
  assert.equal(next.revision, 5);
  assert.equal(next.state, 'CORE_BUILDING');
  assert.equal(next.activeJobId, 'j1');
  assert.deepEqual(next.plans, current.plans);
  assert.equal(next.lastEventId, 'event-4');
});

test('equal-revision session projections are idempotent or enriching but never conflicting regressions', () => {
  const current = createBuilderState(session({ activeJobId: 'j1' }));
  const conflicts = [
    session({ state: 'CLARIFYING', activeJobId: 'j1' }),
    session({ currentQuestionIndex: 1, activeJobId: 'j1' }),
    session({ currentPlanVersion: 1, activeJobId: 'j1' }),
    session({ activeJobId: 'j2' }),
    session({ activeJobId: 'j1', updatedAt: '2026-08-15T09:59:59Z' }),
    session({ activeJobId: 'j1', updatedAt: 'not-a-timestamp' }),
  ];
  conflicts.forEach(incoming => assert.deepEqual(reduceAuthoritativeSession(current, incoming), current));

  const enriched = reduceAuthoritativeSession(
    current,
    session({ activeJobId: 'j1', updatedAt: '2026-08-15T10:00:01Z', currentQuestion: { questionId: 'q3' } }),
  );
  assert.equal(enriched.updatedAt, '2026-08-15T10:00:01Z');
  assert.deepEqual(enriched.currentQuestion, { questionId: 'q3' });

  const questioned = createBuilderState(session({ currentQuestion: { questionId: 'q3', text: 'Original?' } }));
  const rewrittenQuestion = session({ currentQuestion: { questionId: 'q3', text: 'Rewritten?' } });
  assert.deepEqual(reduceAuthoritativeSession(questioned, rewrittenQuestion), questioned);
});

test('rejects a job projection that is not the active session job', () => {
  const current = createBuilderState(session({ activeJobId: 'j1' }));
  const next = reduceAuthoritativeSession(current, {
    kind: 'job',
    job: { jobId: 'j2', sessionId: 's1', planVersion: 2, planHash: 'plan-2', state: 'SUCCEEDED' },
  });
  assert.deepEqual(next, current);
});

test('rejects a job whose session or current plan binding is stale', () => {
  const current = {
    ...createBuilderState(session({ activeJobId: 'j1' })),
    plans: [{ sessionId: 's1', planVersion: 2, contentHash: 'plan-2' }],
  };
  const wrongSession = reduceAuthoritativeSession(current, {
    kind: 'job',
    job: { jobId: 'j1', sessionId: 's2', planVersion: 2, planHash: 'plan-2' },
  });
  const wrongVersion = reduceAuthoritativeSession(current, {
    kind: 'job',
    job: { jobId: 'j1', sessionId: 's1', planVersion: 1, planHash: 'plan-1' },
  });
  const wrongHash = reduceAuthoritativeSession(current, {
    kind: 'job',
    job: { jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'other-plan' },
  });
  assert.deepEqual(wrongSession, current);
  assert.deepEqual(wrongVersion, current);
  assert.deepEqual(wrongHash, current);
});

test('requires a job to carry the exact hash of a known current plan', () => {
  const withoutPlan = createBuilderState(session({ activeJobId: 'j1' }));
  const withPlan = {
    ...withoutPlan,
    plans: [{ sessionId: 's1', planVersion: 2, contentHash: 'plan-2' }],
  };
  const missingHash = { jobId: 'j1', sessionId: 's1', planVersion: 2, status: 'RUNNING', retryGeneration: 0, updatedAt: '2026-08-15T10:01:00Z', availableActions: [] };
  assert.deepEqual(reduceAuthoritativeSession(withoutPlan, { kind: 'job', job: { ...missingHash, planHash: 'plan-2' } }), withoutPlan);
  assert.deepEqual(reduceAuthoritativeSession(withPlan, { kind: 'job', job: missingHash }), withPlan);
  for (const job of [
    { ...missingHash, planHash: 'plan-2', status: 'UNKNOWN' },
    { ...missingHash, planHash: 'plan-2', retryGeneration: -1 },
    { ...missingHash, planHash: 'plan-2', updatedAt: 'not-a-timestamp' },
  ]) {
    assert.deepEqual(reduceAuthoritativeSession(withPlan, { kind: 'job', job }), withPlan);
  }
});

test('normalizes Go nil actions only for job statuses that authorize no actions', () => {
  const plan = { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' };
  const current = {
    ...createBuilderState(session({ activeJobId: 'j1' })),
    plans: [plan],
  };
  const wireJob = {
    jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'plan-2', retryGeneration: 0,
    updatedAt: '2026-08-15T10:01:00Z', availableActions: null,
  };

  for (const status of ['PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED']) {
    const next = reduceAuthoritativeSession(current, { kind: 'job', job: { ...wireJob, status, state: status } });
    assert.deepEqual(next.activeJob && next.activeJob.availableActions, []);
  }
  for (const status of ['INTERRUPTED', 'PARTIAL_SUCCESS']) {
    assert.deepEqual(
      reduceAuthoritativeSession(current, { kind: 'job', job: { ...wireJob, status, state: status } }),
      current,
    );
  }
});

test('normalizes Go nil actions on an accepted nested SSE job', () => {
  const current = {
    ...createBuilderState(session({ activeJobId: 'j1' })),
    plans: [{ sessionId: 's1', planVersion: 2, contentHash: 'plan-2' }],
  };
  const next = reduceAuthoritativeSession(current, {
    kind: 'event', eventId: 'event-5', sessionId: 's1', revision: 5, state: 'CORE_BUILDING',
    payload: {
      job: {
        jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'plan-2', status: 'RUNNING',
        state: 'CORE_BUILDING', retryGeneration: 0, updatedAt: '2026-08-15T10:01:00Z', availableActions: null,
      },
    },
  });

  assert.equal(next.lastEventId, 'event-5');
  assert.deepEqual(next.activeJob && next.activeJob.availableActions, []);
});

test('job snapshots advance monotonically and stale snapshots cannot resurrect retry', () => {
  const plan = { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' };
  const partial = {
    jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'plan-2', status: 'PARTIAL_SUCCESS',
    state: 'PARTIAL_SUCCESS', retryGeneration: 1, updatedAt: '2026-08-15T10:05:00Z', availableActions: ['RETRY'],
  };
  const current = { ...createBuilderState(session({ activeJobId: 'j1' })), plans: [plan], activeJob: partial };
  for (const job of [
    { ...partial, retryGeneration: 0, updatedAt: '2026-08-15T10:06:00Z' },
    { ...partial, status: 'RUNNING', state: 'ENHANCING', updatedAt: '2026-08-15T10:04:00Z' },
    { ...partial, status: 'RUNNING', state: 'ENHANCING', availableActions: [], updatedAt: partial.updatedAt },
    { ...partial, status: 'SUCCEEDED', state: 'SUCCEEDED', availableActions: ['RETRY'], updatedAt: '2026-08-15T10:06:00Z' },
    { ...partial, updatedAt: 'not-a-timestamp' },
  ]) {
    assert.deepEqual(reduceAuthoritativeSession(current, { kind: 'job', job }), current);
  }

  const retrying = {
    ...partial,
    status: 'PENDING',
    state: 'ENHANCING',
    retryGeneration: 2,
    updatedAt: '2026-08-15T10:06:00Z',
    availableActions: [],
  };
  const accepted = reduceAuthoritativeSession(current, { kind: 'job', job: retrying });
  assert.deepEqual(accepted.activeJob, retrying);
  assert.deepEqual(reduceAuthoritativeSession(accepted, { kind: 'job', job: partial }), accepted);
});

test('job snapshots allow an authorized resume but never resurrect stale resume', () => {
  const plan = { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' };
  const interrupted = {
    jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'plan-2', status: 'INTERRUPTED',
    state: 'INTERRUPTED', retryGeneration: 0, updatedAt: '2026-08-15T10:05:00Z', availableActions: ['RESUME'],
  };
  const current = { ...createBuilderState(session({ activeJobId: 'j1' })), plans: [plan], activeJob: interrupted };
  const resumed = {
    ...interrupted,
    status: 'PENDING',
    state: 'ENHANCING',
    updatedAt: '2026-08-15T10:06:00Z',
    availableActions: [],
  };
  const accepted = reduceAuthoritativeSession(current, { kind: 'job', job: resumed });
  assert.deepEqual(accepted.activeJob, resumed);
  assert.deepEqual(reduceAuthoritativeSession(accepted, { kind: 'job', job: interrupted }), accepted);
});

test('same-status job snapshots cannot move the build state backwards', () => {
  const plan = { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' };
  const verifying = {
    jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'plan-2', status: 'RUNNING',
    state: 'VERIFYING', retryGeneration: 0, updatedAt: '2026-08-15T10:05:00Z', availableActions: [],
  };
  const current = { ...createBuilderState(session({ activeJobId: 'j1' })), plans: [plan], activeJob: verifying };
  const staleState = { ...verifying, state: 'CORE_BUILDING', updatedAt: '2026-08-15T10:06:00Z' };

  assert.deepEqual(reduceAuthoritativeSession(current, { kind: 'job', job: staleState }), current);
});

test('rejects a late nested plan-history fetch after the session advanced', () => {
  const current = {
    ...createBuilderState(session({ revision: 8, currentPlanVersion: 3 })),
    plans: [{ sessionId: 's1', planVersion: 3, contentHash: 'plan-3' }],
  };
  const next = reduceAuthoritativeSession(current, {
    kind: 'plans',
    session: session({ revision: 7, currentPlanVersion: 2 }),
    plans: [
      { sessionId: 's1', planVersion: 1, contentHash: 'plan-1' },
      { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' },
    ],
  });
  assert.deepEqual(next, current);
});

test('accepts only complete owner/session/version-bound plan history', () => {
  const current = createBuilderState(session({ revision: 8, currentPlanVersion: 2 }));
  const invalid = reduceAuthoritativeSession(current, {
    kind: 'plans',
    session: session({ revision: 8, currentPlanVersion: 2 }),
    plans: [
      { sessionId: 's1', planVersion: 1, contentHash: 'plan-1' },
      { sessionId: 'other', planVersion: 2, contentHash: 'plan-2' },
    ],
  });
  const valid = reduceAuthoritativeSession(current, {
    kind: 'plans',
    session: session({ revision: 8, currentPlanVersion: 2 }),
    plans: [
      { sessionId: 's1', planVersion: 1, contentHash: 'plan-1' },
      { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' },
    ],
  });
  assert.deepEqual(invalid, current);
  assert.equal(valid.plans.length, 2);
  assert.equal(valid.plans[1].contentHash, 'plan-2');
});

test('equal-revision plan history enriches missing plans but cannot replace a known immutable version', () => {
  const firstPlan = { sessionId: 's1', planVersion: 1, contentHash: 'plan-1', overview: { applicationName: 'CRM' } };
  const secondPlan = { sessionId: 's1', planVersion: 2, contentHash: 'plan-2', overview: { applicationName: 'CRM v2' } };
  const current = { ...createBuilderState(session()), plans: [firstPlan] };
  const conflicting = reduceAuthoritativeSession(current, {
    kind: 'plans',
    session: session(),
    plans: [{ ...firstPlan, overview: { applicationName: 'Rewritten' } }, secondPlan],
  });
  const enriched = reduceAuthoritativeSession(current, {
    kind: 'plans',
    session: session(),
    plans: [firstPlan, secondPlan],
  });
  assert.deepEqual(conflicting, current);
  assert.equal(enriched.plans.length, 2);
  assert.deepEqual(enriched.plans[0], firstPlan);
});

test('ignores cross-session SSE errors without downgrading the active session', () => {
  const current = createBuilderState(session({ revision: 8, state: 'CORE_BUILDING' }));
  const next = reduceAuthoritativeSession(current, {
    kind: 'event',
    eventId: 'event-other',
    sessionId: 's2',
    revision: 99,
    state: 'FAILED_COMPENSATED',
    payload: { code: 'INTERNAL_ERROR' },
  });
  assert.deepEqual(next, current);
});

test('persists only monotonic same-session event cursors', () => {
  const current = createBuilderState(session({ revision: 8, state: 'CORE_BUILDING' }));
  const accepted = reduceAuthoritativeSession(current, {
    kind: 'event',
    eventId: 'event-9',
    sessionId: 's1',
    revision: 9,
    state: 'VERIFYING',
    payload: {},
  });
  const stale = reduceAuthoritativeSession(accepted, {
    kind: 'event',
    eventId: 'event-8',
    sessionId: 's1',
    revision: 8,
    state: 'CORE_BUILDING',
    payload: {},
  });
  assert.equal(accepted.lastEventId, 'event-9');
  assert.equal(accepted.state, 'VERIFYING');
  assert.deepEqual(stale, accepted);
});

test('distinct equal-revision SSE events advance only with consistent session fields and monotonic time/state', () => {
  const current = {
    ...createBuilderState(session({ revision: 8, state: 'CORE_BUILDING', activeJobId: 'j1' })),
    lastEventId: 'event-8',
    lastEventTimestamp: '2026-08-15T10:00:00Z',
  };
  const accepted = reduceAuthoritativeSession(current, {
    kind: 'event',
    eventId: 'event-9',
    sessionId: 's1',
    revision: 8,
    state: 'CORE_VERIFYING',
    timestamp: '2026-08-15T10:00:01Z',
    payload: { session: session({ revision: 8, state: 'CORE_VERIFYING', activeJobId: 'j1' }) },
  });
  assert.equal(accepted.state, 'CORE_VERIFYING');
  assert.equal(accepted.lastEventId, 'event-9');

  for (const event of [
    {
      kind: 'event', eventId: 'event-10', sessionId: 's1', revision: 8, state: 'CORE_BUILDING',
      timestamp: '2026-08-15T10:00:02Z', payload: {},
    },
    {
      kind: 'event', eventId: 'event-10', sessionId: 's1', revision: 8, state: 'ENHANCING',
      timestamp: '2026-08-15T09:59:59Z', payload: {},
    },
    {
      kind: 'event', eventId: 'event-10', sessionId: 's1', revision: 8, state: 'ENHANCING', payload: {},
    },
    {
      kind: 'event', eventId: 'event-10', sessionId: 's1', revision: 8, state: 'ENHANCING',
      timestamp: 'not-a-timestamp', payload: {},
    },
    {
      kind: 'event', eventId: 'event-10', sessionId: 's1', revision: 8, state: 'ENHANCING',
      timestamp: '2026-08-15T10:00:02Z',
      payload: { session: session({ revision: 8, state: 'CORE_VERIFYING', activeJobId: 'j1' }) },
    },
    {
      kind: 'event', eventId: 'event-10', sessionId: 's1', revision: 8, state: 'ENHANCING',
      timestamp: '2026-08-15T10:00:02Z',
      payload: { session: session({ revision: 8, state: 'CORE_BUILDING', activeJobId: 'j1', currentPlanVersion: 1 }) },
    },
  ]) {
    assert.deepEqual(reduceAuthoritativeSession(accepted, event), accepted);
  }
});

test('equal-revision SSE cannot resurrect a stale nested job projection', () => {
  const plan = { sessionId: 's1', planVersion: 2, contentHash: 'plan-2' };
  const partial = {
    jobId: 'j1', sessionId: 's1', planVersion: 2, planHash: 'plan-2', status: 'PARTIAL_SUCCESS',
    state: 'PARTIAL_SUCCESS', retryGeneration: 1, updatedAt: '2026-08-15T10:05:00Z', availableActions: ['RETRY'],
  };
  const current = {
    ...createBuilderState(session({ revision: 8, state: 'PARTIAL_SUCCESS', activeJobId: 'j1' })),
    plans: [plan],
    activeJob: partial,
    lastEventId: 'event-8',
    lastEventTimestamp: '2026-08-15T10:05:00Z',
  };
  const event = {
    kind: 'event', eventId: 'event-9', sessionId: 's1', revision: 8, state: 'PARTIAL_SUCCESS',
    timestamp: '2026-08-15T10:06:00Z',
    payload: {
      session: session({ revision: 8, state: 'PARTIAL_SUCCESS', activeJobId: 'j1', updatedAt: '2026-08-15T10:06:00Z' }),
      job: { ...partial, status: 'RUNNING', state: 'ENHANCING', retryGeneration: 0, updatedAt: '2026-08-15T10:06:00Z', availableActions: [] },
    },
  };

  const next = reduceAuthoritativeSession(current, event);
  assert.deepEqual(next, current);
});
