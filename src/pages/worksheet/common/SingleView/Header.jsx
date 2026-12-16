import React, { useEffect, Fragment, useState } from 'react';
import { bindActionCreators } from 'redux';
import { connect } from 'react-redux';
import { func, shape, element, bool } from 'prop-types';
import { VIEW_DISPLAY_TYPE } from 'worksheet/constants/enum';
import { Icon, Tooltip } from 'ming-ui';
import cx from 'classnames';
import { Button } from 'antd';
import Pagination from 'worksheet/components/Pagination';
import SearchInput from 'worksheet/components/SearchInput';
import SearchRecord from 'worksheet/views/components/SearchRecord';
import WorkSheetFilter from 'worksheet/common/WorkSheetFilter';
import styled from 'styled-components';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { permitList } from 'src/pages/FormSet/config.js';
import WorksheetDraft from 'src/pages/worksheet/common/WorksheetDraft';
import { browserIsMobile } from 'src/util';
import _ from 'lodash';
import { isPublicLink } from '../../../../components/newCustomFields/tools/utils';
import renderCellText from 'worksheet/components/CellControls/renderText';

import { canEditData, canEditApp } from 'worksheet/redux/actions/util';
import { exportSheet } from 'worksheet/common/ExportSheet';
import { importDataFromExcel } from 'worksheet/common/WorksheetBody/ImportDataFromExcel';
import { filterHidedControls } from 'worksheet/util';
import api from 'api/homeApp';

import { addNewRecord, loadDraftDataCount, clearChartId } from 'worksheet/redux/actions';
import { setHighLightOfRows } from 'worksheet/redux/actions/sheetview';
import 'src/pages/worksheet/worksheet.less';

const Con = styled.div`
  display: flex;
  padding: 6px 0;
  align-items: center;
`;

const Flex = styled.div`
  flex: 1;
`;
const EmbedAddRecord = styled.div`
  cursor: pointer;
  i {
    color: #757575;
  }
  &:hover {
    color: #2196f3;
    i {
      color: #2196f3;
    }
  }
`;

const isMobile = browserIsMobile();

