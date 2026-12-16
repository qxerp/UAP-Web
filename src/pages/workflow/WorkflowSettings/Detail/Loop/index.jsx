import React, { Component, Fragment } from 'react';
import { ScrollView, LoadDiv, Checkbox, Dropdown, Radio, Icon } from 'ming-ui';
import { v4 as uuidv4 } from 'uuid';
import flowNode from '../../../api/flowNode';
import { DetailHeader, DetailFooter, TriggerCondition, SingleControlValue } from '../components';
import { FIELD_TYPE_LIST } from '../../enum';
import { checkConditionsIsNull } from '../../utils';
import _ from 'lodash';

const LOOP_ACTION = {
  CONDITION: '210',
  COUNT: '211',
};

const SYSTEM_PARAMETER_CONFIG = {
  index: { controlId: 'index', controlName: 'index', desc: _l('当前循环值'), defaultValue: '1' },
  start: { controlId: 'start', controlName: 'start', desc: _l('起始值'), defaultValue: '1' },
  end: { controlId: 'end', controlName: 'end', desc: _l('结束值'), defaultValue: '10' },
  step: { controlId: 'step', controlName: 'step', desc: _l('每次循环递增'), defaultValue: '1' },
};

const LOOP_SYSTEM_PARAMETER_IDS = Object.keys(SYSTEM_PARAMETER_CONFIG);

const LOOP_BREAK_TYPES = [
  { text: _l('跳出并进入下一次循环'), value: 1 },
  { text: _l('跳出并终止循环，继续后面的流程'), value: 2 },
  { text: _l('中止流程'), value: 3 },
];

const DEFAULT_FIELD = {
  fieldId: '',
  type: 0,
  enumDefault: 0,
  fieldValue: '',
  fieldValueId: '',
  nodeId: '',
};

export default class Loop extends Component {
  constructor(props) {
    super(props);
    this.state = {
      data: {},
      saveRequest: false,
      errorItems: {},
    };
  }

  componentDidMount() {
    this.getNodeDetail(this.props);
  }

  componentWillReceiveProps(nextProps) {
    if (nextProps.selectNodeId !== this.props.selectNodeId) {
      this.getNodeDetail(nextProps);
    }

    if (
      nextProps.selectNodeName &&
      nextProps.selectNodeName !== this.props.selectNodeName &&
      nextProps.selectNodeId === this.props.selectNodeId &&
      !_.isEmpty(this.state.data)
    ) {
      this.updateSource({ name: nextProps.selectNodeName });
    }
  }

  getNodeDetail(props, obj = {}) {
    const { processId, selectNodeId, selectNodeType, flowNodeMap = {} } = props;
    const { data } = this.state;

    flowNode
      .getNodeDetail({
        processId,
        nodeId: selectNodeId,
        flowNodeType: selectNodeType,
        selectNodeId: obj.selectNodeId,
        appId: obj.subProcessId,
      })
      .then(result => {
        const currentNode = flowNodeMap[selectNodeId] || {};
        const actionId = this.resolveLoopActionId(result, currentNode);
        const defaultNode = _.findLast(result.flowNodeList || [], item => item.nodeId && (item.appId || item.appName));

        result.actionId = actionId;
        result.selectNodeId = result.selectNodeId || (defaultNode || {}).nodeId;
        result.maxLoopCount = result.maxLoopCount || 100;
        result.passTrigger = result.passTrigger !== false;
        result.breakType = result.breakType || 1;
        result.subProcessVariables = this.formatLoopVariables(result.subProcessVariables || [], actionId);
        result.fields = this.initLoopFields(result.fields || [], result);

        this.setState({
          data: _.isEmpty(obj) ? result : { ...result, name: data.name },
          errorItems: {},
        });
      });
  }

