const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const { loadModule } = require('./load-module.cjs');

global.window = {
  __api_server__: { main: '/wwwapi/' },
  localStorage: { getItem: () => '' },
  md: { global: { Account: { accountId: '42' } } },
};
global.document = { cookie: '' };

const {
  createBuilderApi,
  deriveCommandKey,
  unwrapBuilderEnvelope,
} = loadModule('src/components/Mingo/modules/RavenBuilderGo/api.js');
const mingoApi = loadModule('src/api/mingo.js').default;

test('HTML gateway timeout keeps HTTP diagnostics instead of a JSON syntax error', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({ status: 504, ok: false, json: async () => { throw new SyntaxError('Unexpected token <'); } });
  try {
    await assert.rejects(mingoApi.builderRequest({ method: 'POST', path: 'Sessions/s/Clarifications/Complete' }), error => error.status === 504 && error.code === 'BUILDER_GATEWAY_TIMEOUT' && /504/.test(error.message));
  } finally {
    global.fetch = originalFetch;
  }
});

test('empty bounded SSE replays back off instead of polling four times a second', () => {
  const streams = [];
  const scheduled = [];
  const api = createBuilderApi({
    reconnectDelay: 100, maxReconnectDelay: 400,
    stream: options => { streams.push(options); return () => {}; },
    schedule: (callback, delay) => { scheduled.push({ callback, delay }); return scheduled.length; },
    cancelSchedule: () => {},
  });
  api.subscribeEvents({ sessionId: 's1' });
  streams[0].onClose({ terminal: false });
  assert.equal(scheduled[0].delay, 100);
  scheduled.shift().callback();
  streams[1].onClose({ terminal: false });
  assert.equal(scheduled[0].delay, 200);
});

test('raw builder requests preserve /wwwapi resolution and existing auth headers', async () => {
  const originalFetch = global.fetch;
  const originalCookie = global.document.cookie;
  const originalServer = global.window.__api_server__.main;
  const calls = [];
  global.window.__api_server__.main = '/tenant/wwwapi/';
  global.document.cookie = 'x_pss_id=auth-token';
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      json: async () => ({ code: 1, state: 1, msg: 'ok', data: { sessionId: 's1' } }),
    };
  };
  try {
    const envelope = await mingoApi.builderRequest({ method: 'GET', path: 'Sessions/s1' });
    assert.equal(calls[0].url, '/tenant/wwwapi/Mingo/Builder/Sessions/s1');
    assert.equal(calls[0].options.credentials, 'include');
    assert.equal(calls[0].options.headers.Authorization, 'auth-token');
    assert.equal(calls[0].options.headers.AccountId, '42');
    assert.equal(calls[0].options.headers['X-Requested-With'], 'XMLHttpRequest');
    assert.deepEqual(envelope.data, { sessionId: 's1' });
  } finally {
    global.fetch = originalFetch;
    global.document.cookie = originalCookie;
    global.window.__api_server__.main = originalServer;
  }
});

test('raw SSE sends Last-Event-ID and parses the closed event frame', async () => {
  const originalFetch = global.fetch;
  const events = [];
  let request;
  let close;
  const closed = new Promise(resolve => {
    close = resolve;
  });
  const encoded = new TextEncoder().encode(
    'id: event-5\nevent: plan.ready\ndata: {"eventId":"event-5","sessionId":"s1","revision":5,"state":"PLAN_READY","timestamp":"2026-08-15T00:00:00Z","payload":{"planVersion":2}}\n\n: heartbeat\n\n',
  );
  let readCount = 0;
  global.fetch = async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      body: {
        getReader: () => ({
          read: async () => (readCount++ === 0 ? { value: encoded, done: false } : { done: true }),
        }),
      },
    };
  };
  try {
    mingoApi.builderEvents({
      sessionId: 's1',
      lastEventId: 'event-4',
      onEvent: event => events.push(event),
      onClose: details => {
        close(details);
      },
    });
    const details = await closed;
    assert.equal(request.url, '/wwwapi/Mingo/Builder/Sessions/s1/Events');
    assert.equal(request.options.headers['Last-Event-ID'], 'event-4');
    assert.equal(events.length, 1);
    assert.equal(events[0].eventId, 'event-5');
    assert.equal(events[0].eventType, 'plan.ready');
    assert.equal(events[0].payload.planVersion, 2);
    assert.deepEqual(details, { terminal: false });
  } finally {
    global.fetch = originalFetch;
  }
});

