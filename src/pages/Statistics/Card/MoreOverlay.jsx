import React, { Component, Fragment } from 'react';
import cx from 'classnames';
import { Icon, Dialog } from 'ming-ui';
import { reportTypes } from '../Charts/common';
import { exportExcel } from '../common';
import Share from 'src/pages/worksheet/components/Share';
import PageMove from '../components/PageMove';
import reportConfig from '../api/reportConfig';
import { Dropdown, Menu, Divider } from 'antd';
import reportApi from 'statistics/api/report';
import sheetApi from 'src/api/worksheet';
import _ from 'lodash';
import favoriteApi from 'src/api/favorite';
import {
  buildChartFavoriteMenuState,
  canOperateChartFavorite,
  createChartFavoriteRequestController,
  isSameChartFavoriteIdentity,
} from 'src/pages/AppHomepage/Dashboard/ChartFavorites/utils';

const confirm = Dialog.confirm;

export default class MoreOverlay extends Component {
  constructor(props) {
    super(props);
    this.state = {
      shareVisible: false,
      showPageMove: false,
      favorite: props.favorite === true,
      favoritePending: false,
    };
    this.favoriteController = createChartFavoriteRequestController({
      favoriteApi,
      onFavoriteChange: favorite => this.setState({ favorite }),
      onPendingChange: favoritePending => this.setState({ favoritePending }),
      onMutationError: favorite => {
        alert(favorite ? _l('收藏失败，请刷新图表后重试') : _l('取消收藏失败，请稍后重试'), 2);
      },
      onMutationSuccess: favorite => {
        alert(favorite ? _l('收藏成功') : _l('已取消收藏'));
        if (!favorite && this.props.onCancelFavorite) this.props.onCancelFavorite();
      },
    });
  }
  componentWillReceiveProps(nextProps) {
    const currentIdentity = this.getFavoriteIdentity(this.props);
    const nextIdentity = this.getFavoriteIdentity(nextProps);
    if (!isSameChartFavoriteIdentity(currentIdentity, nextIdentity)) {
      this.setState({ favorite: nextProps.favorite === true });
      if (this.canOperateFavorite(nextProps)) {
        this.favoriteController.reconcile(nextIdentity);
      } else {
        this.favoriteController.cancel();
      }
      return;
    }
    if (nextProps.favorite !== this.props.favorite) {
      if (this.canOperateFavorite(nextProps)) {
        this.favoriteController.reconcile(nextIdentity, nextProps.favorite === true);
      } else {
        this.favoriteController.cancel();
        this.setState({ favorite: nextProps.favorite === true });
      }
    }
  }
  componentWillUnmount() {
    this.favoriteController.dispose();
  }
  getFavoriteIdentity = props => ({
    projectId: props.projectId,
    pageId: props.pageId,
    reportId: props.report && props.report.id,
  });
  canOperateFavorite = (props = this.props) => {
    const { sourceType, isMobile, editable } = props;
    const account = _.get(md, 'global.Account', {});
    return canOperateChartFavorite({
      sourceType,
      isPublic: !!window.isPublicApp || !!window.shareAuthor || !!_.get(window, 'shareState.shareId') || !!_.get(window, 'shareState.id'),
      isPortal: !!account.isPortal,
      isEmbed: location.href.includes('embed/page') || location.href.includes('embed/chart'),
      isMobile,
      isEditMode: editable,
    }) && !!account.accountId;
  }
  handleChangeFavorite = favorite => {
    if (!this.canOperateFavorite()) return;
    const { projectId, pageId, report } = this.props;
    this.favoriteController.change(favorite, { projectId, pageId, reportId: report.id });
  }
  handleExportExcel = exportType => {
    const { report, worksheetId, exportData, filter } = this.props;
    const {
      filters = [],
      filtersGroup = [],
      sorts,
      filterControls,
      filterRangeId,
      rangeType,
      rangeValue,
      particleSizeType,
    } = exportData;
    reportApi
      .export({
        exportType,
        reportId: report.id,
        pageId: worksheetId,
        particleSizeType,
        filterRangeId,
        rangeType,
        rangeValue,
        dynamicFilter: rangeType ? filter.dynamicFilter : undefined,
        sorts,
        filters: [filters, filtersGroup, filterControls].filter(n => !_.isEmpty(n)),
      })
      .then(result => {})
      .fail(error => {
        alert(error, 2);
      });
  }
  handleDelete = () => {
    const { report, filter, appId } = this.props;
    const { id, name } = report;
    this.handleUpdateDropdownVisible(false);
    confirm({
      title: <span className="Red">{_l('您确定要删除表“%0” ?', name)}</span>,
      onOk: () => {
        reportConfig
          .deleteReport({
            reportId: id,
          })
          .then(result => {
            this.props.onRemove(id);
            if (filter.filterId) {
              sheetApi
                .deleteWorksheetFilter({
                  appId: appId,
                  filterId: filter.filterId,
                })
                .then();
            }
          });
      },
    });
  }
  handleCopy = () => {
    const { report } = this.props;
    const el = document.querySelector('.panelTab.active');
    reportConfig.copyReport({
      move: false,
      reportId: report.id,
      current: true,
    }).then(data => {
      if (data.reportId) {
        alert(_l('复制成功'));
        el && el.click();
      }
    });
  }
  handleUpdateOwnerId = () => {
    const { ownerId, report } = this.props;
    reportConfig
      .updateOwnerId({
        ownerId: ownerId ? '' : md.global.Account.accountId,
        reportId: report.id,
      })
      .then(result => {
        if (result) {
          alert(_l('移出成功'));
          this.props.onRemove(report.id);
        }
      });
  }
  handleUpdateDropdownVisible = dropdownVisible => {
    const { report, projectId, pageId } = this.props;
    this.setState({ dropdownVisible });
    if (dropdownVisible && this.canOperateFavorite()) {
      this.favoriteController.check({ projectId, pageId, reportId: report.id });
    }
    const card = document.querySelector(`.statisticsCard-${report.id}`);
    if (dropdownVisible) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  }
  renderOverlay() {
    const {
      themeColor,
      reportType,
      report,
      ownerId,
      reportStatus,
      isMove,
      isCharge,
      permissionType,
      onSheetView,
      onOpenSetting,
      onRemove,
    } = this.props;
    const { favorite, favoritePending } = this.state;
    const favoriteMenuState = buildChartFavoriteMenuState({ favorite, pending: favoritePending });
    const isSheetView = ![reportTypes.PivotTable, reportTypes.NumberChart].includes(reportType);
    const showFavorite = this.canOperateFavorite();
    return (
      <Menu
        className="chartMenu"
        expandIcon={<Icon icon="arrow-right-tip" />}
        style={{ width: 180 }}
      >
        {onOpenSetting && (
          <Menu.Item
            className="pLeft10"
            onClick={() => {
              onOpenSetting();
              this.handleUpdateDropdownVisible(false);
            }}
          >
            <div className="flexRow valignWrapper">
              <Icon className="Gray_9e Font18 mLeft5 mRight5" icon="settings" />
              <span>{_l('设置')}</span>
            </div>
          </Menu.Item>
        )}
        {showFavorite && (
          <Menu.Item
            className="pLeft10"
            disabled={favoriteMenuState.disabled}
            onClick={() => {
              if (favoritePending) return;
              this.handleChangeFavorite(!favorite);
              this.handleUpdateDropdownVisible(false);
            }}
          >
            <div className="flexRow valignWrapper">
              <Icon
                className={cx('Font18 mLeft5 mRight5', { Yellow: favorite, Gray_9e: !favorite })}
                icon={favoriteMenuState.icon}
              />
              <span>{_l(favoriteMenuState.label)}</span>
            </div>
          </Menu.Item>
        )}
        {onSheetView && !!reportStatus && (
          <Menu.Item
            className="pLeft10"
            onClick={() => {
              onSheetView();
              this.handleUpdateDropdownVisible(false);
            }}
          >
            <div className="flexRow valignWrapper">
              <Icon className="Gray_9e Font18 mLeft5 mRight5" icon="table" />
              <span>{_l('以表格显示')}</span>
            </div>
          </Menu.Item>
        )}
        {!md.global.Account.isPortal && !location.pathname.includes('/embed/') && !location.pathname.includes('/public/') && report.id && this.props.appId && (
          <Menu.Item
            className="pLeft10"
            onClick={() => {
              this.setState({ shareVisible: true });
              this.handleUpdateDropdownVisible(false);
            }}
          >
            <div className="flexRow valignWrapper">
              <Icon className="Gray_9e Font18 mLeft5 mRight5" icon="share" />
              <span>{_l('分享')}</span>
            </div>
          </Menu.Item>
        )}
        {/* {!window.isPublicApp && (
          <Menu.SubMenu
            popupClassName="chartMenu"
            title={_l('导出Excel%06002')}
            icon={<Icon className="Gray_9e Font18 mRight5" icon="file_download" />}
            popupOffset={[0, 0]}
          >
            <Menu.Item
              style={{ width: 180 }}
              className="pLeft20"
              onClick={() => {
                this.handleExportExcel(0);
              }}
            >
              <div className="flexRow valignWrapper">{_l('按照原值导出%06000')}</div>
            </Menu.Item>
            <Menu.Item
              style={{ width: 180 }}
              className="pLeft20"
              onClick={() => {
                this.handleExportExcel(1);
              }}
            >
              <div className="flexRow valignWrapper">{_l('按显示单位导出%06001')}</div>
            </Menu.Item>
          </Menu.SubMenu>
        )} */}
        {/* {[reportTypes.PivotTable].includes(reportType) && !md.global.Account.isPortal && (
          <Menu.Item
            className="pLeft10"
            onClick={() => {
              const { filters = [], filtersGroup = [] } = this.props.exportData;
              const printFilter = [filters, filtersGroup].filter(n => !_.isEmpty(n));
              this.handleUpdateDropdownVisible(false);
              sessionStorage.setItem(`printFilter-${report.id}`, JSON.stringify(printFilter));
              window.open(`/printPivotTable/${report.id}/${encodeURIComponent(themeColor || '')}`);
            }}
          >
            <div className="flexRow valignWrapper">
              <Icon className="Gray_9e Font18 mLeft5 mRight5" icon="print" />
              <span>{_l('打印')}</span>
            </div>
          </Menu.Item>
        )} */}
        {isMove && (
          <Fragment>
            <Divider className="mTop5 mBottom5" />
            <Menu.Item className="pLeft10" onClick={this.handleUpdateOwnerId}>
              <div className="flexRow valignWrapper">
                <Icon className="Gray_9e Font18 mLeft5 mRight5" icon={ownerId ? 'worksheet_public' : 'minus-square'} />
                <span>{ownerId ? _l('转为公共图表') : _l('从公共中移出')}</span>
              </div>
            </Menu.Item>
            <Menu.SubMenu
              popupClassName="chartMenu"
              title={_l('复制到')}
              icon={<Icon className="Gray_9e Font18 mRight5" icon="content-copy" />}
              popupOffset={[0, 0]}
            >
              <Menu.Item
                style={{ width: 180 }}
                className="pLeft20"
                onClick={this.handleCopy}
              >
                <div className="flexRow valignWrapper">{_l('当前统计')}</div>
              </Menu.Item>
              {permissionType !== 2 && (
                <Menu.Item
                  style={{ width: 180 }}
                  className="pLeft20"
                  onClick={() => {
                    this.setState({ showPageMove: true });
                    this.handleUpdateDropdownVisible(false);
                  }}
                >
                  <div className="flexRow valignWrapper">{_l('自定义页面')}</div>
                </Menu.Item>
              )}
            </Menu.SubMenu>
          </Fragment>
        )}
        {onRemove && (
          <Fragment>
            <Divider className="mTop5 mBottom5" />
            <Menu.Item className="pLeft10" onClick={this.handleDelete}>
              <div className="flexRow valignWrapper">
                <Icon className="Gray_9e Font18 mLeft5 mRight5" icon="task-new-delete" />
                <span>{_l('删除')}</span>
              </div>
            </Menu.Item>
          </Fragment>
        )}
      </Menu>
    );
  }
  render() {
    const { shareVisible, showPageMove, dropdownVisible } = this.state;
    const { appId, worksheetId, report, className, permissions, isCharge, isLock, sheetVisible, permissionType } = this.props;
    return (
      <Fragment>
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          visible={dropdownVisible}
          onVisibleChange={this.handleUpdateDropdownVisible}
          overlay={this.renderOverlay()}
        >
          <Icon className={className} icon="more_horiz" />
        </Dropdown>
        {shareVisible && (
          <Share
            title={_l('分享统计图: %0', report.name)}
            from="report"
            isCharge={permissions || (isLock ? [100, 200, 1, 2, 3].includes(permissionType) : isCharge || [2].includes(permissionType))}
            params={{
              appId,
              sourceId: report.id,
              worksheetId,
              pageId: this.props.pageId,
              title: report.name,
            }}
            getCopyContent={(type, url) => url}
            onClose={() => this.setState({ shareVisible: false })}
          />
        )}
        {showPageMove && (
          <PageMove
            appId={appId}
            reportId={report.id}
            onCancel={() => {
              this.setState({ showPageMove: false });
            }}
          />
        )}
      </Fragment>
    );
  }
}
