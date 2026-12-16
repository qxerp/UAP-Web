// Subtable values can be a legacy count, serialized rows, or an edit/reset envelope.
export const getSubtableCount = value => {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? Math.floor(value) : undefined;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return 0;
    if (/^\d+$/.test(text)) return getSubtableCount(Number(text));
    try {
      const parsed = JSON.parse(text);
      return Array.isArray(parsed) ? parsed.length : undefined;
    } catch (error) {
      return undefined;
    }
  }
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === 'object') return getSubtableCount(value.num);
  return undefined;
};
