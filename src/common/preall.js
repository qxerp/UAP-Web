import React from 'react';
import { isHelpHidden } from './helpSettings';
import qs from 'query-string';
import global from 'src/api/global';
import { redirect } from 'src/router/navigateTo';
import { LoadDiv } from 'ming-ui';
import { getPssId, setPssId, removePssId } from 'src/util/pssId';
import renderLogout from 'src/pages/chat/components/Logout';
import _ from 'lodash';
import moment from 'moment';
import accountSetting from 'src/api/accountSetting';
import { applyDeploymentPaths } from 'src/util/deploymentConfig';
import { checkLogin } from 'src/util/sso';
import { getSuposLoginUrl, loginSuposDashboard, shouldRedirectToSuposLogin } from 'src/util/supos';

function getMomentLocale(lang) {
  if (lang === 'en') {
    return 'en';
  } else if (lang === 'zh-Hant') {
    return 'zh-tw';
  } else if (['ja', 'ko', 'vi', 'ms'].includes(lang)) {
    return lang;
  } else {
    return 'zh-cn';
  }
}

/** 存储分发类入口 状态 和 分享id */
function parseShareId() {
  window.shareState = {};
  if (/\/public\/print/.test(location.pathname)) {
    window.shareState.isPublicPrint = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/print\/(\w{24})/) || '')[1];
  }
  if (/\/public\/query/.test(location.pathname)) {
    window.shareState.isPublicQuery = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/query\/(\w{24})/) || '')[1];
  }
  if (/\/public\/form/.test(location.pathname)) {
    window.shareState.isPublicForm = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/form\/(\w{32})/) || '')[1];
  }
  if (/\/worksheet\/form\/preview/.test(location.pathname)) {
    window.shareState.isPublicFormPreview = true;
  }
  if (/\/public\/view/.test(location.pathname)) {
    window.shareState.isPublicView = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/view\/(\w{24})/) || '')[1];
  }
  if (/\/public\/record/.test(location.pathname)) {
    window.shareState.isPublicRecord = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/record\/(\w{24})/) || '')[1];
  }
  if (/\/public\/workflow/.test(location.pathname)) {
    window.shareState.isPublicWorkflowRecord = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/workflow\/(\w{24})/) || '')[1];
  }
  if (/\/public\/page/.test(location.pathname)) {
    window.shareState.isPublicPage = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/page\/(\w{24})/) || '')[1];
  }
  if (/\/public\/chart/.test(location.pathname)) {
    window.shareState.isPublicChart = true;
    window.shareState.shareId = (location.pathname.match(/.*\/public\/chart\/(\w{24})/) || '')[1];
  }
}

function clearLocalStorage() {
  try {
    Object.keys(localStorage)
      .map(key => ({ key, size: Math.floor(new Blob([localStorage[key]]).size / 1024) }))
      .filter(
        item =>
          (item.size > 200 || item.key.startsWith('_AMap_')) &&
          !item.key.startsWith('cacheDraft_') &&
          !item.key.startsWith('cacheFieldData_') &&
          !item.key.startsWith('PREVIEW_'),
      )
      .forEach(item => {
        localStorage.removeItem(item.key);
      });
  } catch (err) {}
}

