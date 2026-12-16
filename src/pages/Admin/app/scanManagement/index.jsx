import React, { Component } from 'react';
import AdminTitle from 'src/pages/Admin/common/AdminTitle';
import { LoadDiv, Icon, ScrollView, DeleteReconfirm, Tooltip } from 'ming-ui';
import { Popover } from 'antd';
import copy from 'copy-to-clipboard';
import cx from 'classnames';
import ajaxRequest from 'src/api/wsIdentify';
import SvgIcon from 'src/components/SvgIcon';
import PaginationWrap from 'src/pages/Admin/components/PaginationWrap';
import _ from 'lodash';
import { navigateTo } from 'src/router/navigateTo';
import ConfigScan from './ConfigScan';
import './index.less';

export default class AppManagement extends Component {
  constructor(props) {
    super(props);
    this.state = {
      list: null,
      total: 0,
      pageIndex: 1,
      loading: false,
      row: undefined,
      rowVisible: null,
      dialogVisible: false,
    };
  }

  postList = null;

  componentDidMount() {
    this.getConfigList();
  }

  componentWillReceiveProps(nextProps, nextState) {
    if (!_.isEqual(nextProps, this.props)) {
      this.setState({
        list: null,
        pageIndex: 1,
        loading: false,
        isFree: false,
      });

      this.getConfigList();
    }
  }

  /**
   * 获取应用列表
   */
  getConfigList() {
    const { pageIndex } = this.state;
    const { projectId } = this.props.match.params;

    this.setState({ loading: true });

    if (this.postList) {
      this.postList.abort();
    }

    this.postList = ajaxRequest.getConfigsForProject({
      projectId,
      pageIndex,
      pageSize: 50,
    });
    this.postList.then(({ list, total }) => {
      this.setState({
        list,
        total,
        loading: false,
      });
    });
  }

  /**
   * 渲染列表
   */
  renderList() {
    const { list } = this.state;

    if (list === null) return;

    if (!list.length) {
      return (
        <div className="manageListNull flex flexColumn">
          <div className="iconWrap">
            <Icon icon="widgets2" />
          </div>
          <div className="emptyExplain">{_l('暂无配置')}</div>
        </div>
      );
    }

    return <ScrollView className="flex">{list.map(item => this.renderListItem(item))}</ScrollView>;
  }

  /**
   * 渲染单个列表项
   */
  renderListItem(item) {
    return (
      <div className="flexRow manageList" key={item.id}>
        <div className={cx('iconWrap mLeft10')} style={{ backgroundColor: item.appIconColor || '#2196f3' }}>
          <SvgIcon url={item.appIconUrl} fill="#fff" size={24} />
        </div>
        <div className="flex name mLeft10 mRight40 overflowHidden">
          <div
            className={cx('flexRow nameBox ThemeColor3')}
            onClick={() => {
              navigateTo(`/app/${item.appId}/${item.sectionId}/${item.wsId}`);
            }}
          >
            <div className="ellipsis Font14">{item.appName}</div>
          </div>
        </div>
        <div className="columnWidth Gray_9e">{item.wsName}</div>
        <div className="columnWidth Gray_9e">{item.identifyControlName}</div>
        <div className="columnWidth Gray_9e">{item.contentControlName}</div>
        <div className="w50 mRight20 TxtCenter flexRow">
          <Popover
            visible={this.state.rowVisible === item.id}
            onVisibleChange={() => this.handleChangeVisible('rowVisible', item.id)}
            trigger={['click']}
            content={() => {
              return (
                <ul className="optionPanelTrigger1">
                  <li
                    onClick={() => {
                      this.setState({ rowVisible: false, dialogVisible: true, row: item });
                    }}
                  >
                    <Icon icon={'cloud_download'} className="mRight12 Gray_9e" />
                    {_l('编辑')}
                  </li>
                  <li
                    className="deleteIcon"
                    onClick={() => {
                      DeleteReconfirm({
                        title: _l('你确定删除此配置吗？'),
                        data: [{ text: _l('我确认执行此操作'), value: true }],
                        onOk: () => {
                          const oldTotal = this.state.total;
                          this.setState({
                            total: oldTotal - 1,
                          });
                          ajaxRequest
                            .delete({
                              id: item.id,
                            })
                            .then(res => {
                              if (res) {
                                this.getConfigList();
                              } else {
                                return $.Deferred().reject();
                              }
                            })
                            .fail(() => {
                              this.setState({
                                total: oldTotal,
                              });
                              alert(_l('操作失败，请稍候重试！'), 2);
                            });
                        },
                      });
                      this.handleChangeVisible('rowVisible', item.id);
                    }}
                  >
                    <Icon icon={'hr_delete'} className="mRight12 Gray_9e" />
                    {_l('删除')}
                  </li>
                </ul>
              );
            }}
            placement={'bottomRight'}
            overlayClassName={'triggerPopover'}
          >
            <span className="Gray_9e Hand Font18 icon-moreop Hover_49"></span>
          </Popover>
        </div>
      </div>
    );
  }

