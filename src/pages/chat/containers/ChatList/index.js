import React, { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import accountSettingApi from 'src/api/accountSetting';
import { applyBrowserPreferences } from '../../utils/browserPreferences';
import * as actions from '../../redux/actions';
import * as socket from '../../utils/socketEvent';
import Apps from '../Apps';
import SessionList from '../SessionList';
import Mingo from './Mingo';
import Toolbar from './Toolbar';
import ToolbarDrawer from './Toolbar/Drawer';
import './index.less';

const parseBoolean = (value, defaultValue) => {
  if (value === undefined || value === null) {
    return defaultValue;
  }
  if (_.isString(value)) {
    return value === '1' || value.toLowerCase() === 'true';
  }
  return !!value;
};

const parseNumber = (value, defaultValue) => {
  const number = Number(value);
  return Number.isNaN(number) ? defaultValue : number;
};

const getToolbarSettings = settings => ({
  isOpenMingoAI: parseBoolean(settings.isOpenMingoAI, true),
  isOpenMessage: parseBoolean(settings.isOpenMessage, true),
  isOpenSearch: parseBoolean(settings.isOpenSearch, true),
  isOpenFavorite: parseBoolean(settings.isOpenFavorite, true),
  isShowToolName: parseBoolean(settings.isShowToolName, false),
  isOpenMessageList: parseBoolean(settings.isOpenMessageList, false),
  isOpenCommonApp: parseBoolean(settings.isOpenCommonApp, true),
  commonAppShowType: parseNumber(settings.commonAppShowType, 2),
  commonAppOpenType: parseNumber(settings.commonAppOpenType, 1),
  messageListShowType: parseNumber(settings.messageListShowType, 1),
});

class Chat extends Component {
  constructor(props) {
    super(props);
  }
  componentDidMount() {
    if (location.href.includes('chat_window')) return;
    // 注册事件 (仅在 IM socket 已初始化时)
    if (window.IM && window.IM.socket) {
      socket.socketInitEvent.call(this);
    }
    // 全局点击: 点击侧边栏/抽屉之外的区域, 自动关闭 SessionListDrawer / MingoDrawer, 避免遮挡
    this._onDocClick = e => {
      const target = e.target;
      // 检查点击是否发生在侧边栏内
      if (target && target.closest && target.closest('.ChatList-wrapper')) return;
      // 检查是否点在抽屉本身 (Drawer 是 portal, 也会被 closest 找到 - 这里要排除)
      // 抽屉的挂载点是 #containerWrapper, 但点击抽屉内部是允许的
      // 我们用 .userDrawerWrap (MingoDrawer) 和 #containerWrapper 内 .ant-drawer 来判断
      // 简单起见: 如果点在任何 ant-drawer 内, 也不关闭
      if (target && target.closest && target.closest('.ant-drawer')) return;
      // Raven's workspace is portaled to body, outside ant-drawer. Treat it
      // as part of the assistant before capture-phase outside-click handling.
      if (target && target.closest && target.closest('.ravenBuilderGo')) return;
      // Raven's revision dialog is portaled to body but still belongs to the assistant.
      if (target && target.closest && target.closest('.ravenBuilderGo__revisionModal')) return;
      // 排除 antd Dropdown / Popover 等 portal 弹层 (filter/时间筛选/通讯录 都在 body 下)
      if (target && target.closest && target.closest('.ant-dropdown')) return;
      if (target && target.closest && target.closest('.ant-popover')) return;
      if (target && target.closest && target.closest('.ant-picker-dropdown')) return;
      // 排除 ming-ui Dropdown 弹层 (分类筛选 全部消息/审批/填写)
      if (target && target.closest && target.closest('.ming-Dropdown')) return;
      // 排除 quickSelectUser 选人弹层
      if (target && target.closest && target.closest('#dialogBoxSelectUser')) return;
      // 排除 InboxFilter 自定义时间选择器 (RangePicker)
      if (target && target.closest && target.closest('.InboxFilterWrapper')) return;
      // 检查是否在模态对话框内 (点击表单的 mask 区域也应该关闭)
      // 不排除 modal, 让点击表单区域时关闭抽屉
      const { toolbarConfig } = this.props;
      const { sessionListVisible, mingoVisible } = toolbarConfig;
      if (sessionListVisible || mingoVisible) {
        this.props.dispatch(
          actions.setToolbarConfig({
            sessionListVisible: false,
            mingoVisible: false,
            sessionListActiveTab: null,
          }),
        );
      }
    };
    document.addEventListener('mousedown', this._onDocClick, true);
    // 回复窗口
    window.reloadChatPanel = _.debounce((id, isGroup) => {
      if (isGroup) {
        this.props.dispatch(actions.addGroupSession(id));
      } else {
        this.props.dispatch(actions.addUserSession(id));
      }
    });
    // 更新草稿
    window.updateChatSessionList = _.debounce((id, value) => {
      this.props.dispatch(
        actions.updateSessionList({
          id,
          sendMsg: value,
        }),
      );
    });
    // 获取新消息通知配置
    const { Account } = md.global;
    const settings = {
      isOpenMessageSound: Account.isOpenMessageSound,
      isOpenMessageTwinkle: Account.isOpenMessageTwinkle,
      backHomepageWay: Account.backHomepageWay || 1,
    };
    applyBrowserPreferences(settings);
    // 获取工具栏配置
    const {
      isOpenMingoAI,
      isOpenMessage,
      isOpenSearch,
      isOpenFavorite,
      isShowToolName,
      isOpenMessageList,
      isOpenCommonApp,
      commonAppShowType,
      commonAppOpenType,
      messageListShowType,
    } = getToolbarSettings(Account);
    this.props.dispatch(
      actions.setToolbarConfig({
        isOpenMingoAI,
        isOpenMessage,
        isOpenSearch,
        isOpenFavorite,
        isShowToolName,
        isOpenMessageList,
        isOpenCommonApp,
        commonAppShowType,
        commonAppOpenType,
        messageListShowType,
      }),
    );
    accountSettingApi
      .getAccountSettings({})
      .then(data => {
        const toolbarSettings = getToolbarSettings(data || {});
        md.global.Account = Object.assign({}, md.global.Account, data, toolbarSettings);
        applyBrowserPreferences(md.global.Account);
        this.props.dispatch(actions.setToolbarConfig(toolbarSettings));
      }, () => {});
  }
  componentWillUnmount() {
    if (this._onDocClick) {
      document.removeEventListener('mousedown', this._onDocClick, true);
    }
  }
  onCloseSessionList = () => {
    const { toolbarConfig } = this.props;
    const { sessionListVisible, isOpenCommonApp } = toolbarConfig;
    if (sessionListVisible && !isOpenCommonApp) {
      this.props.dispatch(
        actions.setToolbarConfig({
          sessionListVisible: false,
        }),
      );
    }
  };
  render() {
    const { toolbarConfig } = this.props;
    const { isOpenMessageList, isOpenCommonApp, sessionListVisible, hideOpenCommonApp } = toolbarConfig;
    const isLocal = md.global.Config.IsLocal && !location.hostname.includes('nocoly.com'); // 除nocoly外的私有部署环境
    const isInApp = _.get(location.pathname.match(/\/app\/([A-Za-z0-9-]{36})(?=\/|$)/), [1]); // 应用
    // 显示 Mingo AI 助手：仅受 SysSettings.hideAIBasicFun 控制；
    // (上游 mingdao 限制本地部署仅在 app 内显示，qxerp 改为在 dashboard 也显示)
    const showMingo = !md.global.SysSettings.hideAIBasicFun;

    return (
      <Fragment>
        <ToolbarDrawer />
        <div className="ChatList-wrapper">
          <Toolbar />
          <div className="divider" />
          <div className="flexColumn flex minHeight0" onClick={this.onCloseSessionList}>
            {isOpenMessageList && (
              <div className={cx('flexColumn flex minHeight0 mTop12 mBottom14', { hide: sessionListVisible })}>
                <SessionList visible={false} />
              </div>
            )}
            {isOpenMessageList && isOpenCommonApp && !sessionListVisible && (
              <div className={cx('divider', { hide: hideOpenCommonApp })} />
            )}
            {isOpenCommonApp && (
              <div
                className={cx('flexColumn alignItemsCenter mTop14 mBottom8', { hide: hideOpenCommonApp })}
                style={{ height: isOpenMessageList && !sessionListVisible ? '30%' : '100%' }}
              >
                <Apps />
              </div>
            )}
          </div>
          <div className={cx({ Hidden: !showMingo })}>
            <div className="divider" />
            <Mingo />
          </div>
        </div>
      </Fragment>
    );
  }
}

export default connect(state => {
  const { toolbarConfig } = state.chat;
  return {
    toolbarConfig,
  };
})(Chat);
