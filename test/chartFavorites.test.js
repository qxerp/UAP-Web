const assert = require('assert');
const path = require('path');
const Module = require('module');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const {
  buildFavoriteCardProps,
  buildChartFavoriteMenuState,
  buildFavoriteSourceLabel,
  buildFavoriteSourcePath,
  canOperateChartFavorite,
  createFavoriteLoadState,
  createChartFavoriteRequestController,
  navigateToFavoriteSource,
  reduceFavoriteLoadState,
  requestHomepageFavoriteRemoval,
  selectLoadableFavoriteIds,
  shouldRemoveFavoriteAfterLoadError,
  sortChartFavorites,
} = require('../src/pages/AppHomepage/Dashboard/ChartFavorites/utils');
const {
  buildCardDataRequest,
  buildCardRequestOptions,
  shouldHandleCardLoadError,
} = require('../src/pages/Statistics/Card/request');
const { normalizeChartFavoriteSetting } = require('../src/api/homeApp');

assert.deepStrictEqual(normalizeChartFavoriteSetting({}), { chartCollect: true, chartCollectOrder: [] });
assert.deepStrictEqual(
  normalizeChartFavoriteSetting({ chartCollect: false, chartCollectScope: 1 }),
  { chartCollect: false, chartCollectOrder: [] },
);
assert.deepStrictEqual(normalizeChartFavoriteSetting({ chartCollectScope: 9 }), { chartCollect: true, chartCollectOrder: [] });

const persistedOrder = ['f2', null, 'f1', ''];
assert.deepStrictEqual(
  normalizeChartFavoriteSetting({ chartCollect: true, chartCollectOrder: persistedOrder, chartCollectScope: 1 }),
  { chartCollect: true, chartCollectOrder: ['f2', 'f1'] },
  'normalization must preserve saved ordering while removing empty IDs and retired scope',
);
assert.deepStrictEqual(persistedOrder, ['f2', null, 'f1', ''], 'normalization must not mutate saved settings');
assert.deepStrictEqual(normalizeChartFavoriteSetting({ chartCollectOrder: 'f1' }).chartCollectOrder, []);

assert.strictEqual(canOperateChartFavorite({ sourceType: 1, isPublic: false, isPortal: false, isEmbed: false }), true);
assert.strictEqual(canOperateChartFavorite({ sourceType: 0, isPublic: false, isPortal: false, isEmbed: false }), false);
assert.strictEqual(canOperateChartFavorite({ sourceType: 3, isPublic: false, isPortal: false, isEmbed: false }), true);
[1, 3].forEach(sourceType => {
  ['isPublic', 'isPortal', 'isEmbed', 'isMobile', 'isEditMode'].forEach(flag => {
    assert.strictEqual(canOperateChartFavorite({ sourceType, [flag]: true }), false, `${flag} must disable sourceType=${sourceType}`);
  });
});
assert.strictEqual(canOperateChartFavorite({ sourceType: 1, isPublic: true }), false);
assert.strictEqual(canOperateChartFavorite({ sourceType: 1, isPortal: true }), false);
assert.strictEqual(canOperateChartFavorite({ sourceType: 1, isEmbed: true }), false);
assert.strictEqual(canOperateChartFavorite({ sourceType: 1, isMobile: true }), false);
assert.strictEqual(canOperateChartFavorite({ sourceType: 1, isEditMode: true }), false);

assert.deepStrictEqual(
  buildFavoriteCardProps({
    favoriteId: 'f1',
    projectId: 'p1',
    appId: 'a1',
    pageId: 'pg1',
    reportId: 'r1',
    worksheetId: 'ws1',
  }),
  {
    favoriteId: 'f1',
    projectId: 'p1',
    appId: 'a1',
    pageId: 'pg1',
    worksheetId: 'ws1',
    sourceType: 3,
    report: { id: 'r1' },
    filters: undefined,
    filtersGroup: undefined,
  },
  'homepage favorite cards must load by favoriteId without custom-page runtime filters',
);

