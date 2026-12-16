const omit = (value, keys) => Object.keys(value || {}).reduce((out, key) => {
  if (!keys.includes(key)) out[key] = value[key];
  return out;
}, {});

// Keep the permission matrix intact, including explicit false values. Only
// read-side metadata and separately-managed memberships are removed.
export function compactRolePermissionPayload(role) {
  const out = omit(role, ['id', 'createTime', 'updateTime', 'deleted', 'users', 'userIds', 'departments',
    'departmentTrees', 'jobs', 'projectOrganizes', 'optionalControls']);
  if (Array.isArray(out.sheets)) {
    out.sheets = out.sheets.map(sheet => {
      const result = omit(sheet, ['sheetName', 'iconUrl', 'controls', 'userFileds']);
      if (Array.isArray(result.views)) result.views = result.views.map(view => omit(view, ['viewName', 'type']));
      if (Array.isArray(result.fields)) result.fields = result.fields.map(field => omit(field, ['fieldName', 'type', 'sectionId']));
      return result;
    });
  }
  return out;
}