test('raw SSE cancels the reader and stops the current batch when an event is rejected', async () => {
  const originalFetch = global.fetch;
  const events = [];
  let cancelled = 0;
  let close;
  const closed = new Promise(resolve => {
    close = resolve;
  });
  const encoded = new TextEncoder().encode(
    'id: event-5\nevent: step.progress\ndata: {"eventId":"event-5","sessionId":"s1","revision":5,"state":"CORE_BUILDING","payload":{}}\n\n' +
      'id: event-6\nevent: step.progress\ndata: {"eventId":"event-6","sessionId":"s1","revision":5,"state":"CORE_BUILDING","payload":{}}\n\n',
  );
  let readCount = 0;
  global.fetch = async () => ({
    ok: true,
    body: {
      getReader: () => ({
        read: async () => (readCount++ === 0 ? { value: encoded, done: false } : { done: true }),
        cancel: async () => {
          cancelled += 1;
        },
      }),
    },
  });
  try {
    mingoApi.builderEvents({
      sessionId: 's1',
      onEvent: event => {
        events.push(event.eventId);
        return false;
      },
      onClose: details => {
        close(details);
      },
    });
    assert.deepEqual(await closed, { terminal: false, rejected: true });
    assert.deepEqual(events, ['event-5']);
    assert.equal(cancelled, 1);
  } finally {
    global.fetch = originalFetch;
  }
});

test('raw SSE cancels the reader when event application throws', async () => {
  const originalFetch = global.fetch;
  const errors = [];
  let applications = 0;
  let cancelled = 0;
  let close;
  const closed = new Promise(resolve => {
    close = resolve;
  });
  const encoded = new TextEncoder().encode(
    'id: event-5\ndata: {"eventId":"event-5","sessionId":"s1"}\n\nid: event-6\ndata: {"eventId":"event-6","sessionId":"s1"}\n\n',
  );
  let readCount = 0;
  global.fetch = async () => ({
    ok: true,
    body: {
      getReader: () => ({
        read: async () => (readCount++ === 0 ? { value: encoded, done: false } : { done: true }),
        cancel: async () => {
          cancelled += 1;
        },
      }),
    },
  });
  try {
    mingoApi.builderEvents({
      sessionId: 's1',
      onEvent: () => {
        applications += 1;
        throw new Error('apply failed');
      },
      onError: error => errors.push(error),
      onClose: details => close(details),
    });
    assert.deepEqual(await closed, { terminal: false, rejected: true });
    assert.equal(applications, 1);
    assert.equal(errors.length, 1);
    assert.equal(cancelled, 1);
  } finally {
    global.fetch = originalFetch;
  }
});

test('unwraps only a successful closed Go response envelope', () => {
  assert.deepEqual(unwrapBuilderEnvelope({ code: 1, state: 1, msg: 'ok', data: { sessionId: 's1' } }), {
    sessionId: 's1',
  });
  assert.throws(
    () => unwrapBuilderEnvelope({ code: 'STALE_REVISION', msg: 'stale', data: { expectedRevision: 5 } }),
    error => error.code === 'STALE_REVISION' && error.data.expectedRevision === 5,
  );
  assert.throws(() => unwrapBuilderEnvelope({ state: 1, data: {} }), /closed builder response envelope/i);
});

test('derives stable keys from operation, binding dimensions, generation, and canonical payload', () => {
  const base = {
    operation: 'clarification',
    sessionId: 's1',
    revision: 4,
    planVersion: 2,
    questionId: 'q1',
    questionIndex: 3,
    retryGeneration: 0,
    payload: { answer: 'yes', metadata: { b: 2, a: 1 } },
  };
  const key = deriveCommandKey(base);
  const reordered = deriveCommandKey({
    ...base,
    payload: { metadata: { a: 1, b: 2 }, answer: 'yes' },
  });
  assert.equal(key, reordered);
  assert.match(key, /clarification/);
  assert.match(key, /s1/);
  assert.match(key, /r4/);
  assert.match(key, /v2/);
  assert.match(key, /q-q1-3/);
  assert.match(key, /g0/);

  for (const changed of [
    { operation: 'message' },
    { sessionId: 's2' },
    { revision: 5 },
    { planVersion: 3 },
    { questionIndex: 4 },
    { retryGeneration: 1 },
    { payload: { answer: 'no', metadata: { a: 1, b: 2 } } },
  ]) {
    assert.notEqual(deriveCommandKey({ ...base, ...changed }), key);
  }
});

