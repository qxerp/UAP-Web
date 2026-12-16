const identityKeys = ['recordId', 'rowId', 'rowid', 'sid', 'id', 'tempRowId'];
const metadataKeys = identityKeys.concat(['_id', 'createTime', 'updateTime', 'createBy', 'updateBy', 'index', 'rowIndex']);

function parse(value) {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch (error) {
    return value;
  }
}

export function parseSubtableAuditRows(value) {
  let rows = parse(value);
  if (rows && !Array.isArray(rows) && typeof rows === 'object') rows = parse(rows.rows);
  if (!Array.isArray(rows)) return [];
  return rows.map(item => {
    const row = parse(item);
    if (Array.isArray(row)) {
      return row.reduce((result, field) => {
        if (field && field.controlId) result[field.controlId] = field.value;
        return result;
      }, {});
    }
    return row && typeof row === 'object' ? row : { rowid: row };
  });
}

function rowId(row) {
  return identityKeys.map(key => row[key]).find(value => value !== undefined && value !== null && value !== '');
}

function stableId(row) {
  const id = rowId(row);
  return id && !/^(temp-|inline-)/.test(String(id)) ? String(id) : '';
}

function canonical(value) {
  const parsed = parse(value);
  if (parsed === null || parsed === undefined || parsed === '' || (Array.isArray(parsed) && !parsed.length)) return null;
  if (Array.isArray(parsed)) return parsed.map(canonical);
  if (typeof parsed === 'object') {
    return Object.keys(parsed).sort().reduce((result, key) => {
      result[key] = canonical(parsed[key]);
      return result;
    }, {});
  }
  return parsed;
}

// ID-only relationship snapshots contain no evidence of business-field edits.
function hasBusinessSnapshot(row) {
  return Object.keys(row).some(key => !metadataKeys.includes(key));
}

function content(row, fieldRefs) {
  const keys = (fieldRefs && fieldRefs.length ? fieldRefs : Object.keys(row)).filter(key => !metadataKeys.includes(key));
  return JSON.stringify(keys.sort().reduce((result, key) => {
    const value = canonical(row[key]);
    if (value !== null) result[key] = value;
    return result;
  }, {}));
}

export function diffSubtableAudit(oldValue, newValue, fieldRefs) {
  const oldRows = parseSubtableAuditRows(oldValue);
  const newRows = parseSubtableAuditRows(newValue);
  const remaining = new Set(oldRows.map((row, index) => index));
  const add = [];
  const update = [];
  newRows.forEach(row => {
    const id = stableId(row);
    let match = Array.from(remaining).find(index => id && stableId(oldRows[index]) === id);
    // Legacy inline snapshots have temporary IDs. Match their unchanged
    // business content once; do not count reordering or assigned IDs as edits.
    if (match === undefined) {
      match = Array.from(remaining).find(index =>
        (!id || !stableId(oldRows[index])) && content(row, fieldRefs) === content(oldRows[index], fieldRefs),
      );
    }
    if (match === undefined) {
      add.push(row);
    } else {
      remaining.delete(match);
      if (hasBusinessSnapshot(row) && hasBusinessSnapshot(oldRows[match]) && content(row, fieldRefs) !== content(oldRows[match], fieldRefs)) {
        update.push({ ...row, oldValue: oldRows[match], newValue: row });
      }
    }
  });
  return { add, update, remove: Array.from(remaining).map(index => oldRows[index]) };
}

export function subtableAuditValueList(value) {
  if (value === null || value === undefined || value === '') return [];
  const parsed = typeof value === 'string' && value.startsWith('[') ? parse(value) : null;
  return Array.isArray(parsed) ? parsed : [value];
}

export function subtableAuditCell(control, item) {
  let value = item;
  if (typeof item === 'number' || typeof item === 'boolean') {
    value = String(item);
  } else if (typeof item !== 'string') {
    value = JSON.stringify([item]);
  }
  return {
    ...control,
    value,
    value2: [42, 11, 10].includes(control.type) ? item : [item],
  };
}
