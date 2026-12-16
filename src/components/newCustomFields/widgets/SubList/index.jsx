import React from 'react';
import PropTypes from 'prop-types';
import ChildTable from 'worksheet/components/ChildTable';
import RecordInfoContext from 'worksheet/common/recordInfo/RecordInfoContext';
import sheetAjax from 'src/api/worksheet';
import publicWorksheetAjax from 'src/api/publicWorksheet';
import { isRelateRecordTableControl, replaceControlsTranslateInfo } from 'worksheet/util';
import { controlState } from 'src/components/newCustomFields/tools/utils';
import { FROM } from '../../tools/config';
import autobind from 'core-decorators/lib/autobind';
import { browserIsMobile } from 'src/util';
import { formatSearchConfigs } from 'src/pages/widgetConfig/util';
import _ from 'lodash';
import { ADD_EVENT_ENUM } from 'src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.js';
import { filterControlsByFlowNode } from 'src/util/filterControls';

export default class SubList extends React.Component {
  static contextType = RecordInfoContext;
  static propTypes = {
    from: PropTypes.number,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.shape({})]),
    worksheetId: PropTypes.string,
    recordId: PropTypes.string,
    dataSource: PropTypes.string,
    formData: PropTypes.arrayOf(PropTypes.shape({})),
    registerCell: PropTypes.func,
    onChange: PropTypes.func,
  };

  childTable = React.createRef();

  constructor(props) {
    super(props);
    this.state = {
      loading: true,
    };
    this.debounceChange = _.debounce(this.props.onChange, 500);
  }
  componentDidMount() {
    if (_.isFunction(this.props.triggerCustomEvent)) {
      this.props.triggerCustomEvent(ADD_EVENT_ENUM.SHOW);
    }
  }
  componentDidMount() {
    this.loadWorksheetInfo(this.props.dataSource);
  }

  get publicLinkId() {
    try {
      return (
        /\/public\/workflow/.test(location.pathname) &&
        decodeURIComponent(location.pathname)
          .split(' ')[0]
          .match(/\/public\/workflow\/(\w{24})/)[1]
      );
    } catch (err) {
      return;
    }
  }

  loadWorksheetInfo(worksheetId) {
    const { appId, recordId, controlId, value, updateRelationControls = () => {} } = this.props;
    const controlPermission = controlState({ ...this.props }, this.props.from);
    const args = { worksheetId, getTemplate: true, getRules: true };
    const { instanceId, workId, currentWork } = browserIsMobile()
      ? this.props.mobileApprovalRecordInfo || {}
      : _.get(this, 'context.recordBaseInfo') || {};
    const linkId = this.publicLinkId;

    let getWorksheetInfoPromise;
    let getQueryBySheetIdPromise = sheetAjax.getQueryBySheetId;
    if (window.isPublicApp && window.subListSheetConfig[controlId] && window.subListSheetConfig[controlId].sheetInfo) {
      const { sheetInfo, subQueryConfigs = [] } = window.subListSheetConfig[controlId];

      // 如果是预览模式，直接使用元数据显示，不请求接口，因为还没有保存
      getWorksheetInfoPromise = () =>
        new Promise(resolve => {
          resolve(sheetInfo);
        });

      getQueryBySheetIdPromise = () => {
        return new Promise(resolve => {
          resolve({
            queries: subQueryConfigs.map(({ templates, ...q }) => q),
            templates: _.mapValues(_.groupBy(subQueryConfigs, 'sourceId'), o => _.get(o, '[0].templates[0].controls')),
          });
        });
      };
    } else if (linkId) {
      args.linkId = linkId;
      args.controlId = controlId;
      getWorksheetInfoPromise = sheetAjax.getWorksheetInfoByWorkItem;
    } else if (recordId && instanceId && workId) {
      // args.instanceId = instanceId;
      // args.workId = workId;
      args.controlId = controlId;
      getWorksheetInfoPromise = sheetAjax.getWorksheetInfo;
    } else if (this.props.from !== FROM.PUBLIC_ADD || _.get(window, 'shareState.isPublicFormPreview')) {
      getWorksheetInfoPromise = sheetAjax.getWorksheetInfo;
    } else {
      getWorksheetInfoPromise = publicWorksheetAjax.getWorksheetInfo;
    }
    args.relationWorksheetId = this.props.worksheetId;
    Promise.all([getWorksheetInfoPromise(args), getQueryBySheetIdPromise({ worksheetId })]).then(
      ([info, queryRes]) => {
        if (info.worksheetDeleted || info.resultCode === 4) {
          this.setState({ loading: false, sourceWorksheetDeleted: true });
          return;
        }
        let isWorkflow = ((instanceId && workId) || linkId);
        let subFormProperty;
        const workflowSetting = {};
        if (isWorkflow) {
          subFormProperty = currentWork.flowNode.formProperties.find(p => p.id === controlId);
          isWorkflow = !!(subFormProperty && subFormProperty.workflow);
        }

        if (!_.isObject(value) && isWorkflow) {
          info.template.controls = filterControlsByFlowNode(_.get(info, 'template.controls') || [], {
            addNotAllowView: currentWork.flowNode.addNotAllowView,
            formProperties: subFormProperty.subFormProperties,
          }) || [];

          workflowSetting.allowadd = subFormProperty.allowAdd;
          workflowSetting.allowcancel = subFormProperty.allowCancel;
          workflowSetting.allowedit = subFormProperty.allowEdit;

          updateRelationControls(
            worksheetId,
            info.template.controls.filter(c => c.controlId !== 'rowid'),
          );
        }
        this.setState({
          loading: false,
          isWorkflow,
          workflowSetting,
          searchConfig: formatSearchConfigs(queryRes),
          controls: replaceControlsTranslateInfo(
            appId,
            (_.get(info, 'template.controls') || []).map(c => ({
              ...c,
              ...(isWorkflow
                ? {}
                : {
                    controlPermissions:
                      isRelateRecordTableControl(c) || c.type === 34
                        ? '000'
                        : controlPermission.editable
                        ? '111'
                        : '101',
                  }),
            })),
          ),
          projectId: info.projectId,
          info,
        });
      },
    );
  }

  @autobind
  handleChange({ rows, originRows = [], lastAction = {} }, mode) {
    if (mode === 'childTableDialog') {
      if (!this.childTable.current) return;

      this.childTable.current.store.dispatch({
        type: 'INIT_ROWS',
        rows,
      });
    }
    const { value, recordId, from } = this.props;
    const onChange =
      lastAction.type === 'UPDATE_ROW' && lastAction.asyncUpdate ? this.debounceChange : this.props.onChange;
    const { controls } = this.state;
    const isAdd = !recordId;
    if (lastAction.type !== 'INIT_ROWS' && lastAction.type !== 'LOAD_ROWS') {
      if (isAdd) {
        onChange({
          isAdd: true,
          controls,
          rows: rows.filter(row => !row.empty),
        });
      } else if (lastAction.type === 'CLEAR_AND_SET_ROWS') {
        onChange({
          deleted: originRows.map(r => r.rowid),
          updated: rows.map(r => r.rowid),
          controls,
          rows: rows,
        });
      } else {
        let deleted = [];
        let updated = [];
        try {
          deleted = value.deleted || lastAction.deleted || [];
          updated = value.updated || lastAction.updated || [];
        } catch (err) {}
        if (lastAction.type === 'DELETE_ROW') {
          deleted = _.uniqBy(deleted.concat(lastAction.rowid)).filter(id => !/^(temp|default)/.test(id));
        } else if (lastAction.type === 'DELETE_ROWS') {
          deleted = _.uniqBy(deleted.concat(lastAction.rowIds)).filter(id => !/^(temp|default)/.test(id));
        } else if (lastAction.type === 'ADD_ROW' || lastAction.type === 'UPDATE_ROW') {
          updated = _.uniqBy(updated.concat(lastAction.rowid));
        } else if (lastAction.type === 'ADD_ROWS') {
          updated = _.uniqBy(updated.concat(lastAction.rows.map(r => r.rowid)));
        }
        onChange({
          deleted,
          updated,
          controls,
          rows: rows,
        });
      }
    }
    if (from === 21 && lastAction.type === 'INIT_ROWS') {
      onChange({
        deleted: [],
        updated: (rows || []).map(r => r.rowid),
        controls,
        rows: rows || [],
        isDefault: true,
      });
    }
  }
  componentWillUnmount() {
    if (_.isFunction(this.props.triggerCustomEvent)) {
      this.props.triggerCustomEvent(ADD_EVENT_ENUM.HIDE);
    }
  }
  render() {
    const {
      from,
      registerCell,
      worksheetId,
      recordId,
      formData,
      disabled,
      appId,
      initSource,
      viewIdForPermit,
      sheetSwitchPermit,
      flag,
    } = this.props;
    const { controls, projectId, info, workflowSetting, sourceWorksheetDeleted } = this.state;
    if (sourceWorksheetDeleted) {
      return <div className="Red mTop10">{_l('来源工作表已删除，无法录入明细')}</div>;
    }
    // const { instanceId, workId } = browserIsMobile()
    //   ? this.props.mobileApprovalRecordInfo || {}
    //   : _.get(this, 'context.recordBaseInfo') || {};
    const control = { ...this.props, advancedSetting: { ...this.props.advancedSetting, ...workflowSetting } }; // 用工作流的高级设置覆盖子表的高级设置
    const { loading, searchConfig } = this.state;
    return (
      <div
        className="mdsubList"
        style={{ minHeight: 74, margin: '2px 0 12px', background: loading ? '#f7f7f7' : 'transparent' }}
      >
        {!loading && (
          <ChildTable
            showSearch
            showExport
            ref={this.childTable}
            // isWorkflow={((instanceId && workId) || this.linkId) && info.workflowChildTableSwitch !== false}
            isWorkflow={this.state.isWorkflow}
            initSource={initSource}
            entityName={info.entityName}
            rules={info.rules}
            registerCell={registerCell}
            appId={info.appId || appId}
            childTableType = {info.type}
            viewId={viewIdForPermit}
            from={from}
            control={control}
            controls={controls}
            recordId={recordId}
            searchConfig={searchConfig || []}
            sheetSwitchPermit={sheetSwitchPermit}
            flag={flag}
            masterData={{
              worksheetId,
              formData: formData
                .map(c => _.pick(c, ['controlId', 'type', 'value', 'options', 'attribute', 'enumDefault']))
                .filter(c => !!c.value),
            }}
            projectId={projectId}
            onChange={this.handleChange}
            mobileIsEdit={browserIsMobile() ? !disabled : undefined}
          />
        )}
      </div>
    );
  }
}
