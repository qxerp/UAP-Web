const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const report = require('../scripts/audit-i18n.cjs');

test('all frontend translation calls have a nonempty entry in every supported language', () => {
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.missing.map(({ key, languages }) => ({ key, languages })), []);
});

test('frontend JSX labels and accessibility text do not contain untranslated Chinese', () => {
  assert.deepEqual(report.raw, []);
  assert.deepEqual(report.dynamicKeys, []);
});

test('Collaboration navigation resolves to the current language', () => {
  for (const [lang, expected] of Object.entries({ en: 'Collaboration', ja: 'コラボレーション', 'zh-Hant': '協作', vi: 'Hợp tác', ms: 'Kerjasama', ko: '협업' })) {
    const context = {};
    vm.runInNewContext(fs.readFileSync(`locale/${lang}/mdTranslation.js`, 'utf8'), context);
    assert.equal(context.translations['协作'], expected);
  }
});