const createDeferred = () => {
  let done;
  let failed;
  return {
    aborted: false,
    then(callback) {
      done = callback;
      return this;
    },
    fail(callback) {
      failed = callback;
      return this;
    },
    resolve(data) {
      done(data);
    },
    reject() {
      failed();
    },
    abort() {
      this.aborted = true;
      if (failed) failed();
    },
  };
};

const calls = [];
const requests = [];
const favoriteApi = {};
['AddFavorite', 'RemoveFavorite', 'CheckFavoriteByRowId'].forEach(method => {
  const methodName = method.charAt(0).toLowerCase() + method.slice(1);
  favoriteApi[methodName] = params => {
    calls.push({ method, params });
    const request = createDeferred();
    requests.push(request);
    return request;
  };
});

const favoriteStates = [];
const pendingStates = [];
const successfulMutations = [];
const failedMutations = [];
const favoriteController = createChartFavoriteRequestController({
  favoriteApi,
  onFavoriteChange: favorite => favoriteStates.push(favorite),
  onPendingChange: pending => pendingStates.push(pending),
  onMutationSuccess: favorite => successfulMutations.push(favorite),
  onMutationError: favorite => failedMutations.push(favorite),
});
const chartIdentity = { projectId: 'p1', pageId: 'pg1', reportId: 'r1' };
const expectedChartParams = { type: 2, projectId: 'p1', pageId: 'pg1', reportId: 'r1' };

assert.strictEqual(favoriteController.check(chartIdentity), true);
assert.strictEqual(favoriteController.isPending(), true, 'the request lock must engage synchronously');
assert.strictEqual(favoriteController.change(true, chartIdentity), false, 'a pending request must reject repeated clicks');
assert.deepStrictEqual(calls[0], { method: 'CheckFavoriteByRowId', params: expectedChartParams });
requests[0].resolve(false);
assert.strictEqual(favoriteController.isPending(), false);
assert.deepStrictEqual(favoriteStates, [false]);

favoriteController.change(true, chartIdentity);
assert.deepStrictEqual(calls[1], { method: 'AddFavorite', params: expectedChartParams });
requests[1].resolve(1);
assert.deepStrictEqual(favoriteStates, [false], 'truthy non-boolean responses must not change favorite state');
assert.deepStrictEqual(successfulMutations, []);

favoriteController.change(true, chartIdentity);
requests[2].resolve(true);
assert.deepStrictEqual(favoriteStates, [false, true]);
assert.deepStrictEqual(successfulMutations, [true]);

favoriteController.change(false, chartIdentity);
assert.deepStrictEqual(calls[3], { method: 'RemoveFavorite', params: expectedChartParams });
requests[3].resolve(false);
assert.deepStrictEqual(failedMutations, [true, false], 'rejected writes must report failure instead of silently doing nothing');
assert.deepStrictEqual(favoriteStates, [false, true], 'data !== true must not commit a removal');

favoriteController.change(false, chartIdentity);
requests[4].resolve(true);
assert.deepStrictEqual(favoriteStates, [false, true, false]);
assert.deepStrictEqual(successfulMutations, [true, false]);
assert.deepStrictEqual(pendingStates, [true, false, true, false, true, false, true, false, true, false]);

let menuFavorite = false;
let menuPending = false;
let menuState = buildChartFavoriteMenuState({ favorite: menuFavorite, pending: menuPending });
const menuRequests = [];
const menuFavoriteApi = {};
['AddFavorite', 'RemoveFavorite', 'CheckFavoriteByRowId'].forEach(method => {
  const methodName = method.charAt(0).toLowerCase() + method.slice(1);
  menuFavoriteApi[methodName] = () => {
    const request = createDeferred();
    menuRequests.push(request);
    return request;
  };
});
const menuController = createChartFavoriteRequestController({
  favoriteApi: menuFavoriteApi,
  onFavoriteChange: favorite => {
    menuFavorite = favorite;
    menuState = buildChartFavoriteMenuState({ favorite: menuFavorite, pending: menuPending });
  },
  onPendingChange: pending => {
    menuPending = pending;
    menuState = buildChartFavoriteMenuState({ favorite: menuFavorite, pending: menuPending });
  },
  onMutationSuccess: () => {},
});
menuController.check(chartIdentity);
menuRequests[0].resolve(true);
assert.deepStrictEqual(menuState, {
  disabled: false,
  favorite: true,
  icon: 'task-star',
  label: '取消收藏',
});

