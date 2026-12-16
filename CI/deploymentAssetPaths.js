const cheerio = require('cheerio');

// The deployment prefix comes from the browser URL, not the upstream URI
// (which may have been rewritten by one or more reverse proxies).
const bootstrap = `(function () {
  var match = /^\\/(nocode|x-nocode)(?:\\/|$)/.exec(window.location.pathname);
  window.subPath = match ? '/' + match[1] : '';
  window.qxerpAssetPath = function (url) {
    return /^\\/(?!\\/)/.test(url)
      ? (window.subPath + url.replace(/^\\/(nocode|x-nocode)(?=\\/|$)/, '') || '/') : url;
  };
  window.qxerpApiPaths = function (paths) {
    Object.keys(paths).forEach(function (key) {
      if (typeof paths[key] === 'string') paths[key] = window.qxerpAssetPath(paths[key]);
    });
    return paths;
  };
})();`;

const existingPrefix = /^\/(nocode|x-nocode)(?=\/|$)/;
const localAsset = /^\/(?:dist\/|staticfiles\/|src\/common\/|pdf\/|favicon[^/]*$|districtDataConfigFile\/)/;
const marker = '__QXERP_DEPLOYMENT_ASSET_PREFIX__';

function adaptDeploymentHTML(html) {
  if (html.includes('window.qxerpAssetPath = function')) return html;
  const $ = cheerio.load(html);
  // Templates pre-date the integration alias. Keep their other initialization
  // and normalize only the known deployment-dependent assignments.
  $('script:not([src])').each((_, node) => {
    const script = $(node).html();
    $(node).html(script
      .replace(/window\.subPath\s*=\s*['"]\/nocode['"];?/g, 'void 0;')
      .replace(/favicon\.href\s*=\s*['"]\/nocode\/favicon\.png['"]/g, "favicon.href = window.qxerpAssetPath('/favicon.png')")
      .replace(/\(\/\^\\\/nocode\(\?:\\\/\|\$\)\/\.test\(location\.pathname\)\s*\?\s*'\/nocode'\s*:\s*''\)/g, "(window.subPath || '')")
      .replace(/(var __webpack_public_path__\s*=\s*)(['"][^'"]+['"])/g, '$1window.qxerpAssetPath($2)')
      .replace(/(var __api_server__\s*=\s*)(\{[^;]*\})(?=;)/g, '$1window.qxerpApiPaths($2)'));
  });

  $('script[src], link[href], img[src], source[src]').each((_, node) => {
    const element = $(node);
    const attr = node.name === 'link' ? 'href' : 'src';
    const url = (element.attr(attr) || '').replace(existingPrefix, '');
    if (!localAsset.test(url || '')) return;
    element.attr(attr, marker + url);
    // Insert the fully resolved markup before the parser advances. Unlike
    // mutating src afterward, this never queues a request to the host root.
    const markup = JSON.stringify($.html(node)).replace(/</g, '\\u003c');
    element.replaceWith(`<script>document.write(${markup}.split('${marker}').join(window.subPath));</script>`);
  });
  $('head').prepend(`<script>${bootstrap}</script>`);
  return $.html();
}

module.exports = { adaptDeploymentHTML };