  /**
   * 列表操作项点击后关闭操作项弹框
   */
  handleChangeVisible(key, value) {
    this.setState({
      [key]: this.state[key] ? false : value,
    });
  }

  addConfig = () => {
    this.setState({ dialogVisible: true, row: undefined });
  };

  render() {
    const { total, loading, pageIndex, dialogVisible, row } = this.state;
    const { projectId } = this.props.match.params;
    const url = `${location.origin}${window.subPath || ''}/mobile/scan`;

    return (
      <div className="orgManagementWrap scanManagementList flex flexColumn">
        <AdminTitle prefix={_l('记录直达管理')} />

        <div className="orgManagementHeader flexRow">
          <div className="Font17 bold flex">
            {_l('配置')}
            {total ? `（${total}）` : ''}
          </div>
          <div className="flexRow">
            <div
              className="flex ellipsis shareInput"
              title={url}
              onClick={() => {
                copy(url);
                alert(_l('复制成功'));
              }}
            >
              {url}
              <Tooltip popupPlacement="bottom" text={<span>{_l('点击复制链接')}</span>}>
                <span className="copyIcon">
                  <i className={`icon-copy`}></i>
                </span>
              </Tooltip>
            </div>
          </div>
          <div className="actBtn primaryBtn" onClick={this.addConfig}>
            {_l('添加配置')}
          </div>
        </div>

        <div className="flexRow manageList manageListHeader bold mTop16">
          <div className="flex mLeft10">{_l('应用名称')}</div>
          <div className="columnWidth">{_l('工作表名称')}</div>
          <div className="columnWidth">{_l('识别字段')}</div>
          <div className="columnWidth">{_l('内容字段')}</div>
          <div className="w50 mRight20" />
        </div>

        {loading && <LoadDiv className="mTop15" />}

        <div className="flex flexColumn mTop16">{this.renderList()}</div>

        <PaginationWrap
          total={total}
          pageIndex={pageIndex}
          pageSize={50}
          onChange={pageIndex => this.setState({ pageIndex }, this.getConfigList)}
        />
        {dialogVisible && (
          <ConfigScan
            value={row}
            projectId={projectId}
            onClose={() => {
              this.setState({ dialogVisible: false });
            }}
            onOk={({ sheetId: wsId, identifyControlId, contentControlId }) => {
              if (row && row.id) {
                ajaxRequest
                  .update({
                    id: row.id,
                    wsId,
                    projectId,
                    identifyControlId,
                    contentControlId,
                  })
                  .then(res => {
                    if (res) {
                      this.setState({ dialogVisible: false });
                      this.getConfigList();
                    } else {
                      return $.Deferred().reject();
                    }
                  })
                  .fail(() => {
                    alert(_l('操作失败，请稍候重试！'), 2);
                  });
              } else {
                ajaxRequest
                  .add({
                    wsId,
                    projectId,
                    identifyControlId,
                    contentControlId,
                  })
                  .then(res => {
                    if (res) {
                      this.setState({ dialogVisible: false });
                      this.getConfigList();
                    } else {
                      return $.Deferred().reject();
                    }
                  })
                  .fail(() => {
                    alert(_l('操作失败，请稍候重试！'), 2);
                  });
              }
            }}
          />
        )}
      </div>
    );
  }
}
