export const GROUP_OPEN_OPTIONS = [
  { value: '1', text: _l('展开第一个') },
  { value: '2', text: _l('展开全部') },
  { value: '3', text: _l('收起全部') },
];

export const GROUP_FIELD_TYPES = [9, 10, 11, 28, 26, 27, 48, 29];

export function canSetGroup(control = {}, worksheetId = '') {
  const dataType = control.type === 30 ? control.sourceControlType : control.type;
  if (!GROUP_FIELD_TYPES.includes(dataType) && !GROUP_FIELD_TYPES.includes(control.type)) {
    return false;
  }
  if (control.type === 29 && (control.enumDefault === 2 || worksheetId === control.dataSource)) {
    return false;
  }
  if (control.type === 30 && String(control.strDefault || '').charAt(0) === '1') {
    return false;
  }
  return true;
}
