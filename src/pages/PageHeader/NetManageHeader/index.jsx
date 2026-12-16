import React, { Component } from 'react';
import CommonUserHandle from '../components/CommonUserHandle';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { navigateTo } from 'src/router/navigateTo';
import './index.less';
import _ from 'lodash';

const HomeEntry = styled.div`
  display: inline-block;
  width: 28px;
  height: 28px;
  border-radius: 14px;
  border: 1px solid #eaeaea;
  margin: 0 12px 0 16px;
  color: #9e9e9e;
  text-align: center;
  line-height: 29px;
  cursor: pointer;
  &:hover {
    border-color: #ddd;
    color: #2196f3;
  }
`;

const MODULE_TO_TEXT = {
  account: _l('个人账户'),
  admin: _l('组织管理'),
  user: _l('个人资料'),
  group: _l('群组信息'),
  systemSetting: _l('系统配置'),
  search: _l('超级搜索'),
};

const PAGE_HEADER_ROUTE = {
  systemSetting: [`${window.subPath || ''}/privateDeployment/:routeType?`, `${window.subPath || ''}/appInstallSetting`],
  account: [`${window.subPath || ''}/personal`],
  admin: [`${window.subPath || ''}/admin/:roleType/:projectId`],
  group: [`${window.subPath || ''}/group/groupValidate`],
  user: [`${window.subPath || ''}/user`, `${window.subPath || ''}/user_:userId?`],
  search: [`${window.subPath || ''}/search`],
};

export default class NetManageHeader extends Component {
  static propTypes = {};
  static defaultProps = {};
  state = {
    indexSideVisible: false,
  };

  getModule = () => {
    const { path = '' } = this.props;
    if (_.isEqual(PAGE_HEADER_ROUTE.user, path)) return 'user';
    if (_.includes(PAGE_HEADER_ROUTE.account, path)) return 'account';
    if (_.includes(PAGE_HEADER_ROUTE.admin, path)) return 'admin';
    if (_.includes(PAGE_HEADER_ROUTE.group, path)) return 'group';
    if (_.includes(PAGE_HEADER_ROUTE.search, path)) return 'search';
    if (_.includes(PAGE_HEADER_ROUTE.systemSetting, path)) return 'systemSetting';
    return '';
  };
  render() {
    const text = MODULE_TO_TEXT[this.getModule()];
    return (
      <div className="netManageHeaderWrap">
        <div className="netManageLogo">
          <HomeEntry data-tip={_l('主页')} onClick={() => navigateTo('/dashboard')}>
            <Icon className="Font18" icon="home_page" />
          </HomeEntry>
          {text && <div className="netManageTitle">{text}</div>}
        </div>
        {
          md.global.Config.IsStandAlone && <CommonUserHandle />
        }
      </div>
    );
  }
}
