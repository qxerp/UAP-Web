const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('static pages translate text safely and preserve a title already set by the app', () => {
  const elements = [
    { textContent: '登录成功', getAttribute: () => '登录成功' },
    { textContent: 'Customer Dashboard', getAttribute: () => '加载中' },
  ];
  const document = { readyState: 'complete', cookie: 'i18n_langtag=en', querySelectorAll: () => elements };
  const window = { translations: { 登录成功: 'Signed in <successfully>', 加载中: 'Loading' }, location: { pathname: '/nocode/login' } };
  vm.runInNewContext(fs.readFileSync('staticfiles/js/static-page-i18n.js', 'utf8'), { window, document });
  assert.equal(elements[0].textContent, 'Signed in <successfully>');
  assert.equal(elements[1].textContent, 'Customer Dashboard');
});

test('static pages load only the selected supported locale under the deployment prefix', () => {
  let script;
  const document = { readyState: 'complete', cookie: 'i18n_langtag=vi', querySelectorAll: () => [], createElement: () => ({}), head: { appendChild: node => { script = node; } } };
  for (const prefix of ['', '/nocode', '/x-nocode']) {
    vm.runInNewContext(fs.readFileSync('staticfiles/js/static-page-i18n.js', 'utf8'), { window: { location: { pathname: prefix + '/auth' } }, document });
    assert.equal(script.src, prefix + '/staticfiles/lang/vi/mdTranslation.js');
  }
});
