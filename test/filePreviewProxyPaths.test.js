const assert = require('assert');

const { isFilePreviewProxyPath } = require('../CI/filePreviewProxyPaths');

[
  '/preview/onlinePreview?url=encoded',
  '/preview/index',
].forEach(url => assert.strictEqual(isFilePreviewProxyPath(url), true, `${url} should be proxied`));

[
  '/worksheet/formSet/edit/id/printTemplate',
  '/api/worksheet/getPrintList',
  '/dashboard',
].forEach(url => assert.strictEqual(isFilePreviewProxyPath(url), false, `${url} should stay on its existing route`));

console.log('File preview proxy path regression passed');
