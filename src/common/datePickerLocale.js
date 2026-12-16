import zh_CN from 'antd/es/date-picker/locale/zh_CN';
import zh_TW from 'antd/es/date-picker/locale/zh_TW';
import en_US from 'antd/es/date-picker/locale/en_US';
import ja_JP from 'antd/es/date-picker/locale/ja_JP';
import ko_KR from 'antd/es/date-picker/locale/ko_KR';
import vi_VN from 'antd/es/date-picker/locale/vi_VN';
import ms_MY from 'antd/es/date-picker/locale/ms_MY';

const locales = { 'zh-Hans': zh_CN, 'zh-Hant': zh_TW, en: en_US, ja: ja_JP, ko: ko_KR, vi: vi_VN, ms: ms_MY };
const codes = ['zh-Hans', 'en', 'ja', 'zh-Hant', 'ko', 'vi', 'ms'];

export default function getDatePickerLocale(lang) {
  return locales[typeof lang === 'number' ? codes[lang] : lang] || zh_CN;
}
