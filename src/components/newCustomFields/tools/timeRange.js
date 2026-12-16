const clockMinutes = value => {
  const parts = typeof value === 'string' && /^(\d{1,2}):(\d{1,2})(?::([0-5]\d))?$/.exec(value.trim());
  if (!parts) return NaN;
  const [, hours, minutes, seconds] = parts;
  if (+hours > 24 || +minutes > 59 || (+hours === 24 && (+minutes || +seconds))) return NaN;
  return +hours * 60 + +minutes;
};

export const compareWithTime = (start, end, type) => {
  const startTime = clockMinutes(start);
  const endTime = clockMinutes(end);
  switch (type) {
    case 'isBefore':
      return startTime < endTime;
    case 'isSameAndBefore':
      return startTime <= endTime;
    case 'isAfter':
      return startTime > endTime;
    case 'isSameAndAfter':
      return startTime >= endTime;
    default:
      return false;
  }
};

export const parseAllowedTimeRange = value => {
  if (typeof value !== 'string') return null;
  const bounds = value.split('-').map(part => part.trim());
  if (
    bounds.length !== 2 ||
    !bounds.every(part => /^\d{1,2}:\d{1,2}$/.test(part)) ||
    !compareWithTime(bounds[0], bounds[1], 'isBefore')
  ) {
    return null;
  }
  return bounds.map(part => part.split(':').map(unit => unit.padStart(2, '0')).join(':'));
};
