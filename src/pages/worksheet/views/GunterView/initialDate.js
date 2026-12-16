import moment from 'moment';

export function getGunterInitialDate(rows, periods, unit) {
  if (!periods.length) return;
  const first = moment(periods[0].time).startOf('day');
  const last = moment(periods[periods.length - 1].time).endOf(unit);
  let earliest;

  for (const { startTime, endTime } of rows) {
    if (!startTime || !endTime) continue;
    const start = moment(startTime);
    const end = moment(endTime);
    if (!start.isValid() || !end.isValid() || end.isBefore(start)) continue;
    if (!start.isAfter(last) && !end.isBefore(first)) return;
    if (!earliest || start.isBefore(earliest)) earliest = start;
  }
  return earliest && earliest.format('YYYY-MM-DD');
}
