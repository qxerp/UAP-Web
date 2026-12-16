let credentials;

export function clearRecordShareCredentials() {
  credentials = undefined;
}

export function setRecordShareCredentials(shareId, password = '') {
  credentials = { shareId, password };
}

// Credentials stay in this page's memory and apply only to its active record link.
export function withRecordShareCredentials(args, shareState = {}) {
  if (!(shareState.isPublicRecord || shareState.isPublicPrint) || !shareState.shareId) {
    return args;
  }
  return {
    ...args,
    shareId: shareState.shareId,
    password: credentials && credentials.shareId === shareState.shareId ? credentials.password : '',
  };
}
