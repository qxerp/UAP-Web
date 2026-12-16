const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
const roles = [
  { roleId: 'a', roleType: 100, name: '管理员' },
  { roleId: 'b', roleType: 2, name: '运营者' },
  { roleId: 'c', roleType: 1, name: '开发者' },
  { roleId: 'd', roleType: 0, permissionWay: 50, name: '成员' },
  { roleId: 'e', roleType: 0, permissionWay: 20, name: '只读' },
];
function load(locale) {
  const context = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'locale', locale, 'mdTranslation.js'), 'utf8'), context);
  const module = { exports: {} };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(path.join(root, 'src/pages/Role/roleName.js'), 'utf8'), { format: 'cjs' }).code, {
    module, exports: module.exports, _l: key => context.translations[key] || key,
  });
  return { ...module.exports, translations: context.translations };
}
for (const locale of ['en', 'ja', 'ko', 'vi', 'ms', 'zh-Hant']) {
  test(`default roles use ${locale} translations without changing saved names`, () => {
    const { getRoleDisplayName, translations } = load(locale);
    const before = JSON.stringify(roles);
    for (const role of roles) {
      assert(translations[role.name], `${locale} missing ${role.name}`);
      assert.equal(getRoleDisplayName(role), translations[role.name]);
    }
    assert.equal(JSON.stringify(roles), before);
    assert.equal(getRoleDisplayName({ name: '财务管理员', roleType: 100 }), '财务管理员');
    assert.equal(getRoleDisplayName({ name: '管理员', roleType: 0, permissionWay: 0 }), '管理员');
    assert.equal(getRoleDisplayName({ name: '成员', roleType: 0, permissionWay: 0 }), '成员');
    assert.equal(getRoleDisplayName({ name: '只读', roleType: 3 }), '只读');
  });
}
test('role searches and member columns share the translated display name', () => {
  const { roleMatchesSearch, getMemberRoleDisplayNames, getRoleDisplayName } = load('en');
  assert(roleMatchesSearch(roles[0], 'admin'));
  assert(roleMatchesSearch(roles[0], '管理员'));
  assert(!roleMatchesSearch(roles[1], 'admin'));
  assert.equal(getMemberRoleDisplayNames(['管理员', '财务'], roles).join(';'), 'Administrator;财务');
  assert.equal(getMemberRoleDisplayNames(['管理员'], [...roles, { name: '管理员', roleType: 0 }]).join(';'), '管理员');
  assert.equal(getRoleDisplayName({ name: '成员', roleTypeId: 0, permissionWayId: 50 }), 'Members');
});

test('both user and permission sidebars render translated labels and tooltips', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const names = load('en');
  for (const file of ['AppRoleCon/UserCon/RoleNav/ItemCon.jsx', 'component/RolePermissions/ItemCon.jsx']) {
    const module = { exports: {} };
    vm.runInNewContext(esbuild.transformSync(fs.readFileSync(path.join(root, 'src/pages/Role', file), 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
      module, exports: module.exports, _l: key => names.translations[key] || key,
      require: id => {
        if (id === 'src/pages/Role/roleName') return names;
        if (id === 'src/pages/Role/config.js') return { sysRoleType: [100, 1, 2], ICON_ROLE_TYPE: {} };
        if (id === 'src/pages/worksheet/constants/enum') return { APP_ROLE_TYPE: {} };
        if (id === 'src/router/navigateTo') return {};
        if (id === 'src/pages/Role/PortalCon/components/DropOption') return () => null;
        if (id === 'react-sortable-hoc') return { SortableHandle: component => component };
        if (id === 'ming-ui') return { Icon: () => null, Tooltip: props => props.children, Dialog: {} };
        return require(id);
      },
    });
    for (const role of roles) {
      const html = renderToStaticMarkup(React.createElement(module.exports.default, {
        data: role, item: role, selectDebugRole: [], appDetail: {}, dataList: [],
      }));
      assert(html.includes(names.getRoleDisplayName(role)), file + ' missing ' + role.name);
      assert(!html.includes(role.name), file + ' contains untranslated ' + role.name);
    }
  }
});
