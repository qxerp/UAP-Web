import _ from 'lodash';
import { getRgbaByColor } from 'src/pages/widgetConfig/util';
import { generate } from '@ant-design/colors';

export const getGreetingText = () => {
  const hours = new Date().getHours();
  switch (true) {
    case hours < 6:
      return _l('凌晨好');
    case hours < 12:
      return _l('上午好');
    case hours < 18:
      return _l('下午好');
    default:
      return _l('晚上好');
  }
};

export const getAppOrItemColor = (appItem, isItem) => {
  const iconColor = appItem.iconColor || '#2196f3';
  const navColor = appItem.navColor || iconColor;
  const black = '#1b2025' === navColor;
  const light = [appItem.lightColor, '#ffffff', '#f5f6f7'].includes(navColor);

  const appBgColor = light ? appItem.lightColor : navColor || iconColor;
  const appIconColor = black || light ? iconColor : '#fff';
  const itemIconColor = black || light ? iconColor : appBgColor;
  return {
    bg: isItem ? getRgbaByColor(itemIconColor, '0.08') : appBgColor,
    iconColor: isItem ? itemIconColor : appIconColor,
  };
};

export const themeColors = [
  '#2196F3',
  '#0055F2',
  '#732ED1',
  '#1EBCD5',
  '#4CAF50',
  '#FF0000',
  '#EB2F96',
  '#FD982E',
  '#FADB14',
];

export const getDashboardColor = color => {
  //默认主题
  if (!color || !_.includes(themeColors, color)) {
    return {
      bgColor: '#f1f5fa',
      themeColor: '#2196f3',
      activeColor: getRgbaByColor('#2196f3', '0.1'),
      hoverColor: getRgbaByColor('#2196f3', '0.16'),
    };
  }

  return {
    bgColor: color !== '#2196F3' ? generate(color)[0] : '#f1f5fa',
    themeColor: color,
    activeColor: getRgbaByColor(color, '0.1'),
    hoverColor: getRgbaByColor(color, '0.16'),
  };
};

export const coverUrls = [
  'ProjectLogo/bulletin_1.jpg',
  'ProjectLogo/bulletin_2.jpg',
  'ProjectLogo/bulletin_3.jpg',
  'ProjectLogo/bulletin_4.jpg',
  'ProjectLogo/bulletin_5.jpg',
  'ProjectLogo/bulletin_6.jpg',
  'ProjectLogo/bulletin_7.jpg',
  'ProjectLogo/bulletin_8.jpg',
];

const joinPath = (host = '', path = '') => {
  if (!host) return path;
  if (!path) return host;

  return `${host.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
};

export const getFileStoreKey = file => {
  if (!file) return '';

  const key = String(file.key || '').trim();
  if (key) return key;

  const filePath = String(file.filePath || '').trim();
  const fileName = String(file.fileName || '').trim();
  const fileExt = String(file.fileExt || '').trim();

  return `${filePath}${fileName}${fileExt}`;
};

export const getFileStoreUrl = (file, defaultHost) => {
  const value = String(typeof file === 'string' ? file : '').trim();

  if (value) {
    if (/^(https?:)?\/\//.test(value) || value.indexOf('/') === 0 || value.indexOf('data:') === 0) {
      return value;
    }

    return joinPath(defaultHost || md.global.FileStoreConfig.pictureHost, value);
  }

  const serverName = String((file || {}).serverName || '').trim();
  const key = getFileStoreKey(file);
  const url = String((file || {}).url || '').trim();

  if (/^(https?:)?\/\//.test(key) || key.indexOf('/') === 0 || key.indexOf('data:') === 0) return key;
  if (serverName && key) return joinPath(serverName, key);
  if (url) return getFileStoreUrl(url, defaultHost);
  if (key) return joinPath(defaultHost || md.global.FileStoreConfig.pictureHost, key);

  return '';
};

export const getBulletinImageUrl = item => {
  return getFileStoreUrl(item, md.global.FileStoreConfig.pictureHost);
};

export const getProjectLogoUrl = logo => {
  const value = String(logo || 'emptylogo.png').trim();

  if (/^(https?:)?\/\//.test(value) || value.indexOf('/') === 0 || value.indexOf('data:') === 0) {
    return `${value}${value.indexOf('?') > -1 ? '&' : '?'}imageView2/2/h/200/q/90`;
  }

  const key = value.indexOf('ProjectLogo/') === 0 ? value : `ProjectLogo/${value}`;
  return `${joinPath(md.global.FileStoreConfig.pictureHost, key)}?imageView2/2/h/200/q/90`;
};
