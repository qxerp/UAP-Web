export const buildCardDataRequest = ({ sourceType, favoriteId, refresh, existingArgs }) => {
  if (sourceType === 3) {
    return {
      requestMethod: 'getFavoriteData',
      requestArgs: { favoriteId },
    };
  }
  return {
    requestMethod: refresh ? 'refreshData' : 'getData',
    requestArgs: existingArgs,
  };
};

export const shouldHandleCardLoadError = sourceType => sourceType === 1 || sourceType === 3;

export const buildCardRequestOptions = ({ sourceType, shareAuthor }) => ({
  fireImmediately: true,
  ...(shouldHandleCardLoadError(sourceType) ? { silent: true, preserveServerError: true } : {}),
  ...(shareAuthor ? { headersConfig: { share: shareAuthor } } : {}),
});