menuFavorite = false;
menuState = buildChartFavoriteMenuState({ favorite: menuFavorite, pending: menuPending });
menuController.change(true, chartIdentity);
menuRequests[1].resolve(false);
assert.strictEqual(menuState.favorite, false, 'AddFavorite false must keep the hollow 收藏 state');
menuController.change(true, chartIdentity);
menuRequests[2].resolve(true);
assert.deepStrictEqual(
  menuState,
  { disabled: false, favorite: true, icon: 'task-star', label: '取消收藏' },
  'AddFavorite true must immediately drive the menu to its solid 取消收藏 state',
);

const createIdentityGuardScenario = () => {
  const scenarioCalls = [];
  const scenarioStates = [];
  const scenarioMutations = [];
  const scenarioApi = {};
  ['AddFavorite', 'RemoveFavorite', 'CheckFavoriteByRowId'].forEach(method => {
    const methodName = method.charAt(0).toLowerCase() + method.slice(1);
    scenarioApi[methodName] = params => {
      const request = createDeferred();
      scenarioCalls.push({ method, params, request });
      return request;
    };
  });
  return {
    calls: scenarioCalls,
    states: scenarioStates,
    mutations: scenarioMutations,
    controller: createChartFavoriteRequestController({
      favoriteApi: scenarioApi,
      onFavoriteChange: favorite => scenarioStates.push(favorite),
      onPendingChange: () => {},
      onMutationSuccess: favorite => scenarioMutations.push(favorite),
    }),
  };
};

const oldIdentity = { projectId: 'project-old', pageId: 'page-old', reportId: 'report-old' };
const newIdentity = { projectId: 'project-new', pageId: 'page-new', reportId: 'report-new' };
const staleCheckScenario = createIdentityGuardScenario();
assert.strictEqual(staleCheckScenario.controller.check(oldIdentity), true);
assert.strictEqual(
  staleCheckScenario.controller.check(newIdentity),
  true,
  'a new report identity must supersede and reconcile while the old check is pending',
);
assert.strictEqual(staleCheckScenario.calls[0].request.aborted, true, 'superseded requests should be aborted when practical');
staleCheckScenario.calls[0].request.resolve(true);
assert.deepStrictEqual(staleCheckScenario.states, [], 'a stale check response must not hydrate the new report');
staleCheckScenario.calls[1].request.resolve(false);
assert.deepStrictEqual(staleCheckScenario.states, [false]);

[true, false].forEach(favorite => {
  const staleMutationScenario = createIdentityGuardScenario();
  staleMutationScenario.controller.change(favorite, oldIdentity);
  staleMutationScenario.controller.check(newIdentity);
  staleMutationScenario.calls[0].request.resolve(true);
  assert.deepStrictEqual(staleMutationScenario.states, [], 'a stale add/remove response must not overwrite the new report');
  assert.deepStrictEqual(staleMutationScenario.mutations, [], 'a stale add/remove response must not report mutation success');
  staleMutationScenario.calls[1].request.resolve(true);
  assert.deepStrictEqual(staleMutationScenario.states, [true], 'the new identity check must hydrate after stale mutation cancellation');
});

const disposedScenario = createIdentityGuardScenario();
disposedScenario.controller.check(oldIdentity);
disposedScenario.controller.dispose();
assert.strictEqual(disposedScenario.calls[0].request.aborted, true);
disposedScenario.calls[0].request.resolve(true);
assert.deepStrictEqual(disposedScenario.states, [], 'disposed controllers must ignore late callbacks');
assert.strictEqual(disposedScenario.controller.check(newIdentity), false, 'disposed controllers must not start new requests');

