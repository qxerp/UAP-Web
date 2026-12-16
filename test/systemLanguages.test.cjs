const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function catalog(lang) {
  const context = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'locale', lang, 'mdTranslation.js'), 'utf8'), context);
  return context.translations;
}
const en = catalog('en');
const source = fs.readFileSync(path.join(root, 'src/common/langConfig.js'), 'utf8');
const context = {window: {}};
vm.runInNewContext(source.replace('export const ', 'const ').replace('export default config;', 'this.config = config; this.code = getCurrentLangCode;'), context);
for (const [lang, code, label] of [['vi', 5, 'Tiếng Việt'], ['ms', 6, 'Bahasa Melayu']]) {
  assert.equal(context.code(lang), code);
  assert.equal(context.config.find(item => item.key === lang).value, label);
  const translated = catalog(lang);
  assert.deepEqual(Object.keys(translated).sort(), Object.keys(en).sort(), `${lang}: complete catalog`);
  for (const [key, value] of Object.entries(translated)) {
    assert.equal(typeof value, 'string');
    assert(value.trim(), `${lang}: empty ${key}`);
    const tokens = s => (s.match(/%\d{1,3}(?!\d)/g) || []).sort();
    assert.deepEqual(tokens(value), tokens(key), `${lang}: placeholders ${key}`);
  }
}
for (const [lang, code] of [['zh-Hans', 0], ['en', 1], ['ja', 2], ['zh-Hant', 3], ['ko', 4]]) {
  assert.equal(context.code(lang), code);
}
// The old calendar remains unchanged for existing users.
const calendarContext = { getCookie: () => 'vi', _l: s => `translated:${s}` };
vm.runInNewContext(fs.readFileSync(path.join(root, 'src/ming-ui/components/DatePicker/locale/zh_CN.jsx'), 'utf8')
  .replace('export default locale;', 'this.locale = locale;'), calendarContext);
assert.equal(calendarContext.locale.lang.today, 'translated:今天');
assert.equal(calendarContext.locale.lang.dateFormat, 'YYYY-MM-DD');
calendarContext.getCookie = () => 'ms';
assert.equal(calendarContext.locale.lang.ok, 'translated:确认');
calendarContext.getCookie = () => 'zh-Hans';
assert.equal(calendarContext.locale.lang.today, '今天');
assert.equal(calendarContext.locale.lang.dateFormat, 'YYYY年MM月DD日');

// Verify the PO build path produces exactly the runtime catalog, including dotted keys.
const convert = require('i18next-conv').gettextToI18next;
(async () => {
  for (const lang of ['vi', 'ms']) {
    const generated = JSON.parse(await convert(lang, fs.readFileSync(path.join(root, 'locale', lang, 'mdTranslation.po'), 'utf8')));
    assert.deepEqual(generated, JSON.parse(JSON.stringify(catalog(lang))), `${lang}: PO build round trip`);
  }
  console.log('Language catalogs, placeholders, calendar compatibility and PO build round trips passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
