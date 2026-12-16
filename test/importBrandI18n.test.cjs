const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const languages = ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko'];
const importKeys = ['请选择.sapk格式的应用文件', '上传应用 .sapk文件，获取导入密码、应用锁密码', '导入升级文件失败', '导入升级文件校验失败'];
for (const language of languages) {
  test(`${language} import text uses SAPK and translated prompts`, () => {
    const context = {};
    vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), context);
    const translations = context.translations;
    assert.match(translations['导入%01006'], /\.sapk/i);
    for (const key of importKeys) assert.ok(translations[key], `Missing ${key}`);
    for (const [key, value] of Object.entries(translations)) {
      assert.doesNotMatch(value, /\.abc\b/i, `Obsolete app package extension: ${key}`);
      // URLs and email addresses are integration identifiers, not product-brand labels.
      const displayText = value.replace(/https?:\/\/[^\s<>"']+|[\w.+-]+@[\w.-]+/gi, '');
      assert.doesNotMatch(displayText, /\bmingdao\b(?![.\w-])/i, `Old brand: ${key}`);
    }
    if (language === 'en') {
      assert.equal(translations[importKeys[0]], 'Please select a .sapk application file');
      assert.doesNotMatch(translations[importKeys[0]], /\p{Script=Han}/u);
    }
  });
}