  resolveLoopActionId(data = {}, currentNode = {}) {
    const actionId = String(data.actionId || currentNode.actionId || '');

    if (_.includes([LOOP_ACTION.CONDITION, LOOP_ACTION.COUNT], actionId)) {
      return actionId;
    }

    if (_.includes([data.name, currentNode.name], _l('循环指定次数'))) {
      return LOOP_ACTION.COUNT;
    }

    return LOOP_ACTION.CONDITION;
  }

  updateSource = (obj, callback = () => {}) => {
    this.props.haveChange(true);
    this.setState({ data: Object.assign({}, this.state.data, obj) }, callback);
  };

  getRequiredSystemIds(actionId = this.state.data.actionId) {
    return actionId === LOOP_ACTION.CONDITION ? ['index'] : ['start', 'end', 'step'];
  }

  formatLoopVariables(variables, actionId) {
    const requiredSystemIds = this.getRequiredSystemIds(actionId);
    const customVariables = variables.filter(item => !_.includes(LOOP_SYSTEM_PARAMETER_IDS, item.controlId));
    const systemVariables = requiredSystemIds.map(id => {
      const config = SYSTEM_PARAMETER_CONFIG[id];
      const saved = _.find(variables, item => item.controlId === id) || {};

      return {
        ...saved,
        type: 6,
        enumDefault: 0,
        processVariableType: 0,
        system: true,
        controlId: id,
        controlName: config.controlName,
        desc: saved.desc || config.desc,
      };
    });

    return systemVariables.concat(customVariables);
  }

  initLoopFields(fields, data) {
    let clonedFields = _.cloneDeep(fields || []);
    const requiredSystemIds = this.getRequiredSystemIds(data.actionId);

    clonedFields = clonedFields.filter(item => !_.includes(LOOP_SYSTEM_PARAMETER_IDS, item.fieldId) || _.includes(requiredSystemIds, item.fieldId));

    requiredSystemIds.forEach(id => {
      const config = SYSTEM_PARAMETER_CONFIG[id];
      if (!_.find(clonedFields, field => field.fieldId === id)) {
        clonedFields.push({
          ...DEFAULT_FIELD,
          fieldId: id,
          type: 6,
          enumDefault: 0,
          fieldValue: config.defaultValue,
        });
      }
    });

    return clonedFields;
  }

  addLoopVariable = () => {
    const { data } = this.state;
    const subProcessVariables = (data.subProcessVariables || []).concat([
      {
        type: 2,
        controlName: '',
        desc: '',
        enumDefault: 0,
        controlId: uuidv4(),
        processVariableType: 0,
      },
    ]);

    this.updateSource({ subProcessVariables });
  };

  updateLoopVariable(controlId, obj) {
    const { data, errorItems } = this.state;
    const subProcessVariables = (data.subProcessVariables || []).map(item =>
      item.controlId === controlId ? { ...item, ...obj } : item,
    );

    this.setState({
      errorItems: Object.assign({}, errorItems, {
        [controlId]: this.getVariableNameError(controlId, obj.controlName),
      }),
    });
    this.updateSource({ subProcessVariables });
  }

  removeLoopVariable(controlId) {
    const { data, errorItems } = this.state;
    const subProcessVariables = (data.subProcessVariables || []).filter(item => item.controlId !== controlId);
    const fields = (data.fields || []).filter(item => item.fieldId !== controlId);

    errorItems[controlId] = '';
    this.setState({ errorItems });
    this.updateSource({ subProcessVariables, fields });
  }

  getVariableNameError(controlId, controlName = '') {
    const { data } = this.state;
    const list = (data.subProcessVariables || []).filter(item => !item.system);

    if (!controlName) {
      return '';
    }

    if (!/^[a-zA-Z]{1}\w*$/.test(controlName)) {
      return 1;
    }

    return list.filter(item => item.controlId !== controlId && item.controlName === controlName).length ? 2 : '';
  }

  getLoopField(control) {
    const fields = _.cloneDeep(this.state.data.fields || []);
    let index = fields.findIndex(item => item.fieldId === control.controlId);

    if (index < 0) {
      fields.push({
        ...DEFAULT_FIELD,
        fieldId: control.controlId,
        type: control.type,
        enumDefault: control.enumDefault,
        fieldValue: (SYSTEM_PARAMETER_CONFIG[control.controlId] || {}).defaultValue || '',
      });
      index = fields.length - 1;
    }

    return { fields, index, item: fields[index] };
  }

