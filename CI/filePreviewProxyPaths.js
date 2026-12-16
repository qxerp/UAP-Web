function isFilePreviewProxyPath(url = '') {
  return url.startsWith('/preview/');
}

module.exports = { isFilePreviewProxyPath };
