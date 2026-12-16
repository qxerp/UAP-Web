import { isHistoryReadOnly } from './historyPaging';

export const getRetryableBatchIds = batchIds =>
  (batchIds || []).filter(item => !isHistoryReadOnly(item) && [3, 4].includes(item.status)).map(item => item.id);

export const runBatchRetry = (batchIds, requestBatchRetry, onRefresh) => {
  const sources = getRetryableBatchIds(batchIds);
  if (!sources.length) {
    return Promise.resolve(false);
  }
  return Promise.resolve(requestBatchRetry({ sources })).then(() => {
    onRefresh();
    return true;
  });
};
