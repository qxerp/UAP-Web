import homeAppApi from 'src/api/homeApp';
import appManagementApi from 'src/api/appManagement';
import instanceVersion from 'src/pages/workflow/api/instanceVersion';
import { Modal } from 'antd-mobile';
import { getTranslateInfo } from 'src/util';
import _ from 'lodash';

let latestAppRequest = 0;

export const getAppDetail = (appId, cb) => async dispatch => {
  const request = ++latestAppRequest;
  const isPublicApp = window.isPublicApp;
  dispatch({
    type: 'MOBILE_FETCH_START',
  });
  let detail, status;
  try {
    [detail, status] = await Promise.all([
      homeAppApi.getApp({ appId, getSection: true, getLang: true }),
      homeAppApi.checkApp({ appId }, { silent: true }),
    ]);
    if (request !== latestAppRequest) return;
    const expandGroupKey = `appExpandGroupInfo-${detail.id}`;
    const appExpandGroupInfo = JSON.parse(localStorage.getItem(expandGroupKey) || '{}') || {};
    if (
      detail.appNaviDisplayType !== appExpandGroupInfo.appNaviDisplayType ||
      detail.appNaviStyle !== appExpandGroupInfo.appNaviStyle
    ) {
      localStorage.removeItem(expandGroupKey);
    }
    const { langInfo } = detail;
    if (langInfo && langInfo.appLangId && langInfo.version !== window[`langVersion-${appId}`]) {
      try {
        const lang = await appManagementApi.getAppLangDetail({ appId, appLangId: langInfo.appLangId });
        if (request !== latestAppRequest) return;
        window[`langData-${appId}`] = lang;
        window[`langVersion-${appId}`] = langInfo.version;
      } catch (translationError) {
        // The app can use its original labels if translations are unavailable.
      }
    }
  } catch (requestError) {
    if (request !== latestAppRequest) return;
    dispatch({
      type: 'UPDATE_APP_DETAIL',
      data: {
        appName: '',
        detail: [],
        appSection: [],
        status: null,
      },
    });
    dispatch({ type: 'MOBILE_FETCH_SUCCESS' });
    return;
  }
  if (request !== latestAppRequest) return;
  dispatch({
    type: 'UPDATE_APP_DETAIL',
    data: {
      appName: getTranslateInfo(appId, appId).name || detail.name,
      detail,
      appSection: detail.sections,
      status,
      processCount: 0,
    },
  });
  dispatch({ type: 'DEBUG_ROLE_LIST', data: (detail.debugRole || {}).selectedRoles || [] });
  dispatch({ type: 'MOBILE_FETCH_SUCCESS' });
  if (!isPublicApp) {
    instanceVersion.getTodoListFilter({ type: -1 }).then(
      list => {
        if (request !== latestAppRequest) return;
        const count = _.get(_.find(list, { app: { id: appId } }), 'count', 0);
        if (count) dispatch({ type: 'UPDATE_APP_PROCESS_COUNT', appId: detail.id, count });
      },
      () => {},
    );
  }
  cb && cb(detail);
};

export const addAppApply =
  ({ appId, projectId }) =>
  (dispatch, getState) => {
    dispatch({
      type: 'MOBILE_ACTION_ING',
    });
    appManagementApi
      .addAppApply({
        appId,
        remark: '',
      })
      .then(data => {
        dispatch({
          type: 'MOBILE_ACTION_END',
        });
        if (data) {
          Modal.alert(_l('申请已提交'), '', [
            {
              text: _l('确定'),
              onPress: () => {},
            },
          ]);
        }
      });
  };

export const updateAppMark = (appId, projectId, isMarked) => (dispatch, getState) => {
  const { mobile } = getState();
  const { appDetail } = mobile;

  homeAppApi
    .markApp({
      appId,
      isMark: isMarked,
      projectId,
    })
    .then(result => {
      if (result.data) {
        dispatch({
          type: 'UPDATE_APP_DETAIL',
          data: {
            ...appDetail,
            detail: Object.assign(appDetail.detail, { isMarked }),
          },
        });
        alert(isMarked ? _l('收藏成功') : _l('已取消收藏'));
      }
    });
};

export const editAppInfo = (viewHideNavi, callback) => (dispatch, getState) => {
  const { detail } = _.get(getState(), 'mobile.appDetail');
  const params = _.pick(detail, ['projectId', 'iconColor', 'navColor', 'icon', 'description', 'name']);
  homeAppApi.editAppInfo({ ...params, appId: detail.id, viewHideNavi }).then(res => {
    if (res.data) {
      alert(_l('设置成功'));
      callback();
    } else {
      alert(_l('设置失败'), 2);
    }
  });
};