test('command identity uses a collision-resistant canonical digest without lossy identity normalization', () => {
  const base = {
    operation: 'message',
    sessionId: 's1',
    revision: 4,
    payload: { text: 'Aa' },
  };
  const aa = deriveCommandKey(base);
  const bb = deriveCommandKey({ ...base, payload: { text: 'BB' } });
  const slash = deriveCommandKey({ ...base, sessionId: 'session/a' });
  const question = deriveCommandKey({ ...base, sessionId: 'session?a' });
  assert.notEqual(aa, bb, 'Aa/BB must not retain the previous 31-bit polynomial collision');
  assert.notEqual(slash, question, 'identity characters must not collapse to the same underscore-normalized key');
  assert.match(aa, /:[a-f0-9]{64}$/);
  const canonicalIdentity = '{"jobId":null,"operation":"message","payload":{"text":"Aa"},"planVersion":0,"questionId":null,"questionIndex":null,"retryGeneration":0,"revision":4,"sessionId":"s1"}';
  const expectedDigest = crypto.createHash('sha256').update(canonicalIdentity).digest('hex');
  assert.equal(aa.split(':').pop(), expectedDigest);
});

test('job retries from different navigation sessions and retry generations cannot collide', () => {
  const first = deriveCommandKey({
    operation: 'retry',
    sessionId: 's1',
    jobId: 'j1',
    revision: 9,
    planVersion: 2,
    retryGeneration: 1,
    payload: { retryGeneration: 1 },
  });
  const otherSession = deriveCommandKey({
    operation: 'retry',
    sessionId: 's2',
    jobId: 'j1',
    revision: 9,
    planVersion: 2,
    retryGeneration: 1,
    payload: { retryGeneration: 1 },
  });
  const nextGeneration = deriveCommandKey({
    operation: 'retry',
    sessionId: 's1',
    jobId: 'j1',
    revision: 9,
    planVersion: 2,
    retryGeneration: 2,
    payload: { retryGeneration: 2 },
  });
  assert.notEqual(first, otherSession);
  assert.notEqual(first, nextGeneration);
});

test('refuses to derive an unbound command key', () => {
  assert.throws(
    () => deriveCommandKey({ operation: 'create-session', payload: { appId: 'app1' } }),
    /session or job binding/i,
  );
});

test('commands preserve exact builder routes, revision header, and derived idempotency key', async () => {
  const calls = [];
  const api = createBuilderApi({
    request: async options => {
      calls.push(options);
      return { code: 1, state: 1, msg: 'ok', data: { accepted: true } };
    },
  });

  await api.answerClarification({
    sessionId: 's1',
    revision: 4,
    currentQuestionIndex: 2,
    questionId: 'q1',
    answer: 'yes',
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'PUT');
  assert.equal(calls[0].path, 'Sessions/s1/Clarifications/q1');
  assert.deepEqual(calls[0].body, { revision: 4, answer: 'yes' });
  assert.equal(calls[0].headers['X-Revision'], '4');
  assert.match(calls[0].headers['X-Idempotency-Key'], /clarification.*s1.*r4.*q-q1-2/);
});

test('all command generations include their authoritative session or job bindings', async () => {
  const calls = [];
  const api = createBuilderApi({
    request: async options => {
      calls.push(options);
      return { code: 1, state: 1, msg: 'ok', data: options.path };
    },
  });

  await api.createSession({ sessionId: 's1', appId: 'app1' });
  await api.submitMessage({ sessionId: 's1', revision: 1, text: 'build CRM' });
  await api.revisePlan({ sessionId: 's1', revision: 2, planVersion: 1, targetRef: 'worksheet:crm', instruction: 'add tier' });
  await api.confirmPlan({ sessionId: 's1', revision: 3, planVersion: 2, planHash: 'hash-2' });
  await api.resumeJob({ sessionId: 's1', jobId: 'j1', revision: 4, planVersion: 2 });
  await api.retryJob({ sessionId: 's1', jobId: 'j1', revision: 5, planVersion: 2, retryGeneration: 3 });

  assert.deepEqual(calls.map(call => call.path), [
    'Sessions',
    'Sessions/s1/Messages',
    'Sessions/s1/Plans/1/Revise',
    'Sessions/s1/Plans/2/Confirm',
    'Jobs/j1/Resume',
    'Jobs/j1/Retry',
  ]);
  for (const call of calls) {
    assert.ok(call.headers['X-Idempotency-Key']);
  }
  assert.match(calls[4].headers['X-Idempotency-Key'], /resume.*s1~j1.*r4.*v2/);
  assert.match(calls[5].headers['X-Idempotency-Key'], /retry.*s1~j1.*r5.*v2.*g3/);
});

test('queries unwrap the envelope but never synthesize command headers', async () => {
  const calls = [];
  const api = createBuilderApi({
    request: async options => {
      calls.push(options);
      return { code: 1, state: 1, msg: 'ok', data: { sessionId: 's1' } };
    },
  });
  assert.deepEqual(await api.getSession('s1'), { sessionId: 's1' });
  assert.deepEqual(await api.getPlans('s1'), { sessionId: 's1' });
  assert.deepEqual(await api.getJob('j1'), { sessionId: 's1' });
  assert.deepEqual(calls.map(call => [call.method, call.path]), [
    ['GET', 'Sessions/s1'],
    ['GET', 'Sessions/s1/Plans'],
    ['GET', 'Jobs/j1'],
  ]);
  assert.ok(calls.every(call => call.headers === undefined));
});

test('SSE reconnects with the last persisted same-session event ID', async () => {
  const streams = [];
  const scheduled = [];
  const received = [];
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {};
    },
    schedule: callback => {
      scheduled.push(callback);
      return scheduled.length;
    },
    cancelSchedule: () => {},
  });

  const unsubscribe = api.subscribeEvents({ sessionId: 's1', lastEventId: 'event-4', onEvent: event => received.push(event) });
  assert.equal(streams[0].lastEventId, 'event-4');
  await streams[0].onEvent({ eventId: 'event-5', sessionId: 's1', revision: 5, state: 'PLANNING', payload: {} });
  streams[0].onClose({ terminal: false });
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(streams[1].lastEventId, 'event-5');
  assert.equal(received.length, 1);
  unsubscribe();
});