function getGlobalMeta({ allownotlogin, requestParams } = {}) {
  const defaultSysSettings = _.get(md.global, ['SysSettings']);
  const getCaptchaType = _.get(md.global, ['getCaptchaType']);
  const urlparams = qs.parse(unescape(unescape(window.location.search.slice(1))));
  const urlObj = new URL(decodeURIComponent(location.href));
  let args = requestParams || {};

  // 处理location.href方法异步的问题
  window.isWaiting = false;

  if (/^#publicapp/.test(urlObj.hash)) {
    window.isPublicApp = true;
    window.publicAppAuthorization = urlObj.hash.slice(10).replace('#isPrivateBuild', '');
  }

  if (urlparams.token) {
    args.token = urlparams.token;
    setPssId(urlparams.token);
  }
  if (urlparams.access_token) {
    window.access_token = urlparams.access_token;
  }
  parseShareId();
  clearLocalStorage(); // 清除 AMap 和 体积大于200k的 localStorage

  const take = $.api.takeDirectoryMeta;
  if (take) delete $.api.takeDirectoryMeta;
  const pending = take && !allownotlogin && !requestParams && !Object.keys(args).length && take();
  return Promise.resolve(pending || global.getGlobalMeta(args)).then(async initial => {
    let data = initial;
    if (!allownotlogin && !window.isPublicApp && (await loginSuposDashboard(initial.global))) {
      data = await global.getGlobalMeta(args);
    }
    data['md.global'] = data.global;
    if (data['md.global']) {
      data['md.global'].FileStoreConfig = data['md.global'].FileStoreConfig || {};
      data['md.global'].SysSettings = data['md.global'].SysSettings || {};
      data['md.global'].Config = data['md.global'].Config || {
        IsLocal: true,
        SessionCookieExpireMinutes: 43200,
        Version: '0.0.1',
      };

      applyDeploymentPaths(data['md.global']);

      if (data['md.global'].Account) {
        data['md.global'].Account = data['md.global'].Account || {};
        data['md.global'].Account.guideSettings = {
          mdAppLogin: true,
          accountMobilePhone: true,
          accountEmail: false,
          mdDaShi: true,
          createCompany: false,
          calendarRepeat: true,
        };
        const projects = data['md.global'].Account.projects || [];
        data['md.global'].Account.projects = projects.map(project => ({
          ...project,
          projectId: String(project.projectId),
        }));
      }

      data['md.global'].SysSettings.hideHelpTip = isHelpHidden(data['md.global'].SysSettings);

      data['md.global'].APPInfo = data['md.global'].APPInfo || {};
    }

    // 无论登录与否，日期都要设置语言环境
    const lang = getCookie('i18n_langtag') || data['md.global'].Config.DefaultLang;
    moment.locale(getMomentLocale(lang));

    // data['md.global'].Account.projects[0].licenseType = 1;
    // data['md.global'].Account.projects[0].version = { versionIdV2: '3' };

    if (allownotlogin || window.isPublicApp) {
      window.config = data.config || {};
      window.config.HTTP_SERVER =
        window.config.HTTP_SERVER ||
        ((__api_server__ && __api_server__.main) || '/wwwapi/').replace(/\/$/, '');
      window.md.global = data['md.global'];
      window.md.global.getCaptchaType = getCaptchaType;

      if (!_.get(window.md.global, ['SysSettings'])) {
        window.md.global.SysSettings = defaultSysSettings;
      }
      if (window.md.global && !window.md.global.Account) {
        window.md.global.Account = {};
      }
      return;
    }

    if (!data['md.global'] || !data['md.global'].Account) {
      if (shouldRedirectToSuposLogin(_.get(data, ['md.global', 'Config']))) {
        location.href = getSuposLoginUrl();
      } else {
        const url = `?ReturnUrl=${encodeURIComponent(location.href)}`;
        location.href = `${window.subPath || ''}/network${url}`;
      }
      window.isWaiting = true;
      return;
    }

    if (
      window.navigator.userAgent.toLowerCase().match(/MicroMessenger/i) == 'micromessenger' &&
      ((window.subPath && !data['md.global'].Account.isPortal) ||
        (!window.subPath && data['md.global'].Account.isPortal))
    ) {
      location.href = `${
        data['md.global'].Account.isPortal ? '' : window.subPath || ''
      }/logout?ReturnUrl=${encodeURIComponent(location.href)}`;

      window.isWaiting = true;
      return;
    }

    // 设置语言
    $('body').attr('id', lang);

    window.config = data.config || {};
    window.config.HTTP_SERVER =
      window.config.HTTP_SERVER ||
      ((__api_server__ && __api_server__.main) || '/wwwapi/').replace(/\/$/, '');
    window.md.global = data['md.global'];
    window.md.global.getCaptchaType = getCaptchaType;
    window.md.global.Config.ServiceTel = '400-665-6655';

    if (!_.get(window.md.global, ['SysSettings'])) {
      window.md.global.SysSettings = defaultSysSettings;
    }
    !md.global.Account.isPortal && window.mdKF5 && window.mdKF5();

    if (md.global.SysSettings) {
      const forbidSuites = md.global.SysSettings.forbidSuites;
      const raw =
        forbidSuites == null || typeof forbidSuites === 'boolean'
          ? []
          : Array.isArray(forbidSuites)
            ? forbidSuites
            : String(forbidSuites).split('|');
      const suiteIds = raw.map(item => String(item).trim()).filter(item => item && item !== '5');
      md.global.Config.ForbidSuites = suiteIds.map(item => Number(item)).filter(item => !Number.isNaN(item));
      md.global.SysSettings.forbidSuites = suiteIds.join('|');
    }

    // 检测语言是否一致
    if (md.global.Account.lang && md.global.Account.lang !== lang && !md.global.Account.isPortal) {
      if (md.global.Config.DefaultLang === lang) {
        setCookie('i18n_langtag', md.global.Account.lang);
        window.location.reload();
      } else {
        const settingValue = { 'zh-Hans': '0', en: '1', ja: '2', 'zh-Hant': '3', ko: '4', vi: '5', ms: '6' };
        accountSetting.editAccountSetting({ settingType: '6', settingValue: settingValue[lang] }).then(res => {
          if (res) {
            setCookie('i18n_langtag', lang);
          }
        });
      }
    }

    // 设置md_pss_id
    setPssId(getPssId());

    if (redirect(location.pathname)) {
      return;
    }
  });
}

const wrapComponent = function (Comp, { allownotlogin, requestParams } = {}) {
  class Pre extends React.Component {
    constructor(props) {
      super(props);
      this.state = {
        loading: true,
      };
    }
    componentDidMount() {
      if (!/^\/mobile\//.test(location.pathname)) {
        checkLogin();
      }
      Promise.resolve(getGlobalMeta({ allownotlogin, requestParams })).then(
        () => {
          this.setState({ loading: false });
        },
        error => {
          console.error(error);
          this.setState({ loading: false });
        },
      );
    }

    render() {
      const { loading } = this.state;

      if (
        navigator.userAgent.toLowerCase().indexOf('mobile') > -1 &&
        navigator.userAgent.toLowerCase().indexOf('dingtalk') > -1
      ) {
        document.title = _l('应用');
      }

      return loading || window.isWaiting ? <LoadDiv size="big" className="pre" /> : <Comp {...this.props} />;
    }
  }

  return Pre;
};

export default function (Comp, { allownotlogin, requestParams } = {}) {
  if (_.isObject(Comp) && Comp.type === 'function') {
    getGlobalMeta({ allownotlogin, requestParams });
  } else {
    return wrapComponent(Comp, { allownotlogin, requestParams });
  }
}