const disposeDuringMutationRequests = [];
const disposeDuringMutationPendingStates = [];
let disposeDuringMutationController;
disposeDuringMutationController = createChartFavoriteRequestController({
  favoriteApi: {
    addFavorite: () => {
      const request = createDeferred();
      disposeDuringMutationRequests.push(request);
      return request;
    },
  },
  onFavoriteChange: () => {},
  onPendingChange: pending => disposeDuringMutationPendingStates.push(pending),
  onMutationSuccess: () => disposeDuringMutationController.dispose(),
});
disposeDuringMutationController.change(true, oldIdentity);
disposeDuringMutationRequests[0].resolve(true);
assert.deepStrictEqual(
  disposeDuringMutationPendingStates,
  [true],
  'a mutation callback that disposes the controller must not receive a post-disposal pending update',
);

const authoritativeCheckScenario = createIdentityGuardScenario();
authoritativeCheckScenario.controller.check(oldIdentity);
const staleAuthoritativeCheck = authoritativeCheckScenario.calls[0].request;
assert.strictEqual(
  authoritativeCheckScenario.controller.reconcile(oldIdentity, true),
  true,
  'an authoritative prop update must reconcile even while the same-identity check is pending',
);
assert.strictEqual(staleAuthoritativeCheck.aborted, true, 'the older same-identity check should be cancelled when practical');
assert.deepStrictEqual(authoritativeCheckScenario.states, [true], 'the authoritative prop update must be applied immediately');
staleAuthoritativeCheck.resolve(false);
assert.deepStrictEqual(
  authoritativeCheckScenario.states,
  [true],
  'the stale check response must not permanently overwrite the newer authoritative prop state',
);

const queuedAuthoritativeScenario = createIdentityGuardScenario();
queuedAuthoritativeScenario.controller.change(true, oldIdentity);
assert.strictEqual(queuedAuthoritativeScenario.controller.reconcile(oldIdentity, false), true);
assert.deepStrictEqual(
  queuedAuthoritativeScenario.states,
  [false],
  'an authoritative prop update must remain observable while a same-identity mutation is pending',
);
queuedAuthoritativeScenario.calls[0].request.resolve(true);
assert.deepStrictEqual(
  queuedAuthoritativeScenario.states,
  [false, true],
  'a later successful AddFavorite response must still immediately win with the solid favorite state',
);
assert.deepStrictEqual(queuedAuthoritativeScenario.mutations, [true]);

const homepageRemovalResults = [];
const homepageRemovalCompletions = [];
requestHomepageFavoriteRemoval({
  favoriteApi,
  favoriteId: 'favorite-owned-1',
  onSuccess: favoriteId => homepageRemovalResults.push(favoriteId),
  onComplete: favoriteId => homepageRemovalCompletions.push(favoriteId),
});
assert.deepStrictEqual(calls[5], {
  method: 'RemoveFavorite',
  params: { type: 2, favoriteId: 'favorite-owned-1' },
});
requests[5].resolve(false);
assert.deepStrictEqual(homepageRemovalResults, [], 'homepage must keep the card unless RemoveFavorite returns true');
assert.deepStrictEqual(homepageRemovalCompletions, ['favorite-owned-1']);

requestHomepageFavoriteRemoval({
  favoriteApi,
  favoriteId: 'favorite-owned-2',
  onSuccess: favoriteId => homepageRemovalResults.push(favoriteId),
  onComplete: favoriteId => homepageRemovalCompletions.push(favoriteId),
});
requests[6].resolve(true);
assert.deepStrictEqual(homepageRemovalResults, ['favorite-owned-2']);