  renderVariableValue(control) {
    const { data } = this.state;
    const { fields, index, item } = this.getLoopField(control);

    return (
      <SingleControlValue
        showClear
        showCurrent
        companyId={this.props.companyId}
        processId={this.props.processId}
        relationId={this.props.relationId}
        selectNodeId={this.props.selectNodeId}
        controls={data.subProcessVariables}
        formulaMap={data.formulaMap}
        fields={fields}
        updateSource={({ fields }) => this.updateSource({ fields })}
        filterType={0}
        item={item}
        i={index}
      />
    );
  }

  onSave = () => {
    const { data, saveRequest, errorItems } = this.state;
    const {
      name = '',
      selectNodeId,
      subProcessId,
      nextExecute,
      fields,
      operateCondition,
      maxLoopCount,
      passTrigger,
      breakType,
      subProcessVariables,
    } = data;
    const subProcessVariablesForSave = this.formatLoopVariables(subProcessVariables || [], data.actionId);
    const fieldsForSave = this.initLoopFields(fields || [], data);

    if (!selectNodeId) {
      alert(_l('循环节点前需要有可用的数据对象'), 2);
      return;
    }

    if (data.actionId === LOOP_ACTION.CONDITION && checkConditionsIsNull(operateCondition || [])) {
      alert(_l('退出条件的判断值不能为空'), 2);
      return;
    }

    if (
      data.actionId === LOOP_ACTION.COUNT &&
      _.find(
        this.getRequiredSystemIds(data.actionId),
        id => !_.find(fieldsForSave, item => item.fieldId === id && (item.fieldValue || item.fieldValueId)),
      )
    ) {
      alert(_l('结束值不能为空'), 2);
      return;
    }

    if (_.find(errorItems, item => item)) {
      alert(_l('有参数配置错误'), 2);
      return;
    }

    if ((subProcessVariablesForSave || []).filter(item => !item.system && !item.controlName).length) {
      alert(_l('参数名称不能为空'), 2);
      return;
    }

    if (saveRequest) {
      return;
    }

    flowNode
      .saveNode({
        processId: this.props.processId,
        nodeId: this.props.selectNodeId,
        flowNodeType: this.props.selectNodeType,
        actionId: data.actionId,
        name: name.trim(),
        selectNodeId,
        subProcessId,
        nextExecute,
        fields: fieldsForSave,
        operateCondition: data.actionId === LOOP_ACTION.CONDITION ? operateCondition : [],
        maxLoopCount: maxLoopCount || 100,
        passTrigger,
        breakType,
        subProcessVariables: subProcessVariablesForSave,
      })
      .then(result => {
        this.props.updateNodeData(result);
        this.props.closeDetail();
      });

    this.setState({ saveRequest: true });
  };

