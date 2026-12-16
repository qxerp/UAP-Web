import React, { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';

import errorBoundary from 'ming-ui/decorators/errorBoundary';
import { Tooltip, WaterMark } from 'ming-ui';
import { navigateTo } from 'router/navigateTo';
import SvgIcon from 'src/components/SvgIcon';
import styled from 'styled-components';
import DocumentTitle from 'react-document-title';
import homeApp from 'src/api/homeApp';
import { setFavicon } from 'src/util';
import WorkflowList from '../workflow/WorkflowList/AppWorkflowList';

const HeaderWrap = styled.div`
  height: 50px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.24);
  z-index: 15;
  background-color: #fff;
  padding: 0 24px 0 16px;
  .applicationIcon {
    width: 28px;
    height: 28px;
    border-radius: 5px;
    display: flex;
    justify-content: center;
    align-items: center;
    line-height: normal;
    margin-left: -3px;
  }
  .Gray_bd {
    &:hover {
      color: #9e9e9e !important;
      .applicationIcon {
        box-shadow: 0 0 20px 20px rgb(0 0 0 / 10%) inset;
      }
    }
  }
`;

const TabWrap = styled.div`
  height: 50px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  box-shadow: 0px 1px 6px 0px rgba(0, 0, 0, 0.09);

  z-index: 14;
  .tabBox {
    height: 100%;
    display: flex;
    align-items: center;
  }
  .tabItem {
    height: 100%;
    display: flex;
    align-items: center;
    font-size: 15px;
    color: #555555;
    font-weight: 400;
    border-bottom: 2px solid transparent;
    margin-right: 20px;
    cursor: pointer;
    &:hover {
      background-color: #f5f5f5;
    }
    &.active {
      color: ${({ themeColor }) => themeColor};
      border-bottom-color: ${({ themeColor }) => themeColor};
      font-weight: 700;
    }
  }
  .tabBox.singleTab {
    .tabItem {
      cursor: auto;
      background-color: #fff;
      padding: 0;
      &.active {
        border-bottom: none;
        color: #333;
      }
    }
  }
`;

const tablist = [
  { tab: 'workflow', tabName: _l('工作流') },
  { tab: 'businessflow', tabName: _l('业务流') },
];

const supportBusinessflow = !!localStorage.getItem('supportBusinessflow'); // 开发完成后去掉

@errorBoundary
class AppFlowManagement extends Component {
  constructor(props) {
    super(props);
    this.state = {
      appDetail: {
        iconColor: '#0055f2',
      },
      activeTab: location.href.includes('businessflow') ? 'businessflow' : 'workflow',
    };
  }

  componentDidMount() {
    this.getAppDetail();
  }

  /**
   * 获得应用详情
   */
  getAppDetail() {
    const appId = this.props.match.params.appId;

    homeApp.getApp({ appId }).then(appDetail => {
      this.setState({ appDetail });
      setFavicon(appDetail.iconUrl, appDetail.iconColor);
    });
  }

  /**
   * 渲染头部
   */
  renderHeader() {
    const appId = this.props.match.params.appId;
    const { appDetail, activeTab } = this.state;

    return (
      <HeaderWrap className="flexRow alignItemsCenter">
        <DocumentTitle
          title={`${appDetail.name ? appDetail.name + ' - ' : ''}${activeTab === 'workflow' ? '工作流' : '业务流'}`}
        />

        <Tooltip popupPlacement="bottomLeft" text={<span>{_l('应用：%0', appDetail.name)}</span>}>
          <div
            className="flexRow pointer Gray_bd alignItemsCenter"
            onClick={() => {
              window.disabledSideButton = true;

              const storage =
                JSON.parse(localStorage.getItem(`mdAppCache_${md.global.Account.accountId}_${appId}`)) || {};

              if (storage) {
                const { lastGroupId, lastWorksheetId, lastViewId } = storage;
                navigateTo(
                  `/app/${appId}/${[lastGroupId, lastWorksheetId, lastViewId]
                    .filter(o => o && !_.includes(['undefined', 'null'], o))
                    .join('/')}?from=insite`,
                );
              } else {
                navigateTo(`/app/${appId}`);
              }
            }}
          >
            <i className="icon-navigate_before Font20" />
            <div className="applicationIcon" style={{ backgroundColor: appDetail.iconColor }}>
              <SvgIcon url={appDetail.iconUrl} fill="#fff" size={18} />
            </div>
          </div>
        </Tooltip>

        <div className="flex nativeTitle Font17 bold mLeft16">
          {supportBusinessflow ? _l('流程管理') : _l('自动化工作流')}
        </div>
      </HeaderWrap>
    );
  }

  changeTab = tab => {
    const appId = this.props.match.params.appId;
    const activeTab = this.state.activeTab;
    if (tab !== activeTab) {
      navigateTo(`/app/${appId}/${tab}`);
      this.setState({ activeTab: tab });
    }
  };

  render() {
    const { appDetail, activeTab } = this.state;

    return (
      <WaterMark projectId={appDetail.projectId}>
        <div className="flexColumn h100 flowManagement">
          {this.renderHeader()}
          {supportBusinessflow && (
            <TabWrap themeColor={appDetail.iconColor}>
              <div className="tabBox flexRow">
                {tablist.map(item => (
                  <div
                    key={item.tab}
                    className={cx('tabItem', { active: item.tab === activeTab })}
                    onClick={() => this.changeTab(item.tab)}
                  >
                    {item.tabName}
                  </div>
                ))}
              </div>
            </TabWrap>
          )}

          <WorkflowList match={this.props.match} appDetail={appDetail} />
        </div>
      </WaterMark>
    );
  }
}

export default AppFlowManagement;