test('SSE application failure aborts the batch and reconnects from the unchanged cursor', async () => {
  const streams = [];
  const scheduled = [];
  let cancelled = 0;
  const applied = [];
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {
        cancelled += 1;
      };
    },
    schedule: callback => {
      scheduled.push(callback);
      return scheduled.length;
    },
    cancelSchedule: () => {},
  });
  api.subscribeEvents({
    sessionId: 's1',
    lastEventId: 'event-4',
    onEvent: event => {
      applied.push(event.eventId);
      throw new Error('state write failed');
    },
  });

  assert.equal(await streams[0].onEvent({ eventId: 'event-5', sessionId: 's1' }), false);
  assert.deepEqual(applied, ['event-5']);
  assert.equal(cancelled, 1);
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(streams[1].lastEventId, 'event-4');
});

test('SSE persistence failure keeps the cursor, while duplicates are suppressed before application', async () => {
  const streams = [];
  const scheduled = [];
  const applied = [];
  const persisted = [];
  let cancelled = 0;
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {
        cancelled += 1;
      };
    },
    schedule: callback => {
      scheduled.push(callback);
      return scheduled.length;
    },
    cancelSchedule: () => {},
  });
  api.subscribeEvents({
    sessionId: 's1',
    lastEventId: 'event-4',
    onEvent: async event => {
      applied.push(event.eventId);
      return true;
    },
    persistEventId: async eventId => {
      persisted.push(eventId);
      return false;
    },
  });

  assert.equal(await streams[0].onEvent({ eventId: 'event-4', sessionId: 's1' }), true);
  assert.deepEqual(applied, []);
  assert.deepEqual(persisted, []);
  assert.equal(await streams[0].onEvent({ eventId: 'event-5', sessionId: 's1' }), false);
  assert.deepEqual(applied, ['event-5']);
  assert.deepEqual(persisted, ['event-5']);
  assert.equal(cancelled, 1);
  scheduled.shift()();
  assert.equal(streams[1].lastEventId, 'event-4');
});

test('SSE ignores cross-session frames and reconnects after errors without cursor downgrade', async () => {
  const streams = [];
  const scheduled = [];
  const errors = [];
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {};
    },
    schedule: callback => {
      scheduled.push(callback);
      return scheduled.length;
    },
    cancelSchedule: () => {},
  });

  api.subscribeEvents({ sessionId: 's1', lastEventId: 'event-8', onError: error => errors.push(error) });
  await streams[0].onEvent({ eventId: 'event-99', sessionId: 's2', revision: 99, state: 'FAILED_COMPENSATED' });
  streams[0].onError(new Error('network lost'));
  assert.equal(errors.length, 1, 'callbacks from the aborted stream generation must be ignored');
  assert.equal(scheduled.length, 1);
  scheduled.shift()();
  assert.equal(streams[1].lastEventId, 'event-8');
});

