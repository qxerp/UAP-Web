import React, { Component, Fragment, createRef } from 'react';
import { func } from 'prop-types';
import Trigger from 'rc-trigger';
import 'rc-trigger/assets/index.css';
import SelectFields from './SelectFields';
import FunctionEditorDialog from '../../FunctionEditorDialog';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../../../util/setting';
import SearchWorksheetDialog from '../../SearchWorksheet/SearchWorksheetDialog';
import SearchWorksheetSublistDialog from '../../SearchWorksheet/SearchWorksheetSublistDialog';
import { SelectOtherFieldWrap } from '../styled';
import { Menu, MenuItem } from 'ming-ui';
import { Tooltip } from 'antd';
import {
  OTHER_FIELD_LIST,
  OTHER_FIELD_TYPE,
  CAN_AS_OTHER_DYNAMIC_FIELD,
  CURRENT_TYPES,
  CAN_AS_FX_DYNAMIC_FIELD,
  CAN_NOT_AS_FIELD_DYNAMIC_FIELD,
  DYNAMIC_FROM_MODE,
  CUR_OCR_TYPES,
  CUR_OCR_URL_TYPES,
  WATER_MASK_TYPES,
  CUR_EMPTY_TYPES,
} from '../config';
import styled from 'styled-components';
import cx from 'classnames';
import _ from 'lodash';
import { filterDefaultSourceControls } from './sourceFieldScope';
import { isSheetDisplay } from 'src/pages/widgetConfig/util';
import { getControlDescription } from '../util';

const SYS_CONTROLS = [
  'rowid',
  'ownerid',
  'caid',
  'ctime',
  'utime',
  'uaid',
  'wfname',
  'wfcuaids',
  'wfcaid',
  'wfctime',
  'wfrtime',
  'wfftime',
  'wfstatus',
];

const MenuStyle = styled.div`
  display: flex;
  align-items: center;
  i {
    width: 20px;
    color: #757575;
  }
  &:hover {
    i {
      color: #fff;
    }
  }
`;

export default class SelectOtherField extends Component {
  static propTypes = { onTriggerClick: func };
  static defaultProps = {
    onTriggerClick: _.noop,
  };
  constructor(props) {
    super(props);
    this.$wrap = createRef(null);
  }
  state = {
    isDynamic: false,
    filedVisible: false,
    searchVisible: false,
    searchSublistVisible: false,
    fxVisible: false,
  };

  // 插入标签;
  insertField = para => {
    const { fieldId, relateSheetControlId, type } = para;
    const { data = {}, onDynamicValueChange, dynamicValue } = this.props;
    const { advancedSetting = {} } = data;
    const isText = _.includes([1, 2, 41, 45], data.type);
    const isAsync = () => {
      // 部门选成员 | 成员选部门 需要异步获取数据 isAsync设为true
      if ((_.includes([27, 48], data.type) && type === 26) || (data.type === 26 && _.includes([27, 48], type)))
        return true;
      return false;
    };

    const newField = [{ cid: fieldId, rcid: relateSheetControlId, staticValue: '', isAsync: isAsync() }];
    onDynamicValueChange(newField);
    //多选类型不关闭
    if (isText || (_.includes([26, 27], data.type) && advancedSetting.enumDefault === 1)) return;
    this.setState({ isDynamic: false, filedVisible: false });
  };

  triggerClick = () => {
    const { defaultType, queryConfig } = this.props;
    if (defaultType === 'dynamicsrc') {
      if (_.get(queryConfig, 'advancedSetting.subCid')) {
        this.handleAction({ key: OTHER_FIELD_TYPE.SEARCH_SUBLIST });
      } else {
        this.handleAction({ key: OTHER_FIELD_TYPE.SEARCH });
      }
    } else if (defaultType === 'defaultfunc') {
      this.handleAction({ key: OTHER_FIELD_TYPE.FX });
    }
  };

