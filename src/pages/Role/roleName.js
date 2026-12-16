// Localize only canonical built-in names. Keep editable/persisted names intact.
export function getRoleDisplayName(role = {}) {
  const name = role.name || '';
  const roleType = Number(role.roleType === undefined ? role.roleTypeId : role.roleType);
  const permissionWay = Number(role.permissionWay === undefined ? role.permissionWayId : role.permissionWay);
  if (roleType === 100 && name === '管理员') return _l('管理员');
  if (roleType === 2 && name === '运营者') return _l('运营者');
  if (roleType === 1 && name === '开发者') return _l('开发者');
  if (roleType === 0 && permissionWay === 50 && name === '成员') return _l('成员');
  if (roleType === 0 && permissionWay === 20 && name === '只读') return _l('只读');
  return name;
}

export function roleMatchesSearch(role, keyword = '') {
  const query = keyword.toLocaleLowerCase();
  return [role.name || '', getRoleDisplayName(role)].some(name => name.toLocaleLowerCase().includes(query));
}

// Some member endpoints expose role names without IDs. Do not guess when a
// custom role shares a name with a built-in role.
export function getMemberRoleDisplayNames(names = [], roles = []) {
  return names.map(name => {
    const matches = roles.filter(role => role.name === name);
    return matches.length === 1 ? getRoleDisplayName(matches[0]) : name;
  });
}