  renderLoopParameters() {
    const { data, errorItems } = this.state;
    const variables = this.formatLoopVariables(data.subProcessVariables || [], data.actionId);
    const typeList = FIELD_TYPE_LIST.filter(item => _.includes([2, 6, 16, 26, 27, 48], item.value));

    return (
      <Fragment>
        <div className="Font13 bold">{_l('参数设置')}</div>
        <div className="Font13 Gray_9e mTop10">
          {data.actionId === LOOP_ACTION.CONDITION
            ? _l('定义循环中使用的参数，每次循环可以使用前一次循环中更新的参数值。“index”参数每次循环后自动加1。')
            : _l('定义循环中使用的参数，每次循环可以使用前一次循环中更新的参数值。“start”参数每次循环自动增加“step”的值。')}
        </div>
        <div className="mTop15" style={{ minWidth: 760 }}>
          <div className="flexRow Gray_75 Font13">
            <div style={{ width: 120 }}>{_l('参数类型')}</div>
            <div className="mLeft10" style={{ width: 180 }}>{_l('参数名称')}</div>
            <div className="mLeft10" style={{ width: 180 }}>{_l('说明')}</div>
            <div className="mLeft10 flex">{_l('参数值')}</div>
            <div style={{ width: 66 }} />
          </div>
          {variables.map(control => (
            <div className="flexRow alignItemsCenter mTop12 relative" key={control.controlId}>
              <Dropdown
                style={{ width: 120 }}
                menuStyle={{ width: '100%' }}
                data={typeList}
                value={control.type}
                disabled={!!control.system}
                border
                onChange={type =>
                  this.updateLoopVariable(control.controlId, {
                    type,
                    enumDefault: _.includes([26, 27], type) ? 1 : 0,
                  })
                }
              />
              <input
                className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 mLeft10"
                style={{ width: 160, height: 34 }}
                disabled={!!control.system}
                value={control.controlName}
                placeholder={_l('参数名称')}
                onChange={e => this.updateLoopVariable(control.controlId, { controlName: e.target.value.trim() })}
              />
              <input
                className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 mLeft10"
                style={{ width: 160, height: 34 }}
                disabled={!!control.system}
                value={control.desc || ''}
                placeholder={_l('说明')}
                onChange={e => this.updateLoopVariable(control.controlId, { desc: e.target.value })}
              />
              <div className="mLeft10 flex">{this.renderVariableValue(control)}</div>
              <div className="flexRow alignItemsCenter justifyContentCenter" style={{ width: 66 }}>
                {!control.system && (
                  <Icon
                    icon="task-new-delete"
                    className="Font16 Gray_9e pointer"
                    onClick={() => this.removeLoopVariable(control.controlId)}
                  />
                )}
              </div>
              {errorItems[control.controlId] && (
                <div className="parameterErrorMessage" style={{ left: 130 }}>
                  {errorItems[control.controlId] === 1 ? _l('非法字符') : _l('参数名称不允许重复')}
                  <i className="parameterErrorArrow" />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mTop15">
          <span className="workflowDetailAddBtn ThemeBorderColor3" onClick={this.addLoopVariable}>
            <i className="icon-add Font16" />
            {_l('新参数')}
          </span>
        </div>
      </Fragment>
    );
  }

  renderExitCondition() {
    const { data } = this.state;

    if (data.actionId === LOOP_ACTION.COUNT) {
      return (
        <Fragment>
          <div className="Font13 bold mTop25">{_l('循环退出条件')}</div>
          <div className="Font13 Gray_9e mTop8">{_l('当“start”参数值大于“end”参数值时，退出循环')}</div>
        </Fragment>
      );
    }

    return (
      <Fragment>
        <div className="Font13 bold mTop25">{_l('循环退出条件')}</div>
        <div className="Font13 Gray_9e mTop8">{_l('参数满足下面条件时退出循环，请在循环中更新参数值以触发条件')}</div>
        <TriggerCondition
          processId={this.props.processId}
          relationId={this.props.relationId}
          selectNodeId={this.props.selectNodeId}
          controls={(data.flowNodeAppDtos || []).concat(data.subProcessVariables || [])}
          data={data.operateCondition || []}
          updateSource={operateCondition => this.updateSource({ operateCondition })}
          projectId={this.props.companyId}
        />
        {!(data.operateCondition || []).length && (
          <div
            className="Font13 addConditionBtn ThemeColor3 ThemeHoverColor2 mTop15"
            onClick={() => this.updateSource({ operateCondition: [[{}]] })}
          >
            {_l('添加退出条件')}
          </div>
        )}
      </Fragment>
    );
  }

  renderLoopProcess() {
    const { data } = this.state;
    const clearLoopProcess = data.subProcessId
      ? [{ text: <span className="Gray_9e">{_l('清除选择')}</span>, value: '' }]
      : [];

    return (
      <Fragment>
        <div className="mTop25 relative">
          <span className="Font13 bold">{_l('循环体流程')}</span>
          {!!(data.processList || []).length && (
            <Dropdown
              className="flowSubProcessDropdown"
              renderTitle={() => <span className="ThemeColor3">{_l('选择已有循环流程')}</span>}
              menuStyle={{ left: 'inherit', right: 0 }}
              data={clearLoopProcess.concat(
                data.processList.map(item => ({
                  text: item.name,
                  value: item.id,
                  disabled: data.subProcessId === item.id,
                })),
              )}
              value={data.subProcessId}
              onChange={subProcessId =>
                this.getNodeDetail(this.props, { selectNodeId: data.selectNodeId, subProcessId })
              }
            />
          )}
        </div>
        <div className="workflowDetailDesc mTop10 flexRow" style={{ padding: '10px 12px' }}>
          {!data.subProcessId ? (
            <div className="Gray_75 ellipsis">{_l('节点保存后，将自动创建一个新的循环体流程')}</div>
          ) : (
            <Fragment>
              <div className="ellipsis">{data.subProcessName}</div>
              {!data.subProcessEnabled && (
                <div className="flex" style={{ color: '#f44336' }}>
                  （{_l('未开启')}）
                </div>
              )}
            </Fragment>
          )}
        </div>
        <div className="mTop15">
          <Checkbox
            className="InlineFlex TxtTop"
            text={_l('循环体流程执行完毕后，再开始下一次循环')}
            checked={data.nextExecute}
            onClick={checked => this.updateSource({ nextExecute: !checked })}
          />
        </div>
      </Fragment>
    );
  }

  renderContent() {
    const { data } = this.state;

    return (
      <Fragment>
        {this.renderLoopParameters()}
        {this.renderExitCondition()}

        <div className="Font13 bold mTop25">{_l('最大循环次数')}</div>
        <input
          type="text"
          className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 mTop10"
          style={{ width: '100%', boxSizing: 'border-box' }}
          value={data.maxLoopCount || ''}
          placeholder={_l('默认 100')}
          onChange={evt => this.updateSource({ maxLoopCount: parseInt(evt.target.value, 10) || '' })}
          onBlur={evt => {
            const value = Math.max(1, Math.min(10000, parseInt(evt.target.value, 10) || 100));
            this.updateSource({ maxLoopCount: value });
          }}
        />
        <div className="Font13 Gray_9e mTop10">
          {_l('值范围为1~10000。为避免影响性能或超时，到达最大循环次数时将自动终止循环并进入后续流程。')}
        </div>

        <div className="Font13 bold mTop25">{_l('传递触发者')}</div>
        <div className="mTop12">
          <Checkbox
            className="InlineFlex TxtTop"
            text={_l('将循环流程的触发者设置为本流程的触发者')}
            checked={data.passTrigger !== false}
            onClick={checked => this.updateSource({ passTrigger: !checked })}
          />
        </div>

        <div className="Font13 bold mTop25">{_l('循环中流程中止时')}</div>
        {LOOP_BREAK_TYPES.map(item => (
          <div className="mTop12" key={item.value}>
            <Radio
              text={item.text}
              checked={(data.breakType || 1) === item.value}
              onClick={() => this.updateSource({ breakType: item.value })}
            />
          </div>
        ))}

        {this.renderLoopProcess()}
      </Fragment>
    );
  }

  render() {
    const { data } = this.state;

    if (_.isEmpty(data)) {
      return <LoadDiv className="mTop15" />;
    }

    return (
      <Fragment>
        <DetailHeader
          {...this.props}
          data={{ ...data }}
          icon="icon-arrow_loop"
          bg="BGBlueAsh"
          updateSource={this.updateSource}
        />
        <div className="flex">
          <ScrollView>
            <div className="workflowDetailBox">{this.renderContent()}</div>
          </ScrollView>
        </div>
        <DetailFooter {...this.props} isCorrect={data.selectNodeId} onSave={this.onSave} />
      </Fragment>
    );
  }
}
