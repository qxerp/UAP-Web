const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const roots = [
  'src/pages/chat/containers/UserDrawer',
  'src/pages/chat/components/MyStatus',
  'src/pages/chat/components/KeyboardShortcuts',
  'src/pages/chat/containers/SettingDrawer',
  'src/pages/chat/containers/ChatList/Avatar',
];
function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const p = path.join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(p) : /\.jsx?$/.test(p) ? [p] : [];
  });
}
const keys = new Set();
for (const file of roots.flatMap(sourceFiles)) {
  for (const match of fs.readFileSync(file, 'utf8').matchAll(/_l\(\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/g)) {
    keys.add(vm.runInNewContext(match[1]));
  }
}
for (const language of ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko']) {
  test(`account menus, status and settings have complete ${language} translations`, () => {
    const context = {};
    vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), context);
    const translations = context.translations;
    const missing = [...keys].filter(key => !translations[key]);
    assert.deepEqual(missing, [], `Untranslated account UI: ${missing.join(', ')}`);
    for (const key of keys) {
      assert.deepEqual((translations[key].match(/%\d+/g) || []).sort(), (key.match(/%\d+/g) || []).sort(), key);
    }
    if (language === 'en') {
      assert.equal(translations['管理我的账户'], 'Manage my account');
      assert.equal(translations['添加您的个人状态'], 'Add your personal status');
    }
  });
}

test('personal status labels use the catalog available when opened, not when the module loaded', () => {
  const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
  global._l = key => key;
  const config = loadReactModule('src/pages/chat/components/MyStatus/config.js');
  const context = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), context);
  global._l = key => context.translations[key] || key;
  assert.equal(config.getDateOptions().find(item => item.value === 5).label, '30 minutes');
  assert.equal(config.getDefaultStatusInfo()['a0000000-0000-0000-0000-000000000030'].remark, 'On leave');
});

test('legacy compact status IDs have the same translated defaults without changing their IDs', () => {
  const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
  global._l = key => ({ '请假': 'On leave' }[key] || key);
  const { getDefaultStatusInfo } = loadReactModule('src/pages/chat/components/MyStatus/config.js');
  const compactId = 'a0000000000000000000000000000030';
  assert.equal(getDefaultStatusInfo()[compactId].remark, 'On leave');
  assert.equal(getDefaultStatusInfo()[compactId].statusId, compactId);
});
