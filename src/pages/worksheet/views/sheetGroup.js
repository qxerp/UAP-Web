import _ from 'lodash';
import renderCellText from 'worksheet/components/CellControls/renderText';

const MAX_GROUPS = 50;

export function getGroupControlId(view) {
  const setting = safeParse(_.get(view, 'advancedSetting.groupsetting'), 'array');
  return _.get(setting, '[0].controlId') || '';
}

function groupSetting(view) {
  return _.get(safeParse(_.get(view, 'advancedSetting.groupsetting'), 'array'), '[0]') || {};
}

function parsedValue(value) {
  if (value == null || value === '') return [];
  const parsed = safeParse(value, 'array');
  return Array.isArray(parsed) ? parsed : [];
}

function groupKey(row, control) {
  const value = row[control.controlId];
  if (value == null || value === '' || value === '[]') return '-1';
  const type = control.type === 30 ? control.sourceControlType : control.type;
  if ([9, 10, 11].includes(type)) {
    const first = parsedValue(value)[0];
    const key = first && typeof first === 'object' ? first.key : first;
    return key == null || key === '' ? '-1' : String(key);
  }
  if (type === 29) {
    const list = parsedValue(value);
    const first = list[0] || {};
    return first.sid || first.rowid || first.rowId ? String(first.sid || first.rowid || first.rowId) : '-1';
  }
  if ([26, 27, 48].includes(type)) {
    const list = parsedValue(value);
    const first = list[0] || {};
    const id = first.accountId || first.departmentId || first.organizeId || first.id;
    return id ? String(id) : '-1';
  }
  if (type === 28) {
    return String(value);
  }
  return String(value);
}

function groupName(control, key, row, emptyName) {
  if (key === '-1') return emptyName || _l('未分组');
  const type = control.type === 30 ? control.sourceControlType : control.type;
  if ([9, 10, 11].includes(type)) {
    const option = _.find(control.options || [], item => String(item.key) === String(key));
    return option ? option.value : key;
  }
  // Relation cells may export raw JSON (showtype=2). Group headers need the
  // title of the grouped record, independently of the cell display mode.
  if (type === 29) {
    const record = parsedValue(row[control.controlId]).find(item =>
      String(item.sid || item.rowid || item.rowId || '') === String(key),
    );
    return _.get(record, 'name') || _.get(record, 'title') || _l('未命名');
  }
  const text = renderCellText({ ...control, value: row[control.controlId] });
  return text || key;
}

export function defaultGroupFolded(index, mode) {
  if (mode === '3') return true;
  if (mode === '1') return index !== 0;
  return false;
}

export function buildSheetGroups(rows = [], view = {}, controls = []) {
  const controlId = getGroupControlId(view);
  if (!controlId) return null;
  const control = _.find(controls, { controlId });
  if (!control) return null;
  const showEmpty = _.get(view, 'advancedSetting.groupempty') === '1';
  const showAllOptions = _.get(view, 'advancedSetting.groupshow', '0') === '0';
  const groupType = control.type === 30 ? control.sourceControlType : control.type;
  const ascending = groupSetting(view).isAsc !== false;
  const buckets = new Map();
  if (showAllOptions && [9, 10, 11].includes(groupType)) {
    (control.options || []).forEach(option => {
      if (!option.isDeleted && option.key != null) buckets.set(String(option.key), []);
    });
  }
  rows.forEach(row => {
    if (!row || !row.rowid) return;
    const key = groupKey(row, control);
    if (key === '-1' && !showEmpty) return;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(row);
  });
  const emptyName = _.get(view, 'advancedSetting.groupemptyname');
  let groups = Array.from(buckets.entries()).map(([key, list]) => ({
    key,
    name: groupName(control, key, list[0], emptyName),
    rows: list,
  }));
  groups.sort((left, right) => {
    if (left.key === '-1') return 1;
    if (right.key === '-1') return -1;
    if ([9, 10, 11].includes(groupType)) {
      const options = control.options || [];
      const leftIndex = options.findIndex(item => String(item.key) === String(left.key));
      const rightIndex = options.findIndex(item => String(item.key) === String(right.key));
      if (leftIndex >= 0 && rightIndex >= 0) {
        return ascending ? leftIndex - rightIndex : rightIndex - leftIndex;
      }
    }
    return ascending
      ? String(left.name).localeCompare(String(right.name), 'zh')
      : String(right.name).localeCompare(String(left.name), 'zh');
  });
  groups = groups.slice(0, MAX_GROUPS);
  return groups;
}

export function flattenSheetGroups(groups, folded) {
  const rows = [];
  groups.forEach(group => {
    const isFolded = !!folded[group.key];
    rows.push({
      rowid: `group:${group.key}`,
      __groupHeader: true,
      __groupKey: group.key,
      __groupName: group.name,
      __groupCount: group.rows.length,
      __groupFolded: isFolded,
    });
    if (!isFolded) {
      rows.push(...group.rows);
    }
  });
  return rows;
}
