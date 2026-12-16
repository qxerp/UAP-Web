import React, { Fragment, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { BgIconButton, Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import SearchMember from 'src/pages/chat/components/SearchMember';
import * as actions from 'src/pages/chat/redux/actions';
import * as noticeActions from 'src/pages/chat/redux/actions/notice';
import { selectUnifiedSessionList } from 'src/pages/chat/redux/selectors/unifiedSessionList';
import { normalizeChatAccount } from 'src/pages/chat/utils/group';
import * as socket from 'src/pages/chat/utils/socket';
import Avatar from '../ChatList/Avatar';
import RenderAddressBook from '../ChatList/Toolbar/RenderAddressBook';
import SessionList, { clearAllUnifiedUnread } from '../SessionList';
import CreateGroup from './CreateGroup';

const Wrap = styled.div`
  .icon-home_page {
    border: 1px solid #eaeaea;
    padding: 3px;
    border-radius: 50%;
  }
  .errorIcon {
    color: #f44336;
  }
`;

const SessionListDrawer = props => {
  const { toolbarConfig, setToolbarConfig, socketState, embed = false } = props;
  const { sessionListFixing } = toolbarConfig;
  const [searchValue, setSearchValue] = useState(null);
  const hideChat = (md.global.SysSettings.forbidSuites || []).includes('6');

  const handleOpenSession = data => {
    const normalizedData = normalizeChatAccount(data);
    const { groupId, accountId } = normalizedData;
    if (groupId) {
      props.addGroupSession(groupId, {
        to: groupId,
        avatar: normalizedData.avatar,
        groupname: normalizedData.name,
        msg: { con: '' },
      });
    } else if (accountId) {
      props.addUserSession(accountId, {
        logo: normalizedData.avatarMiddle || normalizedData.avatar,
        uname: normalizedData.fullname,
        sysType: 1,
      });
    }
    setSearchValue(null);
  };

  return (
    <Wrap
      className={cx('flexColumn h100 w100 WhiteBG pLeft10 pRight10', embed ? 'pTop4' : 'pTop10')}
      onMouseDown={e => e.stopPropagation()}
    >
      <div className="header flexRow alignItemsCenter justifyContentBetween">
        {embed ? (
          <BgIconButton
            tooltip={_l('首页')}
            icon="home_page"
            iconClassName="Font20 Gray_75"
            onClick={() => {
              location.href = '/dashboard';
            }}
          />
        ) : (
          <BgIconButton
            icon="set_top"
            tooltip={sessionListFixing ? _l('取消固定') : _l('固定')}
            iconClassName="Font20"
            iconStyle={sessionListFixing ? { color: '#515151' } : { color: '#cccccc' }}
            onClick={() => {
              setToolbarConfig({ sessionListFixing: !sessionListFixing });
              localStorage.setItem('sessionListFixing', !sessionListFixing);
            }}
          />
        )}
        <div className="flexRow alignItemsCenter">
          {socketState === 1 && (
            <Tooltip title={_l('正在连接...')} placement="top">
              <LoadDiv size="small" />
            </Tooltip>
          )}
          {socketState === 2 && (
            <Tooltip title={_l('连接已断开')} placement="top">
              <Icon className="errorIcon Font16" icon="error1" />
            </Tooltip>
          )}
          <BgIconButton
            icon="clean"
            tooltip={_l('已读全部消息')}
            className="Font19 pointer Gray_75 mRight10"
            onClick={() => {
              clearAllUnifiedUnread(props.sessionList, {
                clearAllChatUnread: props.clearAllChatUnread,
                clearNoticeCategoryUnread: props.clearNoticeCategoryUnread,
                markNoticeMessagesRead: props.markNoticeMessagesRead,
                markNoticeCategoryRead: props.markNoticeCategoryRead,
              });
            }}
          />
          {embed ? (
            <Avatar embed={embed} />
          ) : (
            <Fragment>
              <BgIconButton
                icon="launch"
                tooltip={_l('新窗口打开')}
                className="Font19 pointer Gray_75 mRight10"
                onClick={() => window.open('/windowChat')}
              />
              <BgIconButton
                icon="close"
                className="Font22 pointer Gray_75"
                onClick={() => {
                  setToolbarConfig({ sessionListVisible: false, sessionListActiveTab: null });
                  localStorage.removeItem('toolBarOpenType');
                }}
              />
            </Fragment>
          )}
        </div>
      </div>
      <div className="content flexColumn mTop10 flex Font14 Relative minHeight0">
        {embed && (
          <Fragment>
            <div className="Gray bold Font28 pLeft12 pRight12 mBottom5" style={{ lineHeight: 1 }}>
              {_l('消息')}
            </div>
            <RenderAddressBook />
          </Fragment>
        )}
        {!hideChat && (
          <div className="flexRow alignItemsCenter pLeft4 pRight4 mTop5 mBottom10 Relative" style={{ flex: '0 0 32px' }}>
            <SearchMember onOpenSession={handleOpenSession} onHideSearch={() => setSearchValue(null)} />
            <BgIconButton
              icon="contacts-book"
              iconClassName="Font19 pointer Gray_75"
              tooltip={`${_l('通讯录')}`}
              onClick={() => props.setShowAddressBook(true)}
              shortcut={'E'}
            />
          </div>
        )}
        <div className="flexColumn flex Relative minHeight0">
          <SessionList visible />
        </div>
        {!searchValue && !hideChat && <CreateGroup />}
      </div>
    </Wrap>
  );
};

export default connect(
  state => ({
    toolbarConfig: state.chat.toolbarConfig,
    socketState: state.chat.socketState,
    sessionList: selectUnifiedSessionList(state),
  }),
  dispatch => ({
    ...bindActionCreators(
      _.pick(actions, ['setToolbarConfig', 'setShowAddressBook', 'addGroupSession', 'addUserSession']),
      dispatch,
    ),
    clearAllChatUnread: sessions =>
      Promise.all(sessions.map(session => socket.Contact.clearUnread(session))).then(() => dispatch(actions.clearAllUnread())),
    clearNoticeCategoryUnread: category => dispatch(noticeActions.clearNoticeCategoryUnread(category)),
    markNoticeMessagesRead: eventIds => dispatch(noticeActions.markNoticeMessagesRead(eventIds)),
    markNoticeCategoryRead: category => {
      if (window.noticeSocket && window.noticeSocket.markCategoryRead) return window.noticeSocket.markCategoryRead(category);
      return undefined;
    },
  }),
)(SessionListDrawer);
