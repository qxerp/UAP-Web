const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname, '../staticfiles/html/403.html'), 'utf8');
function render(cookie) {
  const nodes = { 'error-title': {}, 'error-description': {} };
  const document = { cookie, documentElement: {}, getElementById: id => nodes[id] };
  for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInNewContext(script[1], { document });
  return { document, nodes };
}
for (const lang of ['zh-Hans', 'zh-Hant', 'en', 'ja', 'ko', 'vi', 'ms']) {
  test(`403 localizes title and description: ${lang}`, () => {
    const { document, nodes } = render(`other=1; i18n_langtag=${lang}`);
    assert.equal(document.documentElement.lang, lang);
    assert.ok(nodes['error-title'].textContent);
    assert.ok(nodes['error-description'].textContent);
    assert.equal(document.title, '403｜' + nodes['error-title'].textContent);
    if (lang === 'en') assert.equal(nodes['error-title'].textContent, 'QXERP No-Code product is not licensed');
  });
}
for (const cookie of ['', 'i18n_langtag=unknown', 'i18n_langtag=%E0%A4%A']) {
  test(`403 safely defaults to Chinese: ${cookie}`, () => {
    assert.equal(render(cookie).document.documentElement.lang, 'zh-Hans');
  });
}