function Header(props) {
  const { headerLeft, headerRight } = props;
  const {
    maxCount,
    forcePageSize,
    worksheetInfo,
    view,
    searchData,
    sheetViewData,
    showAsSheetView,
    sheetFetchParams,
    sheetSwitchPermit,
    fromEmbed = false,
    isViewLand = false,
  } = props;
  const {
    changePageSize,
    changePageIndex,
    updateFiltersWithView,
    updateSearchRecord,
    refreshSheet,
    openNewRecord,
    setHighLightOfRows,
    draftDataCount,
    loadDraftDataCount,
    chartId,
    controls,
    clearChartId,
    sheetViewConfig,
    filters,
    quickFilter,
    navGroupFilters,
  } = props;
  const { count, rowsSummary } = sheetViewData;
  const { pageIndex, pageSize, sortControls } = sheetFetchParams;
  const { worksheetId, desc, projectId, allowAdd, entityName, name, roleType, advancedSetting = {}, appId } = worksheetInfo;
  const { allWorksheetIsSelected, sheetSelectedRows, sheetHiddenColumns } = sheetViewConfig;
  const canNewRecord = isOpenPermit(permitList.createButtonSwitch, sheetSwitchPermit) && allowAdd;

  const [appPkg, setAppPkg] = useState({});
  const isCharge = canEditData(_.get(appPkg, 'permissionType'));

  const isDelCustomize = () => {
    const isCustomize = ['customize'].includes(VIEW_DISPLAY_TYPE[view.viewType]);
    return isCustomize && !_.get(view, 'pluginInfo.id');
  };

  const canExport = () => {
    if (isDelCustomize()) {
      return false;
    }
    return isOpenPermit(permitList.viewExportSwitch, sheetSwitchPermit, view.viewId);
  };

  const canImport = () => {
    if (isDelCustomize()) {
      return false;
    }
    return isOpenPermit(permitList.importSwitch, sheetSwitchPermit) && allowAdd;
  };

  const handleExport = () => {
    if (window.isPublicApp) {
      alert(_l('预览模式下，不能操作'), 3);
      return;
    }
    const hasCharge = isCharge;
    exportSheet({
      sheetHiddenColumns,
      allCount: count,
      allWorksheetIsSelected,
      appId: appId,
      exportView: view,
      worksheetId: worksheetId,
      projectId: projectId,
      chartId,
      searchArgs: filters,
      selectRowIds: sheetSelectedRows.map(item => item.rowid),
      sheetSwitchPermit,
      columns: hasCharge
        ? controls.filter(item => {
            return item.controlId !== 'rowid';
          })
        : filterHidedControls(controls, view.controls, false).filter(item => {
            return (
              ((item.controlPermissions && item.controlPermissions[0] === '1') || !item.controlPermissions) &&
              item.controlId !== 'rowid'
            );
          }),
      downLoadUrl: worksheetInfo.downLoadUrl,
      worksheetSummaryTypes: rowsSummary.types,
      quickFilter,
      navGroupFilters,
      sortControls,
      isCharge: hasCharge,
      // 支持列统计结果
      hideStatistics: false,
    });
  };

  const handleImport = () => {
    if (window.isPublicApp) {
      alert(_l('预览模式下，不能操作'), 3);
      return;
    }
    importDataFromExcel({
      isCharge: canEditData(_.get(appPkg, 'permissionType')) || canEditApp(_.get(appPkg, 'permissionType')),
      appId,
      worksheetId: worksheetId,
      worksheetName: name,
    });
  };

  useEffect(() => {
    if (advancedSetting.closedrafts !== '1' && appId && worksheetId) {
      loadDraftDataCount({ appId, worksheetId });
    }
  }, [worksheetId]);

  useEffect(() => {
    if (!appId) return;
    api
      .getApp(
        {
          appId,
          getSection: true,
          getManager: true,
          getLang: true,
        },
        { silent: true },
      )
      .then(data => {
        // 同步应用信息至工作表
        const appDetail = _.pick(data, [
          'navColor',
          'iconColor',
          'lightColor',
          'iconUrl',
          'projectId',
          'name',
          'id',
          'fixed',
          'fixRemark',
          'fixAccount',
          'isLock',
          'permissionType',
          'appDisplay',
          'webMobileDisplay',
          'pcDisplay',
          'pcNaviStyle',
          'currentPcNaviStyle',
          'themeType',
          'viewHideNavi',
          'managers',
          'selectAppItemType',
          'debugRole',
        ]);
        setAppPkg(appDetail);
      });
  }, [appId]);

  const viewType = String(view.viewType);

  const handleSearchData = () => {
    if (!searchData) return;

    const controls = _.get(worksheetInfo, 'template.controls') || [];
    const titleField = controls.find(m => m.controlId === searchData.queryKey);
    const searchRecordData = searchData.data.map(l => {
      return {
        ...l,
        [searchData.queryKey]: renderCellText({
          ...titleField,
          value: searchData.queryKey ? l[searchData.queryKey] : undefined,
        }),
      };
    });

    return searchRecordData;
  };

  if (isMobile) {
    return (
      <Con className="SingleViewHeader mobile">
        {headerLeft}
        <Flex />
        {isOpenPermit(permitList.createButtonSwitch, sheetSwitchPermit) && allowAdd && (
          <Icon
            icon="plus"
            className="addRecord Font20 Gray_9e"
            onClick={() => {
              const { appId, worksheetId } = worksheetInfo;
              const { viewId } = view;
              window.mobileNavigateTo && window.mobileNavigateTo(`/mobile/addRecord/${appId}/${worksheetId}/${viewId}`);
            }}
          />
        )}
        {headerRight}
      </Con>
    );
  }

  return (
    <Con className={cx('SingleViewHeader', { Border0: !_.isEmpty(view.fastFilters) })}>
      {isOpenPermit(permitList.createButtonSwitch, sheetSwitchPermit) &&
        allowAdd &&
        fromEmbed &&
        !_.isEmpty(view) &&
        !isPublicLink() && (
          <EmbedAddRecord className="addRecord flexCenter Block" onClick={openNewRecord}>
            <Icon icon="plus" className="Font14 mRight2" />
            <span className="Bold Font14">{_l('添加%0', entityName)}</span>
          </EmbedAddRecord>
        )}
      {headerLeft}
      <Flex />
      {[VIEW_DISPLAY_TYPE.structure, VIEW_DISPLAY_TYPE.gunter].includes(viewType) &&
      _.get(view, 'advancedSetting.hierarchyViewType') !== '3' && !showAsSheetView ? (
        <SearchRecord
          queryKey={searchData.queryKey}
          data={handleSearchData()}
          onSearch={record => {
            updateSearchRecord(view, record);
          }}
          onClose={() => {
            updateSearchRecord(view, null);
          }}
        >
          <Tooltip popupPlacement="bottom" text={<span>{_l('查找')}</span>}>
            <Icon icon="search" className="Gray_9e Font22 pointer ThemeHoverColor3 mTop2 mRight15" />
          </Tooltip>
        </SearchRecord>
      ) : (
        <SearchInput
          className="queryInput"
          onOk={value => {
            updateFiltersWithView({ keyWords: (value || '').trim() });
          }}
          onClear={() => {
            updateFiltersWithView({ keyWords: '' });
          }}
        />
      )}

      {isViewLand && !(String(_.get(view, 'viewType')) === '2' && _.get(view, 'advancedSetting.hierarchyViewType') === '3') && (
          <Fragment>
            {chartId ? (
              <span className={cx('worksheetFilterBtn ThemeColor3 ThemeBGColor6 active')}>
                <i className="icon icon-worksheet_filter" />
                <span className="selectedFilterName ellipsis">{_l('来自统计图的筛选')}</span>
                <i
                  className="icon icon-close resetFilterBtn ThemeHoverColor2"
                  onClick={() => {
                    location.search = '';
                  }}
                />
              </span>
            ) : (
              <WorkSheetFilter
                className="mRight16 mTop1"
                chartId={chartId}
                isCharge={isCharge}
                appPkg={appPkg}
                sheetSwitchPermit={sheetSwitchPermit}
                appId={appId}
                viewId={view.viewId}
                projectId={projectId}
                worksheetId={worksheetId}
                columns={controls}
                filterResigned={false} // 筛选---人员层不显示离职栏
                onChange={({ searchType, filterControls }) => {
                  updateFiltersWithView({ searchType, filterControls });
                }}
                clearChartId={clearChartId}
              />
            )}
          </Fragment>
        )}
      {advancedSetting.closedrafts !== '1' && isViewLand && (
        <WorksheetDraft
          showFillNext={true}
          appId={appId}
          view={view}
          worksheetInfo={worksheetInfo}
          sheetSwitchPermit={sheetSwitchPermit}
          isCharge={isCharge}
          needCache={false}
          draftDataCount={draftDataCount}
          addNewRecord={props.addNewRecord}
          allowAdd={canNewRecord}
          setHighLightOfRows={setHighLightOfRows}
        />
      )}
      {isViewLand && canImport() && (
        <Tooltip popupPlacement="bottom" text={<span>{_l('导入')}</span>}>
          <Icon
            icon="restart"
            className="Gray_9e Font20 pointer mRight16"
            onClick={handleImport}
          />
        </Tooltip>
      )}
      {isViewLand && canExport() && (
        <Tooltip popupPlacement="bottom" text={<span>{_l('导出')}</span>}>
          <Icon
            icon="download"
            className="Gray_9e Font20 pointer mRight16"
            onClick={handleExport}
          />
        </Tooltip>
      )}
      <Tooltip popupPlacement="bottom" text={<span>{_l('刷新')}</span>}>
        <Icon
          icon="task-later"
          className="Gray_9e Font20 pointer mLeft2 mRight2"
          onClick={() => {
            refreshSheet(view);
          }}
        />
      </Tooltip>
      {(showAsSheetView || viewType === VIEW_DISPLAY_TYPE.sheet) && (
        <Pagination
          allowChangePageSize={!forcePageSize}
          className="pagination"
          pageIndex={pageIndex}
          pageSize={forcePageSize || pageSize}
          allCount={count}
          maxCount={maxCount}
          changePageSize={changePageSize}
          changePageIndex={changePageIndex}
          onPrev={() => {
            changePageIndex(pageIndex - 1);
          }}
          onNext={() => {
            changePageIndex(pageIndex + 1);
          }}
        />
      )}
      {canNewRecord && !fromEmbed && (
        <Button
          type="primary"
          shape="round"
          className="mLeft15 addRecord"
          icon={<Icon icon="plus" className="mRight2" />}
          onClick={openNewRecord}
        >
          {entityName}
        </Button>
      )}
      {headerRight}
    </Con>
  );
}

Header.propTypes = {
  headerLeft: element,
  headerRight: element,
  sheetViewData: shape({}),
  showAsSheetView: bool,
  sheetFetchParams: shape({}),
  changePageSize: func,
  changePageIndex: func,
  updateFiltersWithView: func,
  updateSearchRecord: func,
  refreshSheet: func,
  openNewRecord: func,
};

export default connect(
  state => ({
    controls: state.sheet.controls,
    chartId: state.sheet.base.chartId,
    draftDataCount: state.sheet.draftDataCount,
    sheetViewConfig: state.sheet.sheetview.sheetViewConfig,
    filters: state.sheet.filters,
    quickFilter: state.sheet.quickFilter,
    navGroupFilters: state.sheet.navGroupFilters,
  }),
  dispatch =>
    bindActionCreators(
      {
        addNewRecord,
        setHighLightOfRows,
        loadDraftDataCount,
        clearChartId,
      },
      dispatch,
    ),
)(Header);
