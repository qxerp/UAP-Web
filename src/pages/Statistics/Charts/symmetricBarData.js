export const LEFT_VALUE_KEY = '__qxerp_left_value';
export const RIGHT_VALUE_KEY = '__qxerp_right_value';

// Keep source field IDs in report metadata; chart values have distinct side keys.
export const mergeSymmetricBarData = (data, contrastData, rightFirst = false) => {
  const left = new Map(data.map(item => [item.originalId, item]));
  const right = new Map(contrastData.map(item => [item.originalId, item]));
  const ordered = rightFirst ? [...right.keys(), ...left.keys()] : [...left.keys(), ...right.keys()];
  return [...new Set(ordered)].map(originalId => {
    const item = left.get(originalId);
    const target = right.get(originalId);
    return {
      originalId,
      name: (item || target).name,
      [LEFT_VALUE_KEY]: item ? item.value : 0,
      [RIGHT_VALUE_KEY]: target ? target.value : 0,
    };
  });
};