test('terminal SSE close does not reconnect', () => {
  const streams = [];
  const scheduled = [];
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {};
    },
    schedule: callback => scheduled.push(callback),
  });
  api.subscribeEvents({ sessionId: 's1' });
  streams[0].onClose({ terminal: true });
  assert.equal(scheduled.length, 0);
});

test('permanent SSE errors terminate without reconnecting', () => {
  for (const code of ['FEATURE_NOT_LICENSED', 'UNAUTHORIZED', 401]) {
    const streams = [];
    const scheduled = [];
    const closed = [];
    let cancelled = 0;
    const api = createBuilderApi({
      stream: options => {
        streams.push(options);
        return () => {
          cancelled += 1;
        };
      },
      schedule: callback => scheduled.push(callback),
    });
    const error = Object.assign(new Error(String(code)), { code });
    api.subscribeEvents({ sessionId: 's1', onClose: details => closed.push(details) });
    streams[0].onError(error);
    assert.equal(cancelled, 1);
    assert.equal(scheduled.length, 0);
    assert.equal(closed.length, 1);
    assert.equal(closed[0].terminal, true);
    assert.equal(closed[0].error, error);
  }
});

test('invalid SSE cursors require explicit resync before reconnecting without a cursor', () => {
  const streams = [];
  const scheduled = [];
  const resync = [];
  let cancelled = 0;
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {
        cancelled += 1;
      };
    },
    schedule: (callback, delay) => {
      scheduled.push({ callback, delay });
      return scheduled.length;
    },
  });
  const error = Object.assign(new Error('cursor expired'), { code: 'EVENT_CURSOR_UNKNOWN' });
  api.subscribeEvents({
    sessionId: 's1',
    lastEventId: 'event-old',
    onResyncRequired: cursorError => {
      resync.push(cursorError);
      return true;
    },
  });
  streams[0].onError(error);
  assert.equal(cancelled, 1);
  assert.deepEqual(resync, [error]);
  assert.equal(scheduled.length, 1);
  scheduled.shift().callback();
  assert.equal(streams[1].lastEventId, '');
});

test('cursor errors without explicit resync approval terminate', () => {
  const streams = [];
  const scheduled = [];
  const closed = [];
  const api = createBuilderApi({
    stream: options => {
      streams.push(options);
      return () => {};
    },
    schedule: callback => scheduled.push(callback),
  });
  const error = Object.assign(new Error('bad cursor'), { code: 'INVALID_EVENT_CURSOR' });
  api.subscribeEvents({ sessionId: 's1', lastEventId: 'bad cursor', onClose: details => closed.push(details) });
  streams[0].onError(error);
  assert.equal(scheduled.length, 0);
  assert.equal(closed[0].terminal, true);
  assert.equal(closed[0].resyncRequired, true);
});

test('transient SSE errors abort before exponential reconnect and stale stream callbacks are ignored', async () => {
  const streams = [];
  const scheduled = [];
  const applied = [];
  let cancelled = 0;
  const api = createBuilderApi({
    reconnectDelay: 100,
    maxReconnectDelay: 400,
    stream: options => {
      streams.push(options);
      return () => {
        cancelled += 1;
      };
    },
    schedule: (callback, delay) => {
      assert.ok(cancelled > scheduled.length, 'active stream must be aborted before scheduling');
      scheduled.push({ callback, delay });
      return scheduled.length;
    },
    cancelSchedule: () => {},
  });
  api.subscribeEvents({ sessionId: 's1', onEvent: event => applied.push(event.eventId) });

  streams[0].onError(new Error('network-1'));
  assert.equal(scheduled[0].delay, 100);
  scheduled.shift().callback();
  streams[0].onError(new Error('stale-error'));
  streams[0].onClose({ terminal: false });
  assert.equal(await streams[0].onEvent({ eventId: 'stale-event', sessionId: 's1' }), false);
  assert.deepEqual(applied, []);
  assert.equal(scheduled.length, 0);

  streams[1].onError(new Error('network-2'));
  assert.equal(scheduled[0].delay, 200);
  scheduled.shift().callback();
  streams[2].onError(new Error('network-3'));
  assert.equal(scheduled[0].delay, 400);
});
