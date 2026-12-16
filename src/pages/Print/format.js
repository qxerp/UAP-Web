import moment from 'moment';

export const formatOperationTime = value => {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const text = String(value);
  const date = /^\d+$/.test(text)
    ? moment(Number(value))
    : moment(value, [moment.ISO_8601, 'YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm'], true);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm:ss') : text;
};
