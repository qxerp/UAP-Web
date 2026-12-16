export const canOperateChartFavorite = ({
  sourceType,
  isPublic = false,
  isPortal = false,
  isEmbed = false,
  isMobile = false,
  isEditMode = false,
}) => [1, 3].includes(sourceType) && !isPublic && !isPortal && !isEmbed && !isMobile && !isEditMode;

export const buildChartFavoriteParams = ({ projectId, pageId, reportId }) => ({
  type: 2,
  projectId,
  pageId,
  reportId,
});

const buildChartFavoriteIdentityKey = identity =>
  [identity && identity.projectId, identity && identity.pageId, identity && identity.reportId]
    .map(value => String(value || ''))
    .join(':');

export const isSameChartFavoriteIdentity = (left, right) =>
  buildChartFavoriteIdentityKey(left) === buildChartFavoriteIdentityKey(right);

export const createChartFavoriteRequestController = ({
  favoriteApi,
  onFavoriteChange,
  onPendingChange,
  onMutationSuccess,
  onMutationError = () => {},
}) => {
  let pending = false;
  let disposed = false;
  let generation = 0;
  let currentIdentityKey = '';
  let currentRequestKind = '';
  let currentRequest;
  let currentFavorite;
  let queuedAuthoritativeState;
  const emitFavoriteChange = favorite => {
    currentFavorite = favorite;
    onFavoriteChange(favorite);
  };
  const flushQueuedAuthoritativeState = identityKey => {
    if (!queuedAuthoritativeState || queuedAuthoritativeState.identityKey !== identityKey) return;
    const authoritativeFavorite = queuedAuthoritativeState.favorite;
    queuedAuthoritativeState = undefined;
    if (authoritativeFavorite !== currentFavorite) emitFavoriteChange(authoritativeFavorite);
  };
  const setPending = value => {
    pending = value;
    onPendingChange(value);
  };
  const invalidateCurrentRequest = notify => {
    generation += 1;
    const requestToAbort = currentRequest;
    const wasPending = pending;
    currentRequest = undefined;
    currentIdentityKey = '';
    currentRequestKind = '';
    queuedAuthoritativeState = undefined;
    pending = false;
    if (requestToAbort && requestToAbort.abort) requestToAbort.abort();
    if (notify && wasPending) onPendingChange(false);
  };
  const request = (method, identity, handleData, requestKind) => {
    if (disposed) return false;
    const identityKey = buildChartFavoriteIdentityKey(identity);
    if (pending && identityKey === currentIdentityKey) return false;
    const requestToAbort = currentRequest;
    const wasPending = pending;
    const requestGeneration = ++generation;
    currentRequest = undefined;
    currentIdentityKey = identityKey;
    currentRequestKind = requestKind;
    queuedAuthoritativeState = undefined;
    if (requestToAbort && requestToAbort.abort) requestToAbort.abort();
    if (!wasPending) setPending(true);
    const apiRequest = favoriteApi[method](buildChartFavoriteParams(identity));
    currentRequest = apiRequest;
    apiRequest.then(data => {
      if (disposed || requestGeneration !== generation || identityKey !== currentIdentityKey) return;
      if (requestKind === 'mutation' && data === true) queuedAuthoritativeState = undefined;
      handleData(data);
      if (disposed || requestGeneration !== generation || identityKey !== currentIdentityKey) return;
      flushQueuedAuthoritativeState(identityKey);
      if (disposed || requestGeneration !== generation || identityKey !== currentIdentityKey) return;
      currentRequest = undefined;
      currentIdentityKey = '';
      currentRequestKind = '';
      setPending(false);
    });
    if (apiRequest.fail) {
      apiRequest.fail(() => {
        if (disposed || requestGeneration !== generation || identityKey !== currentIdentityKey) return;
        if (requestKind === 'mutation') onMutationError(method === 'addFavorite');
        flushQueuedAuthoritativeState(identityKey);
        if (disposed || requestGeneration !== generation || identityKey !== currentIdentityKey) return;
        currentRequest = undefined;
        currentIdentityKey = '';
        currentRequestKind = '';
        setPending(false);
      });
    }
    return true;
  };
  const check = identity => request('checkFavoriteByRowId', identity, data => emitFavoriteChange(data === true), 'check');
  const reconcile = (identity, authoritativeFavorite) => {
    if (typeof authoritativeFavorite !== 'boolean') return check(identity);
    if (disposed) return false;
    const identityKey = buildChartFavoriteIdentityKey(identity);
    const authoritativeState = { favorite: authoritativeFavorite, identityKey };
    queuedAuthoritativeState = authoritativeState;
    if (pending && identityKey === currentIdentityKey && currentRequestKind === 'check') {
      invalidateCurrentRequest(true);
      emitFavoriteChange(authoritativeState.favorite);
      return true;
    }
    if (pending && identityKey !== currentIdentityKey) invalidateCurrentRequest(true);
    queuedAuthoritativeState = pending ? authoritativeState : undefined;
    emitFavoriteChange(authoritativeState.favorite);
    return true;
  };
  return {
    isPending: () => pending,
    check,
    reconcile,
    change: (favorite, identity) => request(favorite ? 'addFavorite' : 'removeFavorite', identity, data => {
      if (data === true) {
        emitFavoriteChange(favorite);
        onMutationSuccess(favorite);
      } else {
        onMutationError(favorite);
      }
    }, 'mutation'),
    cancel: () => {
      if (!disposed) invalidateCurrentRequest(true);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      invalidateCurrentRequest(false);
    },
  };
};