  handleAction = (data, fromClickItem) => {
    const { onDynamicValueChange, queryConfig } = this.props;
    switch (data.key) {
      case OTHER_FIELD_TYPE.FIELD:
        this.setState({ filedVisible: true });
        break;
      case OTHER_FIELD_TYPE.SEARCH:
        if (fromClickItem && _.get(queryConfig, 'advancedSetting.subCid')) onDynamicValueChange([]);
        this.setState({ searchVisible: true, isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.FX:
        this.setState({ fxVisible: true, isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.SEARCH_SUBLIST:
        if (fromClickItem && !_.get(queryConfig, 'advancedSetting.subCid')) onDynamicValueChange([]);
        this.setState({ searchSublistVisible: true, isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.DEPT:
        onDynamicValueChange([
          {
            rcid: '',
            cid: '',
            staticValue: JSON.stringify({ departmentName: data.text, departmentId: 'user-departments' }),
            isAsync: true,
          },
        ]);
        this.setState({ isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.ROLE:
        onDynamicValueChange([
          {
            rcid: '',
            cid: '',
            staticValue: JSON.stringify({ organizeName: data.text, organizeId: 'user-role' }),
            isAsync: true,
          },
        ]);
        this.setState({ isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.USER:
        onDynamicValueChange([
          {
            rcid: '',
            cid: '',
            staticValue: JSON.stringify({
              accountId: data.id,
              name: data.text,
            }),
            isAsync: false,
          },
        ]);
        this.setState({ isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.DATE:
        onDynamicValueChange([{ rcid: '', cid: '', staticValue: data.value, time: data.id }]);
        this.setState({ isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.TIME:
        onDynamicValueChange([{ rcid: '', cid: '', staticValue: data.value }]);
        this.setState({ isDynamic: false });
        break;
      case OTHER_FIELD_TYPE.OCR:
      case OTHER_FIELD_TYPE.KEYWORD:
      case OTHER_FIELD_TYPE.WATER_MASK:
      case OTHER_FIELD_TYPE.EMPTY:
        onDynamicValueChange([{ rcid: '', cid: `${data.id}`, staticValue: '' }]);
        this.setState({ isDynamic: false });
        break;
    }
  };

  getCurrentField = data => {
    // 自定义默认值
    if (this.props.from === DYNAMIC_FROM_MODE.CREATE_CUSTOM) {
      return this.props.writeObject === 1
        ? CURRENT_TYPES[data.type] || []
        : (CURRENT_TYPES[data.type] || []).concat([
            { icon: 'icon-workflow_other', text: _l('当前记录的字段值'), key: 1 },
          ]);
    }

    let types = OTHER_FIELD_LIST;
    // 没有函数的控件
    if (!_.includes(CAN_AS_FX_DYNAMIC_FIELD, data.type)) {
      types = types.filter(item => item.key !== OTHER_FIELD_TYPE.FX);
    }
    // 没有动态值的控件
    if (
      _.includes(CAN_NOT_AS_FIELD_DYNAMIC_FIELD, data.type) || isSheetDisplay(data)) {
      types = types.filter(item => item.key !== OTHER_FIELD_TYPE.FIELD);
      types = types.concat({ icon: 'icon-lookup', text: _l('查询工作表-子表'), key: OTHER_FIELD_TYPE.SEARCH_SUBLIST }); // 子表特殊处理
    }
    // 有其他字段的控件 ｜ api查询其他字段
    if (
      _.includes(CAN_AS_OTHER_DYNAMIC_FIELD, data.type) ||
      (_.includes([2, 6], data.type) && DYNAMIC_FROM_MODE.SEARCH_PARAMS === this.props.from && data.isSearch)
    ) {
      types = (CURRENT_TYPES[data.type] || []).concat(types);
    }
    // ocr其他字段控件
    if (_.includes([2, 14], data.type) && DYNAMIC_FROM_MODE.OCR_PARAMS === this.props.from) {
      types = (data.type === 2 ? CUR_OCR_URL_TYPES : CUR_OCR_TYPES).concat(types);
    }
    // 附件水印其他字段控件
    if (DYNAMIC_FROM_MODE.WATER_MASK === this.props.from) {
      types = types.concat(WATER_MASK_TYPES);
    }
    //子表里的字段默认值没有查询和函数配置
    if (this.props.hideSearchAndFun) {
      types = types.filter(item => !_.includes([OTHER_FIELD_TYPE.SEARCH, OTHER_FIELD_TYPE.FX], item.key));
    }
    //自定义事件没有查询工作表
    if (this.props.fromCustomEvent) {
      types = types.filter(
        item => !_.includes([OTHER_FIELD_TYPE.SEARCH, OTHER_FIELD_TYPE.DEPT, OTHER_FIELD_TYPE.ROLE], item.key),
      );
    }

    // 包含清空操作
    if (this.props.showEmpty) {
      types = CUR_EMPTY_TYPES.concat(types);
    }

    return types;
  };

  // 省略掉自身和系统字段
  omitSelfAndSys = controls => {
    return filterDefaultSourceControls(controls, this.props).filter(item => !_.includes(SYS_CONTROLS, item.controlId));
  };

  render() {
    const { isDynamic, filedVisible, fxVisible, searchVisible, searchSublistVisible } = this.state;
    const {
      data,
      dynamicValue,
      onDynamicValueChange,
      allControls,
      onChange,
      popupContainer,
      propFiledVisible,
      from,
      globalSheetInfo,
      fromCustomEventApi,
    } = this.props;
    const filterTypes = this.getCurrentField(data);

    let controls = [];
    if (from === 'subList') {
      const subListControls = this.omitSelfAndSys(allControls);
      const mainListControls = this.omitSelfAndSys(this.props.globalSheetControls).filter(a => a.type !== 34);
      const { worksheetId } = globalSheetInfo;
      controls.push(...subListControls);
      controls.push(
        ...mainListControls.map(m => ({
          ...m,
          controlId: `${worksheetId}>${m.controlId}`,
          controlName: _l('主表>%0', m.controlName),
        })),
      );
    } else {
      const mainListControls = this.omitSelfAndSys(allControls).filter(a => a.type !== 34);
      const subLists = this.omitSelfAndSys(allControls).filter(a => a.type === 34);
      controls.push(...mainListControls);
      const subListControls = _.flatten(
        subLists.map(subList =>
          this.omitSelfAndSys(subList.relationControls).map(r => ({
            ...r,
            controlId: `${subList.controlId}>${r.controlId}`,
            controlName: _l('%0>%1【数组】', subList.controlName, r.controlName),
          })),
        ),
      );
      controls.push(...subListControls);
    }

    return (
      <Fragment>
        <div ref={this.$wrap} className="selectOtherFieldContainer">
          <Trigger
            action={['click']}
            popupStyle={{ width: '100%' }}
            popupVisible={isDynamic}
            onPopupVisibleChange={isDynamic => this.setState({ isDynamic })}
            getPopupContainer={() => popupContainer || this.$wrap.current}
            popup={() => {
              return propFiledVisible || filedVisible ? (
                <SelectFields
                  onClickAway={() => this.setState({ isDynamic: false, filedVisible: false })}
                  data={data}
                  dynamicValue={dynamicValue}
                  onClick={this.insertField}
                  onMultiUserChange={onDynamicValueChange}
                  {...this.props}
                />
              ) : (
                <Menu>
                  {filterTypes.map(item => {
                    return (
                      <MenuItem className="overflow_ellipsis" onClick={() => this.handleAction(item, true)}>
                        <MenuStyle>
                          <i className={`${item.icon} Font20 mRight15`}></i>
                          {item.text}
                        </MenuStyle>
                      </MenuItem>
                    );
                  })}
                </Menu>
              );
            }}
            popupAlign={{
              points: ['tr', 'br'],
              offset: [0, 5],
              ...(fromCustomEventApi ? {} : { overflow: { adjustX: true, adjustY: true } }),
            }}
          >
            <Tooltip trigger={['hover']} placement={'bottom'} title={_l('使用动态值')}>
              <SelectOtherFieldWrap
                onClick={() => {
                  this.setState({ isDynamic: true });
                }}
              >
                <i className={cx('icon-workflow_other')}></i>
              </SelectOtherFieldWrap>
            </Tooltip>
          </Trigger>
        </div>
        {searchVisible && (
          <SearchWorksheetDialog {...this.props} onClose={() => this.setState({ searchVisible: false })} />
        )}
        {searchSublistVisible && (
          <SearchWorksheetSublistDialog {...this.props} onClose={() => this.setState({ searchSublistVisible: false })} />
        )}
        {fxVisible && (
          <FunctionEditorDialog
            supportJavaScript
            value={getAdvanceSetting(data, 'defaultfunc')}
            title={data.controlName}
            description={getControlDescription(data.type)}
            controls={controls}
            onClose={() => this.setState({ fxVisible: false })}
            onSave={value => {
              onChange(
                handleAdvancedSettingChange(data, {
                  defsource: '',
                  defaulttype: '1',
                  dynamicsrc: '',
                  defaultfunc: JSON.stringify(value),
                }),
              );
            }}
          />
        )}
      </Fragment>
    );
  }
}
