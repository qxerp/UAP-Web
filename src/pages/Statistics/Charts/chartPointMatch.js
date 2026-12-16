// Native reports may retain cid; newly compiled reports use controlId.
export const chartPointMatch = (entries, isNumberField) => {
  const match = {};
  entries.forEach(([axis, rawValue]) => {
    const id = axis.cid || axis.controlId;
    if (!id || rawValue === undefined) return;
    const number = Number(rawValue);
    match[id] = isNumberField(axis.controlType) && rawValue !== '' && rawValue !== null && Number.isFinite(number) ? number : rawValue;
  });
  return match;
};
