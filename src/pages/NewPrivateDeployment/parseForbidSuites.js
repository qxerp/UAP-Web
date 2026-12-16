// HAP stores collaboration-suite switches as a pipe-separated string ("1|2|4").
// Bootstrap and GetGlobalMeta have historically returned "", [], or a boolean
// (ParseBool("1") === true). Normalize all of those before .split / .includes.
export function parseForbidSuiteIds(value) {
  if (value == null || typeof value === 'boolean') {
    return [];
  }
  const raw = Array.isArray(value) ? value : String(value).split('|');
  const ids = [];
  const seen = {};
  raw.forEach(item => {
    const id = String(item).trim();
    if (!id || id === '5' || seen[id]) {
      return;
    }
    seen[id] = true;
    ids.push(id);
  });
  return ids;
}
