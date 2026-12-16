const locale = {
  lang: {
    today: '今天',
    clear: '清除',
    ok: '确认',
    tomorrow: '明天',
    timepicker: '时间',
    dateTimeFormat: 'YYYY年MM月DD日 HH:mm',
    dateFormat: 'YYYY年MM月DD日',
    begin: '开始',
    end: '结束',
  },
};

// Keep existing locales unchanged while localizing the legacy calendar for new languages.
const labels = { today: '今天', clear: '清除', ok: '确认', tomorrow: '明天', timepicker: '时间', begin: '开始', end: '结束' };
const useNewLocale = () => typeof getCookie === 'function' && ['vi', 'ms'].includes(getCookie('i18n_langtag'));
Object.keys(labels).forEach(key => {
  Object.defineProperty(locale.lang, key, {
    enumerable: true,
    get: () => (useNewLocale() ? _l(labels[key]) : labels[key]),
  });
});
Object.entries({ dateTimeFormat: 'YYYY-MM-DD HH:mm', dateFormat: 'YYYY-MM-DD' }).forEach(([key, format]) => {
  const original = locale.lang[key];
  Object.defineProperty(locale.lang, key, { enumerable: true, get: () => (useNewLocale() ? format : original) });
});

export default locale;