assert.deepStrictEqual(
  buildCardDataRequest({
    sourceType: 3,
    favoriteId: 'f1',
    refresh: true,
    existingArgs: { reportId: 'r1', filters: [{ controlId: 'runtime-filter' }], reload: true },
  }),
  { requestMethod: 'getFavoriteData', requestArgs: { favoriteId: 'f1' } },
  'favorite cards must never send report or runtime-filter arguments',
);

[0, 1, 2].forEach(sourceType => {
  assert.deepStrictEqual(
    buildCardDataRequest({
      sourceType,
      favoriteId: 'ignored',
      refresh: false,
      existingArgs: { reportId: 'r1', pageId: 'pg1', version: '6.5', reload: false, filters: ['runtime'] },
    }),
    {
      requestMethod: 'getData',
      requestArgs: { reportId: 'r1', pageId: 'pg1', version: '6.5', reload: false, filters: ['runtime'] },
    },
    `sourceType=${sourceType} must preserve the existing getData request`,
  );
  assert.strictEqual(shouldHandleCardLoadError(sourceType), sourceType === 1);
});
assert.deepStrictEqual(
  buildCardDataRequest({ sourceType: 1, refresh: true, existingArgs: { reportId: 'r1', reload: true, filters: ['runtime'] } }),
  { requestMethod: 'refreshData', requestArgs: { reportId: 'r1', reload: true, filters: ['runtime'] } },
  'existing refresh requests must remain unchanged',
);
assert.strictEqual(shouldHandleCardLoadError(3), true);
assert.deepStrictEqual(buildCardRequestOptions({ sourceType: 3 }), {
  fireImmediately: true,
  silent: true,
  preserveServerError: true,
});
assert.deepStrictEqual(buildCardRequestOptions({ sourceType: 1 }), { fireImmediately: true, silent: true, preserveServerError: true });

const fifty = Array.from({ length: 50 }, (_, index) => ({
  favoriteId: `f${index}`,
  createTime: new Date(2026, 0, index + 1).toISOString(),
}));
const sortedFifty = sortChartFavorites(fifty);
assert.strictEqual(sortedFifty.length, 50, 'favorites must never be truncated to eight');
assert.strictEqual(sortedFifty[0].favoriteId, 'f49', 'favorites must be sorted newest first');
assert.strictEqual(sortedFifty[49].favoriteId, 'f0');
assert.notStrictEqual(sortedFifty, fifty, 'sorting must not mutate the API result array');

let loadState = createFavoriteLoadState();
const visible = new Set(fifty.map(item => item.favoriteId));
assert.strictEqual(
  selectLoadableFavoriteIds(fifty, visible, loadState.loadingIds, loadState.loadedIds, 4).length,
  4,
  'the scheduler must reserve at most four global request slots',
);

loadState = { ...loadState, visibleIds: visible };
const firstBatch = selectLoadableFavoriteIds(fifty, loadState.visibleIds, loadState.loadingIds, loadState.loadedIds, 4);
const stateBeforeSchedule = loadState;
loadState = reduceFavoriteLoadState(loadState, { type: 'schedule', favoriteIds: firstBatch });
assert.notStrictEqual(loadState, stateBeforeSchedule, 'load-state updates must be immutable');
assert.strictEqual(stateBeforeSchedule.loadingIds.size, 0, 'the prior state must remain unchanged');
assert.strictEqual(loadState.loadingIds.size, 4);
assert.deepStrictEqual(
  selectLoadableFavoriteIds(fifty, loadState.visibleIds, loadState.loadingIds, loadState.loadedIds, 4),
  [],
  'no fifth request may start while four requests are active',
);

loadState = reduceFavoriteLoadState(loadState, { type: 'complete', favoriteId: firstBatch[0] });
assert.strictEqual(loadState.loadingIds.size, 3, 'completion must atomically release one request slot');
assert.strictEqual(loadState.loadedIds.has(firstBatch[0]), true);
assert.strictEqual(
  selectLoadableFavoriteIds(fifty, loadState.visibleIds, loadState.loadingIds, loadState.loadedIds, 4).length,
  1,
  'one completion must make exactly one queue slot available',
);

