const config = [
  {
    key: 'zh-Hans',
    value: '简体中文',
    languageTeam: 'Chinese Simplified',
    language: 'zh_CN',
    path: '/staticfiles/lang/zh-Hans/mdTranslation.js',
    code: 0,
  },
  {
    key: 'zh-Hant',
    value: '繁體中文',
    languageTeam: 'Chinese Traditional',
    language: 'zh_TW',
    path: '/staticfiles/lang/zh-Hant/mdTranslation.js',
    code: 3,
  },
  {
    key: 'en',
    value: 'English',
    languageTeam: 'English',
    language: 'en_US',
    path: '/staticfiles/lang/en/mdTranslation.js',
    code: 1,
  },
  {
    key: 'ja',
    value: '日本語',
    languageTeam: 'Japanese',
    language: 'ja',
    path: '/staticfiles/lang/ja/mdTranslation.js',
    code: 2,
  },
  {
    key: 'ko',
    value: '한국어',
    languageTeam: 'Korean',
    language: 'ko',
    path: '/staticfiles/lang/ko/mdTranslation.js',
    code: 4,
  },
  {
    key: 'vi',
    value: 'Tiếng Việt',
    languageTeam: 'Vietnamese',
    language: 'vi_VN',
    path: '/staticfiles/lang/vi/mdTranslation.js',
    code: 5,
  },
  {
    key: 'ms',
    value: 'Bahasa Melayu',
    languageTeam: 'Malay',
    language: 'ms_MY',
    path: '/staticfiles/lang/ms/mdTranslation.js',
    code: 6,
  },
];

// key => lang code (匹配 antd DatePicker locale)
// 无参时返回当前用户语言的 code
export const getCurrentLangCode = key => {
  if (key) {
    const item = config.find(c => c.key === key);
    return item ? item.code : 0;
  }
  const lang = (window.md && window.md.global && window.md.global.Account && (window.md.global.Account.language || window.md.global.Account.lang)) || 'zh-Hans';
  const item = config.find(c => c.key === lang);
  return item ? item.code : 0;
};

export default config;
