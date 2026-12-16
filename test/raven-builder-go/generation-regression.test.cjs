const assert = require('node:assert/strict');
const test = require('node:test');
const { loadReactModule } = require('./render-module.cjs');
const { sessionFixture } = require('./fixtures.cjs');
const { createWorkbenchController } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');
const { localizeBuilderMessage } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/localization.js');

test('historical missing page binding findings are localized', () => {
  assert.equal(localizeBuilderMessage('missing binding: page:home; missing binding: page:customer_center'), '自定义页面“home”尚未生成，请重试未完成能力；自定义页面“customer_center”尚未生成，请重试未完成能力');
});

test('partial application can open from refreshed durable application binding', async () => {
  let state = sessionFixture({ state: 'PARTIAL_SUCCESS', appId: '' });
  const paths = [];
  const job = { jobId: state.activeJobId, sessionId: state.sessionId, planVersion: state.currentPlanVersion, planHash: 'plan-hash-2', updatedAt: '2026-10-05T01:00:00Z', status: 'PARTIAL_SUCCESS', state: 'PARTIAL_SUCCESS', retryGeneration: 0, availableActions: ['RETRY'], steps: [], bindings: [{ kind: 'APPLICATION', logicalKey: 'application:care', resourceId: 'created-app' }] };
  const controller = createWorkbenchController({ api: { getSession: async () => state, getJob: async () => job }, getState: () => state, setState: next => { state = next; }, navigate: path => paths.push(path) });
  await controller.openApplication();
  assert.deepEqual(paths, ['/app/created-app']);
});

test('verification technical failures have Chinese descriptions', () => {
  assert.equal(localizeBuilderMessage('page:home: context deadline exceeded'), '搭建或验收请求超时，请重试未完成能力');
  assert.equal(localizeBuilderMessage('unsupported native widget'), '搭建或验收未完成，请重试未完成能力；若仍失败，请联系管理员检查服务端日志');
  assert.equal(
    localizeBuilderMessage('ai builder provider plan repair exhausted'),
    '方案生成未通过校验，请调整需求描述后重试「生成需求文档」',
  );
  assert.match(
    localizeBuilderMessage('ai builder provider plan repair exhausted (INVALID_FIELD:field:customer.no)'),
    /方案生成未通过校验/,
  );
});

test('opening refuses rolled back jobs and mismatched historical task bindings', async () => {
  for (const stateName of ['FAILED_COMPENSATED', 'PARTIAL_SUCCESS']) {
    let state = sessionFixture({ state: stateName, appId: '' });
    const controller = createWorkbenchController({
      api: { getSession: async () => state, getJob: async () => ({ jobId: 'foreign-job', sessionId: 'foreign-session' }) },
      getState: () => state, setState: next => { state = next; }, navigate: () => { throw new Error('must not navigate'); },
    });
    await assert.rejects(controller.openApplication(), /应用尚未通过|任务状态未通过/);
  }
});

test('generation validation failures are distinguished from network interruption', () => {
 const { generationFailureReason } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/localization.js');
 assert.match(generationFailureReason('PLAN_VALIDATION_FAILED'), /校验/);
 assert.doesNotMatch(generationFailureReason('PLAN_VALIDATION_FAILED'), /超时/);
 assert.match(generationFailureReason('MODEL_TIMEOUT'), /超时/);
});
