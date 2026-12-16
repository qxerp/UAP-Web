import React, { Component } from 'react';
import { connect } from 'react-redux';
import * as actions from 'mobile/RecordList/redux/actions';
import * as worksheetActions from 'src/pages/worksheet/redux/actions';
import { bindActionCreators } from 'redux';
import { ActivityIndicator, Flex } from 'antd-mobile';
import Loadable from 'react-loadable';
import GroupFilter from '../GroupFilter';
import State from '../State';
import worksheetAjax from 'src/api/worksheet';
import { VIEW_TYPE_ICON, VIEW_DISPLAY_TYPE } from 'src/pages/worksheet/constants/enum';
import { emitter } from 'worksheet/util';
import _ from 'lodash';

const { board, sheet, calendar, gallery, structure, gunter, detail, customize, resource, map } = VIEW_DISPLAY_TYPE;

const loadView = loader =>
  Loadable({
    loader,
    loading: () => (
      <Flex justify="center" align="center" className="h100">
        <ActivityIndicator size="large" />
      </Flex>
    ),
  });

const TYPE_TO_COMP = {
  [sheet]: loadView(() => import(/* webpackChunkName: "mobile-sheet-view" */ './SheetView')),
  [structure]: loadView(() => import(/* webpackChunkName: "mobile-hierarchy-view" */ './HierarchyView')),
  [board]: loadView(() => import(/* webpackChunkName: "mobile-board-view" */ './BoardView')),
  [gallery]: loadView(() => import(/* webpackChunkName: "mobile-gallery-view" */ './GalleryView')),
  [calendar]: loadView(() => import(/* webpackChunkName: "mobile-calendar-view" */ './CalendarView')),
  [gunter]: loadView(() => import(/* webpackChunkName: "mobile-gunter-view" */ './GunterView')),
  [detail]: loadView(() => import(/* webpackChunkName: "mobile-detail-view" */ './DetailView')),
  [resource]: loadView(() => import(/* webpackChunkName: "mobile-resource-view" */ './ResourceView')),
  [map]: loadView(() => import(/* webpackChunkName: "mobile-map-view" */ './MapView')),
  [customize]: loadView(() => import(/* webpackChunkName: "mobile-custom-widget-view" */ './CustomWidgetView')),
};

class View extends Component {
  constructor(props) {
    super(props);
  }
  componentDidMount() {
    if (this.props.mobileNavGroupFilters.length) {
      this.props.fetchSheetRows({ navGroupFilters: this.props.mobileNavGroupFilters });
    } else {
      this.props.fetchSheetRows();
    }
    emitter.addListener('MOBILE_RELOAD_SHEETVIVELIST', this.refreshList);
  }
  componentWillReceiveProps(nextProps) {
    if (!_.isEqual(this.props.mobileNavGroupFilters, nextProps.mobileNavGroupFilters)) {
      this.props.fetchSheetRows({ navGroupFilters: nextProps.mobileNavGroupFilters });
    }
  }
  refreshList = ({ worksheetId, recordId }) => {
    const { view, base = {}, currentSheetRows = [] } = this.props;

    if (worksheetId === base.worksheetId && _.find(currentSheetRows, r => r.rowid === recordId)) {
      worksheetAjax
        .getRowDetail({
          checkView: true,
          getType: 1,
          rowId: recordId,
          viewId: view.viewId,
          worksheetId: base.worksheetId,
        })
        .then(row => {
          if (!row.isViewData) {
            const temp = _.filter(currentSheetRows, v => v.rowid !== recordId);
            this.props.changeMobileSheetRows(temp);
          }
        });
    }
  };
  renderError() {
    return (
      <Flex
        className="withoutRows flex"
        direction="column"
        justify="center"
        align="center"
        style={{ backgroundColor: '#f5f5f5' }}
      >
        <i className="icon icon-computer" style={{ fontSize: 100 }} />
        <div className="Font17 mTop12">{_l('移动端暂不支持此视图')}</div>
        <div className="Font17">{_l('请前往电脑端进行查看')}</div>
      </Flex>
    );
  }
  render() {
    const { view, viewResultCode, base, isCharge, appNaviStyle, hasDebugRoles, controls, sheetSwitchPermit } =
      this.props;

    const { viewType, advancedSetting = {} } = view;

    if (viewType === 2 && advancedSetting.hierarchyViewType === '3') {
      return this.renderError();
    }

    if (viewResultCode !== 1) {
      return <State resultCode={viewResultCode} type="view" />;
    }

    if (_.isEmpty(view)) {
      return null;
    }

    const Component = TYPE_TO_COMP[String(view.viewType)];
    const viewProps = {
      ...base,
      isCharge,
      view,
      hasDebugRoles,
      appNaviStyle,
      controls,
      sheetSwitchPermit,
    };

    let hasGroupFilter =
      view.viewId === base.viewId &&
      !_.isEmpty(view.navGroup) &&
      view.navGroup.length > 0 &&
      !location.search.includes('chartId') &&
      _.includes([sheet, gallery, map], String(view.viewType)); // 是否存在分组列表

    if (hasGroupFilter) {
      return (
        <div className="overflowHidden flex Relative mobileView">
          <GroupFilter
            {...this.props}
            changeMobielSheetLoading={this.props.changeMobielSheetLoading}
            groupId={this.props.base.groupId}
          />
        </div>
      );
    }
    return (
      <div className="overflowHidden flex mobileView flexColumn Relative">
        <Component {...viewProps} />
      </div>
    );
  }
}

export default connect(
  state => ({
    ..._.pick(state.mobile, [
      'base',
      'isCharge',
      'worksheetInfo',
      'viewResultCode',
      'mobileNavGroupFilters',
      'batchOptVisible',
      'appColor',
      'currentSheetRows',
    ]),
    controls: state.sheet.controls,
    views: state.sheet.views,
    ...state.sheet,
    sheetSwitchPermit: state.mobile.sheetSwitchPermit,
  }),
  dispatch =>
    bindActionCreators(
      {
        ..._.pick({ ...actions, ...worksheetActions }, [
          'fetchSheetRows',
          'getNavGroupCount',
          'changeMobielSheetLoading',
          'updateMobileViewPermission',
          'addNewRecord',
          'openNewRecord',
          'changeBatchOptVisible',
          'changeMobileGroupFilters',
          'unshiftSheetRow',
          'changeMobileSheetRows',
          'updateGroupFilter',
        ]),
      },
      dispatch,
    ),
)(View);
