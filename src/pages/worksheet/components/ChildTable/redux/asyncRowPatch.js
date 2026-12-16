/**
 * Build the sparse patch for an asynchronously calculated child-table cell.
 *
 * Async calculations may finish after a newer edit has already reached the
 * Redux row. Sending the whole calculated row would restore stale values and
 * can clear a relation record selected just before the callback completed.
 */
export function buildAsyncRowPatch(calculatedRow = {}, controlId, changedControlIds = [], baselineRow = {}) {
  const effectiveControlIds = Array.from(new Set([controlId].concat(changedControlIds).filter(Boolean))).filter(
    id =>
      Object.prototype.hasOwnProperty.call(calculatedRow, id) &&
      (!Object.prototype.hasOwnProperty.call(baselineRow, id) || calculatedRow[id] !== baselineRow[id]),
  );
  return effectiveControlIds.reduce((patch, id) => {
    if (Object.prototype.hasOwnProperty.call(calculatedRow, id)) {
      patch[id] = calculatedRow[id];
    }
    return patch;
  }, {});
}