export const buildChartFavoriteMenuState = ({ favorite, pending }) => ({
  disabled: pending,
  favorite,
  icon: favorite ? 'task-star' : 'star-hollow',
  label: favorite ? '取消收藏' : '收藏',
});

export const buildFavoriteCardProps = favorite => ({
  favoriteId: favorite.favoriteId,
  projectId: favorite.projectId,
  appId: favorite.appId,
  pageId: favorite.pageId,
  worksheetId: favorite.worksheetId,
  sourceType: 3,
  report: { id: favorite.reportId },
  filters: undefined,
  filtersGroup: undefined,
});

export const requestHomepageFavoriteRemoval = ({ favoriteApi, favoriteId, onSuccess, onComplete }) => {
  const request = favoriteApi.removeFavorite({ type: 2, favoriteId });
  request.then(data => {
    if (data === true) onSuccess(favoriteId);
    onComplete(favoriteId);
  });
  if (request.fail) request.fail(() => onComplete(favoriteId));
  return request;
};

export const buildFavoriteSourcePath = favorite => {
  const sectionId = favorite.appSectionId || favorite.sectionId;
  if (!favorite.appId || !sectionId || !favorite.pageId) return '';
  return `/app/${favorite.appId}/${sectionId}/${favorite.pageId}`;
};

export const navigateToFavoriteSource = (
  favorite,
  { currentProjectId, navigate, switchProject },
) => {
  const path = buildFavoriteSourcePath(favorite);
  if (!path) return false;
  if (
    favorite.projectId &&
    String(favorite.projectId) !== String(currentProjectId) &&
    switchProject
  ) {
    switchProject(favorite.projectId);
  }
  navigate(path);
  return true;
};

export const sortChartFavorites = favorites =>
  [...(favorites || [])].sort((left, right) => Date.parse(right.createTime || 0) - Date.parse(left.createTime || 0));

export const createFavoriteLoadState = () => ({
  visibleIds: new Set(),
  loadingIds: new Set(),
  loadedIds: new Set(),
  failedIds: new Set(),
});

const withoutId = (ids, favoriteId) => {
  const nextIds = new Set(ids);
  nextIds.delete(favoriteId);
  return nextIds;
};

export const reduceFavoriteLoadState = (state, action) => {
  switch (action.type) {
    case 'reset':
      return createFavoriteLoadState();
    case 'visible':
      return {
        ...state,
        visibleIds: new Set([...state.visibleIds, ...(action.favoriteIds || [])]),
      };
    case 'schedule':
      return {
        ...state,
        loadingIds: new Set([...state.loadingIds, ...(action.favoriteIds || [])]),
        failedIds: new Set([...state.failedIds].filter(id => !(action.favoriteIds || []).includes(id))),
      };
    case 'complete':
      return {
        ...state,
        loadingIds: withoutId(state.loadingIds, action.favoriteId),
        loadedIds: new Set([...state.loadedIds, action.favoriteId]),
        failedIds: withoutId(state.failedIds, action.favoriteId),
      };
    case 'fail':
      return {
        ...state,
        visibleIds: withoutId(state.visibleIds, action.favoriteId),
        loadingIds: withoutId(state.loadingIds, action.favoriteId),
        failedIds: new Set([...state.failedIds, action.favoriteId]),
      };
    case 'retry':
      return {
        ...state,
        visibleIds: new Set([...state.visibleIds, action.favoriteId]),
        failedIds: withoutId(state.failedIds, action.favoriteId),
      };
    case 'remove':
      return {
        visibleIds: withoutId(state.visibleIds, action.favoriteId),
        loadingIds: withoutId(state.loadingIds, action.favoriteId),
        loadedIds: withoutId(state.loadedIds, action.favoriteId),
        failedIds: withoutId(state.failedIds, action.favoriteId),
      };
    default:
      return state;
  }
};

export const selectLoadableFavoriteIds = (favorites, visibleIds, loadingIds, loadedIds, limit = 4) => {
  const availableSlots = Math.max(0, limit - loadingIds.size);
  const selectedIds = [];
  for (const favorite of favorites || []) {
    const { favoriteId } = favorite;
    if (selectedIds.length >= availableSlots) break;
    if (visibleIds.has(favoriteId) && !loadingIds.has(favoriteId) && !loadedIds.has(favoriteId)) {
      selectedIds.push(favoriteId);
    }
  }
  return selectedIds;
};

export const shouldRemoveFavoriteAfterLoadError = error => {
  const response = (error && error.response) || {};
  const responseData = response.data || {};
  const responseJson = (error && error.responseJSON) || {};
  const codes = [
    error && error.errorCode,
    error && error.code,
    error && error.status,
    error && error.statusCode,
    error && error.httpStatus,
    response.errorCode,
    response.code,
    response.status,
    responseData.errorCode,
    responseData.code,
    responseJson.errorCode,
    responseJson.code,
  ].filter(value => value !== undefined && value !== null);

  return codes.some(value => {
    const numericCode = Number(value);
    if ([403, 404].includes(numericCode)) return true;
    const normalizedCode = String(value).toUpperCase();
    return (
      /(?:CHART[_-]?)?FAVORITE/.test(normalizedCode) &&
      /INVALID|FORBIDDEN|NOT[_-]?FOUND/.test(normalizedCode)
    );
  });
};

export const buildFavoriteSourceLabel = favorite =>
  [favorite.projectName, favorite.appName, favorite.pageName].filter(Boolean).join(' / ');