loadState = reduceFavoriteLoadState(loadState, { type: 'fail', favoriteId: firstBatch[1] });
assert.strictEqual(loadState.loadingIds.size, 2, 'failure must atomically release one request slot');
assert.strictEqual(loadState.failedIds.has(firstBatch[1]), true);
assert.strictEqual(loadState.visibleIds.has(firstBatch[1]), false, 'failed cards must wait for an explicit retry');
const failedState = loadState;
loadState = reduceFavoriteLoadState(loadState, { type: 'retry', favoriteId: firstBatch[1] });
assert.strictEqual(loadState.failedIds.has(firstBatch[1]), false, 'retry must clear only the selected failure');
assert.strictEqual(loadState.visibleIds.has(firstBatch[1]), true, 'retry must requeue the selected card');
assert.strictEqual(
  [...loadState.failedIds].every(id => id === firstBatch[1]) && loadState.failedIds.size === 0,
  true,
  'retry must not introduce unrelated failures',
);
assert.notStrictEqual(loadState, failedState);

assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ status: 403 }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ statusCode: 404 }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ response: { status: 403 } }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ errorCode: 403 }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ errorCode: 'FAVORITE_NOT_FOUND' }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ responseJSON: { errorCode: 'INVALID_FAVORITE' } }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ response: { data: { errorCode: 'CHART_FAVORITE_FORBIDDEN' } } }), true);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ status: 401 }), false);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ errorCode: 'UNAUTHORIZED' }), false);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ errorCode: 'FORBIDDEN' }), false);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError({ status: 500 }), false);
assert.strictEqual(shouldRemoveFavoriteAfterLoadError(), false);

const sourceFavorite = { projectName: '组织一', appName: '应用一', pageName: '页面一' };
assert.strictEqual(buildFavoriteSourceLabel(sourceFavorite), '组织一 / 应用一 / 页面一');
assert.strictEqual(buildFavoriteSourceLabel({ appName: '应用一', pageName: '页面一' }), '应用一 / 页面一');
assert.strictEqual(
  buildFavoriteSourcePath({ appId: 'app-1', sectionId: 'legacy-section', appSectionId: 'trusted-section', pageId: 'page-1' }),
  '/app/app-1/trusted-section/page-1',
);
const navigationEffects = [];
assert.strictEqual(
  navigateToFavoriteSource(
    { projectId: 'project-2', appId: 'app-2', appSectionId: 'section-2', pageId: 'page-2' },
    {
      currentProjectId: 'project-1',
      switchProject: targetProjectId => navigationEffects.push(`project:${targetProjectId}`),
      navigate: path => navigationEffects.push(`navigate:${path}`),
    },
  ),
  true,
);
assert.deepStrictEqual(navigationEffects, [
  'project:project-2',
  'navigate:/app/app-2/section-2/page-2',
]);
assert.strictEqual(
  navigateToFavoriteSource(
    { projectId: 'project-2', appId: 'app-2', pageId: 'page-2' },
    { currentProjectId: 'project-1', switchProject: () => navigationEffects.push('unexpected'), navigate: () => {} },
  ),
  false,
  'source navigation must not fall back to an inexact app route without a trusted section identifier',
);

console.log('chart favorites contracts passed');

const failedWriteRequest = createDeferred();
const failedWriteEvents = [];
const failedWriteController = createChartFavoriteRequestController({
  favoriteApi: { addFavorite: () => failedWriteRequest },
  onFavoriteChange: () => { throw new Error('failed write must not commit favorite state'); },
  onPendingChange: value => failedWriteEvents.push(['pending', value]),
  onMutationSuccess: () => { throw new Error('failed write must not report success'); },
  onMutationError: value => failedWriteEvents.push(['failed', value]),
});
failedWriteController.change(true, chartIdentity);
failedWriteRequest.reject();
assert.deepStrictEqual(failedWriteEvents, [['pending', true], ['failed', true], ['pending', false]]);
