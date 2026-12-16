export const CUSTOM_BUTTON_STATUS_TIMEOUT = 15000;

export const shouldReleaseCustomButton = status => ['accepted', 'success', 'failure'].includes(status);

export const canHandleCustomButtonStatus = (currentStatus, nextStatus) =>
  currentStatus === 'running' || (currentStatus === 'accepted' && ['success', 'failure'].includes(nextStatus));

// The Go workflow runtime acknowledges a custom action before its asynchronous
// record effects are committed. Refresh with a short bounded backoff so the
// open record converges even when a terminal socket event is delayed or lost.
export const getCustomButtonRecordRefreshDelays = status => {
  if (status === 'success') return [0];
  if (status === 'accepted') return [500, 1500, 3000, 6000, 12000];
  return [];
};

export const createCustomButtonPushUniqueId = (baseId, requestId) => {
  const normalizedBaseId = String(baseId || '').replace(/__(.+)/, '');
  if (!normalizedBaseId) return requestId;
  return `${normalizedBaseId}__${JSON.stringify({ customButtonRequestId: requestId })}`;
};

export const releaseCustomButtonDisabledState = (disabledButtons = {}, actionId) =>
  Object.keys(disabledButtons).reduce((result, key) => {
    if (key !== actionId) {
      result[key] = disabledButtons[key];
    }
    return result;
  }, {});

// $.api returns a jQuery-style Deferred in this codebase. Its thenable does
// not consistently expose Promise.prototype.catch, so register both callbacks
// through then for compatibility with old and new request implementations.
export const attachCustomButtonRequestHandlers = (request, onSuccess, onFailure) =>
  request.then(onSuccess, onFailure);
