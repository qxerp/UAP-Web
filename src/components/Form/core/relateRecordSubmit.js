export function formatRelateRecordForSubmit(item = {}, needSourceValue) {
  const sourceRow = item.row || {};
  return {
    name: item.name,
    sid: item.sid || item.rowid || item.rowId || sourceRow.rowid || sourceRow.rowId,
    sourcevalue: needSourceValue && item.sourcevalue,
  };
}

export function isPersistableRelateRecordId(id = '') {
  const value = String(id).trim().toLowerCase();
  return !!value && !/^(temp|default|public-temp|deleterowids)/.test(value);
}
