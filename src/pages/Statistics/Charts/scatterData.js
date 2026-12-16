import { chartPointMatch } from './chartPointMatch';

export const SCATTER_SPLIT_KEY = '__qxerp_scatter_group';

// Preserve every category and keep split values attached to their own points.
export const formatScatterData = (series, splitId) => {
  if (splitId) {
    return series.flatMap(group => (group.value || []).map(point => ({
      name: point.x,
      originalId: point.originalX === undefined ? point.x : point.originalX,
      [SCATTER_SPLIT_KEY]: group.originalKey === undefined ? group.key : group.originalKey,
      ...(point.m || {}),
    })));
  }
  const points = new Map();
  series.forEach(group => {
    (group.value || []).forEach(point => {
      const identity = point.originalX === undefined ? point.x : point.originalX;
      if (!points.has(identity)) points.set(identity, { name: point.x, originalId: identity });
      points.get(identity)[group.c_id] = point.v;
    });
  });
  return [...points.values()];
};

export const scatterPointMatch = (point, dimension, split, isNumberField) => chartPointMatch([
  [dimension, point.originalId],
  [split, point[SCATTER_SPLIT_KEY]],
], isNumberField);
