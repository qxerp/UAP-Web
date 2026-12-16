// Form option values use a JSON array of option keys. Older records can
// contain {key, value} objects; only the explicit key is a selection ID.
export const parseOptionValue = value => {
  const optionKeys = items =>
    items
      .map(item => {
        if (typeof item === 'string') return item;
        if (item && typeof item.key === 'string' && item.key.trim()) return item.key;
      })
      .filter(item => typeof item === 'string');
  if (Array.isArray(value)) return optionKeys(value);
  if (value === null || value === undefined || value === '') return [];
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return optionKeys(parsed);
    return typeof parsed === 'string' ? [parsed] : null;
  } catch (error) {
    return [value];
  }
};

export const formatOptionValueForSubmit = value => {
  const options = parseOptionValue(value);
  return JSON.stringify(
    (options || []).filter(item => typeof item === 'string').map(item =>
      item.indexOf('add_') === 0 ? JSON.stringify({ color: '#2196f3', value: item.slice(4) }) : item,
    ),
  );
};

const activeOptions = control => (Array.isArray(control.options) ? control.options : []).filter(option => !option.isDeleted);

// An option ID is scoped to its option set. Equal labels in independent sets
// are compatible defaults, but are never interchangeable stored IDs.
export const isSameOptionSource = (source = {}, target = {}) => {
  if (source.dataSource || target.dataSource) return !!source.dataSource && source.dataSource === target.dataSource;
  const signature = control => activeOptions(control).map(option => JSON.stringify([option.key, option.value])).sort().join('|');
  const value = signature(source);
  return !!value && value === signature(target);
};

export const canMatchOptionSource = (source = {}, target = {}) => {
  if (![9, 10, 11].includes(source.type) || ![9, 10, 11].includes(target.type)) return false;
  if (isSameOptionSource(source, target)) return true;
  return activeOptions(source).some(option =>
    activeOptions(target).filter(item => item.value === option.value && item.key !== 'other').length === 1,
  );
};

export const mapOptionDefaultValue = (source = {}, target = {}, value) => {
  const sourceOptions = activeOptions(source);
  const targetOptions = activeOptions(target);
  const sameSet = isSameOptionSource(source, target);
  const result = [];
  (parseOptionValue(value) || []).forEach(key => {
    if (typeof key !== 'string') return;
    let targetKey;
    if (key.indexOf('other:') === 0 && targetOptions.some(option => option.key === 'other')) {
      targetKey = key;
    } else {
      const sourceOption = sourceOptions.find(option => option.key === key);
      if (sameSet && targetOptions.some(option => option.key === key)) {
        targetKey = key;
      } else if (sameSet && source.dataSource && !Array.isArray(target.options) &&
        (!Array.isArray(source.options) || sourceOption)) {
        targetKey = key;
      } else if (sourceOption) {
        const exact = targetOptions.find(option => option.key === key && option.value === sourceOption.value);
        const matches = targetOptions.filter(option => option.value === sourceOption.value && option.key !== 'other');
        targetKey = exact ? exact.key : matches.length === 1 ? matches[0].key : undefined;
      }
    }
    if (targetKey && !result.includes(targetKey)) result.push(targetKey);
  });
  return JSON.stringify(target.type === 10 ? result : result.slice(0, 1));
};
