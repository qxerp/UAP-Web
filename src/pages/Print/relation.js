const displayValue = value => {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'object') return value.value || value.name || value.title || '';
  return String(value);
};

export const getRelationDisplayValue = (value, relationControls = []) => {
  let records = value;
  if (typeof value === 'string') {
    try {
      records = JSON.parse(value);
    } catch (error) {
      return value;
    }
  }
  if (!Array.isArray(records)) return value;
  const titleControl = relationControls.find(control => control.attribute === 1) || {};
  const names = records
    .map(record => {
      const titleValue = titleControl.controlId ? record[titleControl.controlId] : undefined;
      return displayValue(titleValue) || displayValue(record.name) || displayValue(record.title) || displayValue(record.value);
    })
    .filter(Boolean);
  return names.length > 0 ? names.join(', ') : value;
};

// Some legacy print templates omit relationControls while retaining the
// relation-record JSON payload. Only normalize this recognizable shape.
export const getRelationDisplayValueWithoutMetadata = value => {
  let records = value;
  if (typeof value === 'string') {
    try {
      records = JSON.parse(value);
    } catch (error) {
      return value;
    }
  }
  if (!Array.isArray(records) || records.length === 0 || !records.every(record => record && typeof record === 'object')) {
    return value;
  }
  const hasRelationShape = records.every(record => record.name !== undefined || record.title !== undefined || record.sid !== undefined);
  if (!hasRelationShape) return value;
  const names = records.map(record => displayValue(record.name) || displayValue(record.title) || displayValue(record.value)).filter(Boolean);
  return names.length > 0 ? names.join(', ') : value;
};

export const isRelationTableForPrint = control => (
  control.type === 34 ||
  ([29, 51].includes(control.type) && ['2', '5', '6'].includes((control.advancedSetting || {}).showtype))
);
