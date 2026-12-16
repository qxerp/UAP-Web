const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { gettextToI18next } = require('i18next-conv');

test('form inheritance label is translated in the shipped English resource and its PO build', async () => {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), ctx);
  const translate = key => ctx.translations[key] || key;
  assert.equal(translate('表单继承'), 'Form inheritance');
  const built = JSON.parse(await gettextToI18next('en', fs.readFileSync('locale/en/mdTranslation.po', 'utf8')));
  assert.equal(built['表单继承'], 'Form inheritance');
});
