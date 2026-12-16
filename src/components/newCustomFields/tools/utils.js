import { getSubtableCount } from 'src/utils/subtableCount';
import { formatOptionValueForSubmit, parseOptionValue } from './optionValue';
import update from 'immutability-helper';
import renderCellText from 'src/pages/worksheet/components/CellControls/renderText';
import { formatValuesOfOriginConditions } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { FROM, FORM_ERROR_TYPE, UN_TEXT_TYPE } from './config';
import { isEnableScoreOption } from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/util';
import { getStringBytes, accMul, browserIsMobile, formatStrZero } from 'src/util';
import { getStrBytesLength } from 'src/pages/Role/PortalCon/tabCon/util-pure.js';
import { getShowFormat, getDatePickerConfigs, getTitleStyle } from 'src/pages/widgetConfig/util/setting';
import {
  filterEmptyChildTableRows,
  getRelateRecordCountFromValue,
  getSelectedOptions,
} from 'worksheet/util';
import { RELATE_RECORD_SHOW_TYPE } from 'worksheet/constants/enum';
import { getSwitchItemNames, isOldSheetList, isTabSheetList, supportDisplayRow } from 'src/pages/widgetConfig/util';
import _, { isEmpty } from 'lodash';
import moment from 'moment';
import renderText from 'src/pages/worksheet/components/CellControls/renderText';
import { WFSTATUS_OPTIONS } from 'src/pages/worksheet/components/WorksheetRecordLog/enum.js';
import { TITLE_SIZE_OPTIONS } from 'src/pages/widgetConfig/config/setting';
import { HAVE_VALUE_STYLE_WIDGET } from 'src/pages/widgetConfig/config/index.js';
import { ALL_SYS } from 'src/pages/widgetConfig/config/widget';

import DataFormat from 'src/components/newCustomFields/tools/DataFormat';
import {
  formatRelateRecordForSubmit,
  isPersistableRelateRecordId,
} from 'src/components/Form/core/relateRecordSubmit';

const getAttachmentData = (control = {}) => {
  let fileData;
  if (control.value && _.isArray(JSON.parse(control.value))) {
    fileData = JSON.parse(control.value);
  } else {
    const data = JSON.parse(control.value || '{}');
    const { attachments = [], attachmentData = [], knowledgeAtts = [] } = data;
    fileData = [...attachments, ...attachmentData, ...knowledgeAtts];
  }
  return fileData;
};

export const formatControls = (
  formDataOrigin = [],
  writeControls = [],
  options = {
    projectId: '',
    isBatchOperate: false,
  },
) => {
  const { projectId, isBatchOperate } = options;
  const controls = update(formDataOrigin, {
    $apply: formData => {
      let hasDefaultControls = [];
      const formDataForDataFormat = formData.map(c => {
        const newControl = { ...c };
        const writeControl = _.find(writeControls, wc => newControl.controlId === wc.id);
        newControl.advancedSetting = { ...(newControl.advancedSetting || {}), defsource: '', defaultfunc: '' };
        if (writeControl && writeControl.defsource && writeControl.defsource !== '[]') {
          newControl.value = '';
          // 选项字段同样交给 DataFormat.getDynamicValue 解析：
          // staticValue 走 parseStaticValue，字段引用（cid）从当前记录取值。
          newControl.advancedSetting = {
            ...(newControl.advancedSetting || {}),
            defsource: writeControl.defsource,
          };
          hasDefaultControls.push(newControl);
        }
        return newControl;
      });
      const defaultFormData = hasDefaultControls.length
        ? new DataFormat({
            data: formDataForDataFormat.filter(c => {
              return _.find(
                hasDefaultControls,
                dc =>
                  dc.controlId === c.controlId ||
                  (_.get(dc, 'advancedSetting.defsource') || '').indexOf(c.controlId) > -1,
              );
            }),
            isCreate: true,
            from: 2,
            projectId,
            onAsyncChange: ({ controlId, value }) => {
              const updatedControl = _.find(formDataForDataFormat, { controlId });
              if (
                updatedControl &&
                _.includes(
                  [
                    26, // 人员
                    27, // 部门
                    48, // 组织
                  ],
                  updatedControl.type,
                )
              ) {
                updatedControl.value = value;
              }
            },
          })
            .getDataSource()
            .filter(
              c =>
                _.includes(
                  writeControls.map(c => c.id),
                  c.controlId,
                ) && !_.includes([30, 31, 37, 38], c.type),
            )
        : [];
      formData = formData
        .map(c => {
          if (_.isUndefined(c.dataSource)) {
            return undefined;
          }
          const defultFormControl = _.find(defaultFormData, dfc => dfc.controlId === c.controlId);
          if (defultFormControl) {
            c.value = defultFormControl.value;
          }
          return c;
        })
        .filter(c => !!c && (!isBatchOperate || !_.includes([34], c.type)));
      return formData;
    },
  });
  return controls;
};

export const convertControl = type => {
  switch (type) {
    case 2:
      return 'TEXTAREA'; // 多行文本框

    case 3:
      return 'MOBILE_PHONE'; // 手机

    case 4:
      return 'TEL_PHONE'; // 座机

    case 5:
      return 'EMAIL'; // 邮箱

    case 6:
    case 8:
      return 'NUMBER'; // 数值、金额

    case 7:
      return 'ID'; // 证件

    case 9:
      return 'RADIO'; // 单选

    case 10:
      return 'CHECKBOX'; // 多选

    case 11:
    case 44:
      return 'DROP_DOWN'; // 下拉框

    case 14:
      return 'ATTACHMENT'; // 附件

    case 15:
    case 16:
      return 'DATE'; // 日期、日期时间

    case 17:
    case 18:
      return 'DATE_RANGE'; // 日期段、日期时间段

    case 19:
    case 23:
    case 24:
      return 'AREA'; // 地区

    case 21:
      return 'RELATION'; // 关联

    case 22:
      return 'SplitLine'; // 分割线

    case 25:
    case 31:
    case 32:
    case 33:
      return 'READONLY'; // 只读

    case 26:
      return 'USER_SELECT'; // 人员选择

    case 27:
      return 'DEPARTMENT_SELECT'; // 部门选择

    case 28:
      return 'RANGE'; // 等级

    case 29:
      return 'RELATE_RECORD'; // 关联他表

    case 30:
      return 'SHEET_FIELD'; // 他表字段

    case 34:
      return 'SUBLIST'; // 子表

    case 35:
      return 'Cascader'; // 多级下拉

    case 36:
      return 'CHECK'; // 检查框

    case 37:
      return 'SUBTOTAL'; // 汇总

    case 38:
      return 'DATECALC'; // 日期计算

    case 40:
      return 'LOCATION'; // 定位

    case 41:
    case 10010:
      return 'RICH_TEXT'; // 富文本

    case 42:
      return 'SIGNATURE'; // 签名

    case 43:
      return 'OCR'; // 文字识别

    case 45:
      return 'Embed'; // 嵌入

    case 46:
      return 'Time'; // 时间

    case 47:
      return 'BarCode'; // 嵌入

    case 48:
      return 'OrgRole'; // 组织角色

    case 49:
      return 'Search'; // api查询--按钮

    case 50:
      return 'Search'; // api查询--下拉框

    case 51:
      return 'RelationSearch'; // 查询记录

    case 52:
      return 'Section'; // 分段

    default:
      return 'CustomWidgets'; // 自定义组件
  }
};

const Reg = {
  // 座机号码
  telPhoneNumber: /^[+]?((\d){3,4}([ ]|[-]))?((\d){3,9})(([ ]|[-])(\d){1,12})?$/,
  // 邮箱地址
  emailAddress: /^[\w-]+(\.[\w-]+)*@[\w-]+(\.[\w-]+)*\.[\w-]+$/i,
  // 身份证号码
  idCardNumber:
    /(^\d{8}(0\d|10|11|12)([0-2]\d|30|31)\d{3}$)|(^\d{6}(18|19|20)\d{2}(0\d|10|11|12)([0-2]\d|30|31)\d{3}(\d|X|x)$)/,
  // 护照
  passportNumber: /^[a-zA-Z0-9]{5,17}$/,
  // 港澳通行证
  hkPassportNumber: /.*/,
  // 台湾通行证
  twPassportNumber: /.*/,
};

export const Validator = {
  isTelPhoneNumber: str => {
    return Reg.telPhoneNumber.test(str);
  },
  isEmailAddress: str => {
    return Reg.emailAddress.test(str);
  },
  isIdCardNumber: str => {
    return Reg.idCardNumber.test(str);
  },
  isPassportNumber: str => {
    return Reg.passportNumber.test(str);
  },
  isHkPassportNumber: str => {
    return Reg.hkPassportNumber.test(str);
  },
  isTwPassportNumber: str => {
    return Reg.twPassportNumber.test(str);
  },
};

function formatRowToServer(row, controls = [], { isDraft } = {}) {
  controls = controls.filter(c => c.type !== 34);
  return Object.keys(row)
    .map(key => {
      const c = _.find(controls, c => c.controlId === key);
      if (key === 'rowid') {
        return {
          controlId: 'tempRowId',
          value: row.rowid,
        };
      } else if (!c) {
        return undefined;
      } else {
        return _.pick(
          formatControlToServer(
            { ...c, value: row[key] },
            {
              isSubListCopy: row.isCopy,
              isDraft,
              isNewRecord: row.rowid && (row.rowid.startsWith('temp') || row.rowid.startsWith('default')),
            },
          ),
          ['controlId', 'value', 'editType'],
        );
      }
    })
    .filter(c => c && c.controlId && !_.isUndefined(c.value));
}

/**
 * 根据保留位数四舍五入
 * @param {} number 数字
 * @param {} decimals 保留位数
 * @returns
 */
export function roundToDecimals(number, decimals) {
  if (!decimals) {
    return Math.round(number);
  }

  const multiplier = Math.pow(10, decimals);
  return Math.round(number * multiplier) / multiplier;
}

/**
 * 将控件数据格式化成后端需要的数据
 * @param  {} control 控件
 */
export function formatControlToServer(
  control,
  { isSubListCopy, isDraft, isNewRecord, needSourceValue, needFullUpdate, hasDefaultRelateRecordTableControls = [], } = {},
) {
  let result = {
    controlId: control.controlId,
    type: control.type,
    value: control.dot ? roundToDecimals(control.value, control.dot) : control.value,
    // value: control.value,
    controlName: control.controlName,
    dot: control.dot,
  };
  if (control.sourceWorksheetDeleted && (control.type === 34 || (isNewRecord && control.type === 37))) {
    return { ...result, value: undefined };
  }
  if (_.isUndefined(control.value)) {
    return result;
  }
  let parsedValue, childTableControls, isFromDefault, state, rows;
  const isRelateRecordDropdown =
    control.type === 29 &&
    String(_.get(control, 'advancedSetting.showtype')) === String(RELATE_RECORD_SHOW_TYPE.DROPDOWN);
  const isSingleRelateRecord = control.type === 29 && control.enumDefault === 1;
  switch (control.type) {
    case 10:
    case 11:
      result.value = formatOptionValueForSubmit(result.value);
      break;
    case 14: // 附件
      let parsed = safeParse(control.value);
      let oldAttachments = [];
      let oldKnowledgeAtts = [];

      if ((isSubListCopy || isDraft) && _.isArray(parsed) && !_.isEmpty(parsed)) {
        result.value = JSON.stringify(parsed.map(a => a.fileID || a.fileId));
        break;
      }

      (parsed.attachmentData || []).forEach(item => {
        item = Object.assign({}, item, { fileExt: item.ext }, { isEdit: true });
        if (item.fileId && !item.fileID) {
          item.fileID = item.fileId;
        }
        if (item.refType || item.refId) {
          oldKnowledgeAtts.push(item);
        } else {
          oldAttachments.push(item);
        }
      });

      result.value = JSON.stringify({
        attachmentData: [],
        attachments: (parsed.attachments || [])
          .map(item => Object.assign({}, item, { isEdit: false }))
          .concat(oldAttachments),
        knowledgeAtts: (parsed.knowledgeAtts || [])
          .map(item => Object.assign({}, item, { isEdit: false }))
          .concat(oldKnowledgeAtts),
      });
      break;
    case 19:
    case 23:
    case 24:
      try {
        parsedValue = JSON.parse(control.value);
        result.value = parsedValue.code;
      } catch (err) {}
      break;
    case 29:
      if (
        _.includes(
          [
            String(RELATE_RECORD_SHOW_TYPE.LIST),
            String(RELATE_RECORD_SHOW_TYPE.TAB_TABLE),
            String(RELATE_RECORD_SHOW_TYPE.TABLE),
          ],
          control.advancedSetting.showtype,
        ) &&
        control.store
      ) {
        state = control.store.getState();
        if (isNewRecord || _.includes(hasDefaultRelateRecordTableControls, control.controlId)) {
          result.value = JSON.stringify(state.records.map(record => ({ sid: record.rowid })));
        } else if (
          !isEmpty(state.changes) &&
          control.advancedSetting.showtype === String(RELATE_RECORD_SHOW_TYPE.TABLE)
        ) {
          result.editType = 9;
          result.value = JSON.stringify(
            state.changes.addedRecordIds
              .map(id => ({ editType: 1, rowid: id }))
              .concat(state.changes.deletedRecordIds.map(id => ({ editType: 2, rowid: id }))),
          );
        } else {
          result.value = undefined;
        }
      } else {
        parsedValue = safeParse(control.value);
        isFromDefault = !!_.find(parsedValue, { isFromDefault: true });
        if (_.isArray(parsedValue)) {
          if (
            isDraft ||
            isNewRecord ||
            needFullUpdate ||
            (browserIsMobile() && _.includes(hasDefaultRelateRecordTableControls, control.controlId)) ||
            isRelateRecordDropdown ||
            isSingleRelateRecord ||
            isFromDefault
          ) {
            result.value = _.isArray(parsedValue)
              ? JSON.stringify(
                  parsedValue
                  .map(item => formatRelateRecordForSubmit(item, needSourceValue))
                  .filter(item => !_.isEmpty(item.sid) && isPersistableRelateRecordId(item.sid)),
                )
              : '';
          } else {
            result.editType = 9;
            const addedIds = parsedValue.filter(r => r.isNew).map(r => r.sid);
            const deletedIds = (_.get(parsedValue, '0.deletedIds') || []).filter(
              id => !_.find(parsedValue, r => r.sid === id),
            );
            result.value = JSON.stringify(
              addedIds.map(id => ({ editType: 1, rowid: id })).concat(deletedIds.map(id => ({ editType: 2, rowid: id }))),
            );
          }
        } else if (
          typeof control.value === 'string' &&
          control.value.startsWith('deleteRowIds') &&
          control.value !== 'deleteRowIds: all'
        ) {
          let deletedIds = [];
          try {
            deletedIds = control.value.replace('deleteRowIds: ', '').split(',').filter(_.identity);
          } catch (err) {
            result.value = undefined;
          }
          result.editType = 9;
          result.value = JSON.stringify(deletedIds.map(id => ({ editType: 2, rowid: id })));
        } else {
          result.value = undefined;
        }
      }
      break;
    case 34: // 子表
      childTableControls = !_.isEmpty(control.relationControls)
        ? control.relationControls
        : _.get(result, 'value.controls');
      if (_.isEmpty(childTableControls)) {
        console.log('childTableControls is empty');
      }
      childTableControls = childTableControls.filter(
        c => !_.includes(_.get(window, 'shareState.isPublicForm') ? [48] : [], c.type),
      );
      if (result.value.isAdd) {
        result.value = JSON.stringify(
          filterEmptyChildTableRows(control.value.rows).map(row =>
            formatRowToServer(row, childTableControls || [], { isDraft }),
          ),
        );
        if (result.value === '[]') {
          result.value = '';
        }
      } else {
        result.editType = 9;
        let resultvalue = [];
        if (!_.isEmpty(result.value.deleted)) {
          resultvalue = resultvalue.concat(
            result.value.deleted.map(rowid => ({
              rowid,
              editType: 2,
            })),
          );
        }
        if (!_.isEmpty(result.value.updated)) {
          resultvalue = resultvalue.concat(
            result.value.updated
              .map(rowid => {
                const isNew = /^(temp|default)/.test(rowid);
                let row = _.find(control.value.rows, r => r.rowid === rowid);
                if (!row) {
                  return undefined;
                }
                if (isNew) {
                  return {
                    editType: 0,
                    newOldControl: formatRowToServer({ ...row, rowid }, childTableControls),
                  };
                } else {
                  if (row && row.updatedControlIds) {
                    row = _.pick(row, row.updatedControlIds);
                    delete row.updatedControlIds;
                  }
                  return {
                    rowid,
                    editType: 0,
                    newOldControl: formatRowToServer({ ...row, rowid }, childTableControls),
                  };
                }
              })
              .filter(_.identity),
          );
        }
        result.value = JSON.stringify(filterEmptyChildTableRows(resultvalue));
        if (_.isEmpty(resultvalue) && control && typeof control.value === 'string') {
          try {
            const rows = JSON.parse(control.value);
            result.value = JSON.stringify(
              filterEmptyChildTableRows(rows).map(row =>
                Object.keys(row).map(key => ({ controlId: key, value: row[key] })),
              ),
            );
          } catch (err) {}
        }
      }
      break;
  }

  return result;
}

/**
 * 获取标题字段文本
 * @param  {} controls 所有控件
 * @param  {} data 控件所在记录数据[可选]
 */
export function getTitleTextFromControls(controls, data, titleSourceControlType, options = {}) {
  let titleControl = _.find(controls, control => control.attribute === 1) || {};
  if (titleSourceControlType) {
    titleControl.sourceControlType = titleSourceControlType;
  }
  if (titleControl && data) {
    titleControl = Object.assign({}, titleControl, { value: data[titleControl.controlId] || data.titleValue });
  }
  return titleControl ? renderCellText(titleControl, options) || _l('未命名') : _l('未命名');
}

/**
 * 从关联记录字段获取标题字段文本
 * @param  {} controls 所有控件
 * @param  {} data 控件所在记录数据[可选]
 */
export function getTitleTextFromRelateControl(control = {}, data, options = {}) {
  if (data && data.name) {
    return data.name;
  }
  // relationControls返回的选项没有options，在这里赋进去
  if (_.includes([9, 10, 11], control.sourceControlType)) {
    if (!_.isEmpty(control.options)) {
      control.relationControls.forEach(c => {
        if (c.attribute === 1) {
          c.options = control.options;
        }
      });
    }
  }
  return getTitleTextFromControls(control.relationControls, data, control.sourceControlType, options);
}

// 控件状态
export const controlState = (data, from) => {
  if (!data) {
    return {};
  }
  const controlPermissions = data.controlPermissions || '111';
  const fieldPermission = data.fieldPermission || '111';
  let state = {
    visible: true,
    editable: true,
  };

  if (_.includes([FROM.NEWRECORD, FROM.PUBLIC_ADD, FROM.H5_ADD, FROM.DRAFT], from)) {
    state.visible = fieldPermission[0] === '1' && fieldPermission[2] === '1' && controlPermissions[2] === '1';
    state.editable = fieldPermission[1] === '1';
  } else {
    state.visible = fieldPermission[0] === '1' && controlPermissions[0] === '1';
    state.editable = fieldPermission[1] === '1' && controlPermissions[1] === '1';
  }

  return state;
};

export const getRangeErrorType = ({ type, value, advancedSetting = {} }) => {
  const formatValue = value => parseFloat(value.replace(/,/g, ''));
  const { min, max, checkrange } = advancedSetting;

  if (!value || checkrange !== '1') return '';

  if (type === 2) {
    const stringSize = (value || '').length;
    if ((min && stringSize < +min) || (max && stringSize > +max)) return FORM_ERROR_TYPE.TEXT_RANGE;
  }

  if (
    !isNaN(value) &&
    _.includes([6, 8], type) &&
    ((min && +value < formatValue(min)) || (max && +value > formatValue(max)))
  )
    return FORM_ERROR_TYPE.NUMBER_RANGE;

  if (type === 10) {
    const selectedItemsCount = JSON.parse(value || '[]').length;
    if ((min && selectedItemsCount < +min) || (max && selectedItemsCount > +max))
      return FORM_ERROR_TYPE.MULTI_SELECT_RANGE;
  }

  return '';
};

const FILTER_TYPE = {
  26: 'accountId',
  27: 'departmentId',
  29: 'sid',
  35: 'sid',
  48: 'organizeId',
};

export const formatFiltersValue = (filters = [], data = [], recordId) => {
  let conditions = formatValuesOfOriginConditions(filters) || [];
  let hasCurrent = false;
  conditions.forEach(item => {
    if (item.dynamicSource && item.dynamicSource.length > 0) {
      const cid = _.get(item.dynamicSource[0] || {}, 'cid');
      if (cid === 'current-rowid' && item.dataType === 29) {
        item.values = [recordId];
        hasCurrent = !recordId;
      }
      if (cid === 'rowid') {
        item.values = recordId ? [recordId] : [];
        return;
      }
      if (cid === 'currenttime') {
        item.dateRange = 18;
        let formatMode = getDatePickerConfigs({
          advancedSetting: { showtype: item.dataType === 46 ? '9' : item.dataType === 15 ? '6' : '3' },
        }).formatMode;
        item.value = moment(new Date()).format(formatMode);
        return;
      }
      const currentControl = _.find(data, da => da.controlId === cid);
      //排除为空、不为空、在范围，不在范围类型
      if (currentControl && currentControl.value && !_.includes([7, 8, 11, 12, 31, 32], item.filterType)) {
        //普通数值类
        if (_.includes([6, 8, 25, 31, 37], currentControl.type)) {
          item.value = currentControl.value;
          return;
        }
        //普通文本
        if (_.includes([2, 3, 5, 7, 28, 32, 33], currentControl.type)) {
          if (_.includes([9, 10, 11], _.get(item, 'sourceControlInfo.type')) && (_.get(item, 'sourceControlInfo.dataSource') || (!_.get(item, 'sourceControlInfo.dataSource') && _.isEmpty(_.get(item, 'sourceControlInfo.advancedSetting.dynamicsrcFromOtherSheet'))))) {
            item.values = [_.get(
                    _.filter(_.get(item, 'sourceControlInfo.options'), e => e.value === currentControl.value)[0],
                   'key',
                )];
            return;
          }
          item.values = [currentControl.value];
          return;
        }
        //日期特殊处理
        if (
          _.includes([15, 16], currentControl.type) ||
          (currentControl.type === 38 && currentControl.enumDefault === 2)
        ) {
          item.dateRange = 18;
          if (currentControl.value) {
            const valueFormat = getDatePickerConfigs(currentControl).formatMode;
            item.value = moment(currentControl.value).format(valueFormat);
          }
          return;
        }
        // 时间特殊处理
        if (_.includes([46], currentControl.type)) {
          item.dateRange = 18;
          const mode = currentControl.unit === '6' ? 'HH:mm:ss' : 'HH:mm';
          if (currentControl.value) {
            item.value = moment(currentControl.value).year()
              ? moment(moment(currentControl.value).format(mode), mode).format('HH:mm:ss')
              : moment(currentControl.value, mode).format('HH:mm:ss');
          }
          return;
        }
        //单选
        if (_.includes([9, 10, 11], currentControl.type)) {
          if (_.get(item, 'sourceControlInfo.advancedSetting.dynamicsrcFromOtherSheet') || item.dataType === 2) {
            // 如果是动态选项 文本类型
            const optons = getSelectedOptions(currentControl.options, currentControl.value);
            item.values = optons.map(item => item.value);
            return;
          }

          if (
            _.includes([9, 10, 11], _.get(item, 'sourceControlInfo.type')) &&
            _.isEmpty(_.get(item, 'sourceControlInfo.advancedSetting.dynamicsrcFromOtherSheet'))
          ) {
            const values = _.map(getSelectedOptions(currentControl.options, currentControl.value), item => item.value);
            item.values = _.map(
              _.get(item, 'sourceControlInfo.options').filter(e => values.includes(e.value)),
              data => data.key,
            );
            return;
          }
          item.values = JSON.parse(currentControl.value) || [];
          return;
        }
        //人员、部门、关联表、组织角色
        if (_.includes([26, 27, 35, 48], currentControl.type)) {
          item.values = JSON.parse(currentControl.value || '[]').map(ac => ac[FILTER_TYPE[currentControl.type]]);
          return;
        }
        if (
          _.includes([29], currentControl.type) &&
          _.get(currentControl, 'advancedSetting.showtype') !== String(RELATE_RECORD_SHOW_TYPE.LIST)
        ) {
          try {
            if (typeof currentControl.value === 'string') {
              item.values = currentControl.value.startsWith('deleteRowIds')
                ? []
                : safeParse(currentControl.value || '[]').map(ac => ac[FILTER_TYPE[currentControl.type]]);
            } else if (_.isObject(currentControl.value)) {
              item.values = (_.get(currentControl, 'value.records') || []).map(ac => ac.rowid);
            } else {
              item.values = (currentControl.data || []).map(ac => ac.rowid);
            }
          } catch (err) {}
          return;
        }
      }
    } else {
      //数值类型 在范围 ｜ 不在范围处理
      if (_.includes([6, 8, 25, 31, 37], item.dataType) && _.includes([11, 12], item.filterType)) {
        delete item.value;
        delete item.values;
      }
    }
  });
  return hasCurrent ? [] : conditions;
};

// 工作表查询部门、地区、用户赋值特殊处理
export const getCurrentValue = (item, data, control) => {
  if (!item || !control) return data;
  switch (control.type) {
    //当前控件文本
    case 2:
    case 41:
      if (_.includes([6, 31, 37], item.type) && item.advancedSetting && item.advancedSetting.numshow === '1' && data) {
        data = accMul(parseFloat(data), 100);
      }
      switch (item.type) {
        //用户
        case 26:
          return JSON.parse(data || '[]')
            .map(item =>
              item.accountId === md.global.Account.accountId ? md.global.Account.fullname : item.name || item.fullname,
            )
            .join(',');
        //部门
        case 27:
          return JSON.parse(data || '[]')
            .map(item => item.departmentName)
            .join(',');
        //组织角色
        case 48:
          return JSON.parse(data || '[]')
            .map(item => item.organizeName)
            .join(',');
        //地区
        case 19:
        case 23:
        case 24:
          return JSON.parse(data || '{}').name;
        // 单选、多选
        case 9:
        case 10:
        case 11:
          const ids = JSON.parse(data || '[]');
          return ids
            .map(i => {
              let d = '';

              try {
                const da = JSON.parse(i);
                if (typeof da === 'object') {
                  return da.value;
                } else {
                  d = i;
                }
              } catch (e) {
                d = i;
              }
              if (d.toString().indexOf('add_') > -1) {
                return d.split('add_')[1];
              }

              if (item.controlId === 'wfstatus') {
                return (
                  _.get(
                    _.find(WFSTATUS_OPTIONS, t => t.key === d && !t.isDeleted),
                    'value',
                  ) || ''
                );
              }

              const curValue = _.get(item, 'advancedSetting.dynamicsrcFromOtherSheet')
                ? d // dynamicsrcFromOtherSheet 标识是动态选项，这种情况下options是空的。直接把值显示出来
                : _.get(
                    _.find(item.options || [], t => t.key === d && !t.isDeleted),
                    'value',
                  ) || '';
              if (d.toString().indexOf('other:') > -1) {
                return _.replace(d, 'other:', '') || curValue;
              }
              return curValue;
            })
            .join(',');
        case 14:
          const fileData = getAttachmentData({ value: data });
          return fileData.map(f => f.originalFileName || f.originalFilename).join(',');
        case 15:
        case 16:
          const showFormat = getShowFormat(item);
          return data ? moment(data).format(showFormat) : '';
        //关联记录单条
        case 29:
          const formatData = safeParse(data || '[]', 'array')[0] || {};
          let titleControl;
          if (_.get(item, 'relationControls.length')) {
            titleControl = _.find(item.relationControls, r => r.attribute === 1) || {};
          } else if (_.get(window, 'worksheetControlsCache.' + item.dataSource)) {
            titleControl =
              _.find(_.get(window, 'worksheetControlsCache.' + item.dataSource) || [], r => r.attribute === 1) || {};
          }
          return titleControl ? renderText({ ...titleControl, value: formatData.name }) : formatData.name;
        //公式
        case 31:
          const dot = item.dot || 0;
          const val = Number(data || 0).toFixed(dot);
          return _.get(item, 'advancedSetting.dotformat') === '1' ? formatStrZero(val) : val;
        // 级联
        case 35:
          return safeParse(data || '[]', 'array')
            .map(item => item.name)
            .join();
        // 检查框
        case 36:
          if (_.includes(['1', '2'], item.advancedSetting.showtype)) {
            const itemnames = getSwitchItemNames(item, { needDefault: true });
            return (
              _.get(
                _.find(itemnames, i => i.key === data),
                'value',
              ) || ''
            );
          }
          return data === '1' ? 'true' : 'false';
        // 定位
        case 40:
          const locationData = safeParse(data || '{}');
          return _.isEmpty(locationData)
            ? ''
            : locationData.title || locationData.address
            ? [locationData.title, locationData.address].filter(o => o).join(' ')
            : `${_l('经度：%0', locationData.x)} ${_l('纬度：%0', locationData.y)}`;
        case 46:
          return data ? moment(data, 'HH:mm:ss').format(item.unit === '6' ? 'HH:mm:ss' : 'HH:mm') : '';
        default:
          return data;
      }
    //控件为数值、金额、等级
    case 6:
    case 8:
    case 28:
      //选项赋分值
      if (isEnableScoreOption(item)) {
        const selectOptions = (item.options || []).filter(item => _.includes(JSON.parse(data || '[]'), item.key));
        if (!selectOptions.length) return '';
        return selectOptions.reduce((total, cur) => {
          return total + Number(cur.score || 0);
        }, 0);
      } else {
        return data;
      }
    case 10:
    case 11:
    case 9:
      if (item.type === 2) {
        if (!control.advancedSetting.dynamicsrcFromOtherSheet) {
          const option = _.find(control.options, { value: data });
          const other = _.find(control.options, { key: 'other' });
          if (option) { // 如果找到匹配的选项。选中匹配的项
            return `[${JSON.stringify(option.key)}]`;
          } else if (control.advancedSetting.allowadd === '1') { // 否则判断是否可以新增选项
            return `[${JSON.stringify('add_' + data)}]`;
          } else if (other && !other.isDeleted) { // 否则判断是否有其它选项
            return `[${JSON.stringify('other:' + data)}]`;
          } else {
            return '[]';
          }
        }
        return `[${JSON.stringify(data)}]`;
      } else {
        return data;
      }
    default:
      return data;
  }
};

// 特殊手机号验证是否合法
export const specialTelVerify = value => {
  return /\+61\d{9}$|\+861[3-9]\d{9}$/.test(value || '');
};

export { getEmbedValue } from 'src/util/embedTemplate';

export const getBarCodeValue = ({ data, control, codeInfo }) => {
  const { enumDefault, enumDefault2, dataSource } = control;
  const { appId, worksheetId, viewId, recordId } = codeInfo;
  if ((enumDefault === 1 || (enumDefault === 2 && enumDefault2 === 3)) && !dataSource) return '';
  if (dataSource === 'rowid') return recordId;
  if (enumDefault === 2) {
    // 记录内部访问链接
    if (enumDefault2 === 1) {
      return recordId
        ? `${location.origin}/app/${appId}/${worksheetId}/${viewId}/row/${recordId}`
        : `${md.global.Config.WebUrl}app/${appId}/newrecord/${worksheetId}/${viewId}/`;
    }
  }
  const selectControl = _.find(data, i => i.controlId === dataSource);
  if (!(selectControl || {}).value) return '';
  if (enumDefault === 1) {
    const repVal = String(selectControl.value).replace(/[^a-zA-Z0-9@#$%&-=_;:,<>?!\/\^\*\(\)\+\[\]\{\}\|\.\s]/g, '');
    return getStringBytes(repVal) <= 128 ? repVal : getStrBytesLength(repVal, 128);
  }
  return String(selectControl.value).substr(0, 300);
};

// 是否需要校验短信验证码
export const checkMobileVerify = (data, smsVerificationFiled) => {
  if (!smsVerificationFiled) return false;
  const selectControl = _.find(data, i => i.controlId === smsVerificationFiled);
  if (!selectControl) return false;
  // 手机号是否是电话 | 手机号只读 ｜ 手机号隐藏
  if (selectControl.type !== 3) return false;
  if (!controlState(selectControl, FROM.PUBLIC_ADD).editable || !controlState(selectControl, FROM.PUBLIC_ADD).visible)
    return false;
  if (!selectControl.value) return false;
  return true;
};

// 选项其他类型处理
export const getCheckAndOther = value => {
  let checkIds = [];
  let otherValue = '';

  if (Array.isArray(value) || (typeof value === 'string' && value.trim().startsWith('['))) {
    (parseOptionValue(value) || []).forEach(item => {
      if ((item || '').toString().indexOf('other:') > -1) {
        otherValue = _.replace(item, 'other:', '');
        checkIds.push('other');
      } else {
        checkIds.push(item);
      }
    });
  }

  return { checkIds, otherValue };
};

// 查询文本类失焦校验(文本扫码特殊处理)
export const unTextSearch = item => {
  return (
    _.includes(UN_TEXT_TYPE, item.type) ||
    (item.type === 2 && browserIsMobile() && (item.strDefault || '10').split('')[1] === '1')
  );
};

// 渲染计数
export const renderCount = item => {
  const { type, enumDefault, value, advancedSetting } = item;
  let count;

  // 人员多选、部门多选、多条卡片
  if (
    (_.includes([26, 27], type) && enumDefault === 1) ||
    (type === 29 && enumDefault === 2 && _.includes(['1', '2'], advancedSetting.showtype))
  ) {
    const recordsCount = getRelateRecordCountFromValue(value, item.count);
    count = _.isUndefined(recordsCount) ? item.count : recordsCount;
  }

  if (type === 29 && advancedSetting.showtype === String(RELATE_RECORD_SHOW_TYPE.TABLE)) {
    const state = item.store.getState();
    count = state.loading
      ? (item.value === '[]' ? '0' : item.value)
      : typeof state.tableState.countForShow !== 'undefined'
        ? state.tableState.countForShow
        : state.tableState.count;

    count = String(count);
  }

  // 附件
  if (type === 14) {
    const files = JSON.parse(value || '[]');

    if (_.isArray(files)) {
      count = files.length;
    } else if (files) {
      count =
        (_.isArray(files.attachments) ? files.attachments.length : 0) +
        (_.isArray(files.knowledgeAtts) ? files.knowledgeAtts.length : 0) +
        (_.isArray(files.attachmentData) ? files.attachmentData.length : 0);
    }
  }

  // 子表
  if (type === 34) {
    try {
      if (getSubtableCount(value) !== undefined) {
        count = getSubtableCount(value);
      } else if (value && typeof value === 'object') {
        count = filterEmptyChildTableRows(value.rows || []).length;
      }
      if (count > 1000) {
        count = 1000;
      }
    } catch (err) {
      console.log(err);
    }
  }

  return count ? `(${count})` : null;
};

//控件切换成size情况，兼容老数据
export const halfSwitchSize = (item, from) => {
  const half =
    item.half ||
    (item.type === 28 && item.enumDefault === 1) ||
    (item.type === 29 &&
      item.enumDefault === 1 &&
      parseInt(item.advancedSetting.showtype, 10) === 3 &&
      from !== FROM.H5_ADD &&
      from !== FROM.PUBLIC_ADD);

  return half ? 6 : 12;
};

// 人员控件选择范围处理
export const dealUserRange = (control = {}, data = []) => {
  if (!JSON.parse(_.get(control, 'advancedSetting.userrange') || '[]').length) return false;

  let ranges = {};

  function getArrKey(item) {
    let curKey = '';
    const range_types = {
      appointedAccountIds: [1, 26], // 用户
      appointedDepartmentIds: [2, 27], // 部门
      appointedOrganizeIds: [3, 48], // 组织
    };
    Object.keys(range_types).forEach(k => {
      if (_.includes(range_types[k], item.type)) {
        curKey = k;
      }
    });
    return curKey;
  }

  JSON.parse(_.get(control, 'advancedSetting.userrange') || '[]').map(item => {
    if (item.type === 4) {
      if (item.rcid) {
        const parentControl = _.find(data, i => i.controlId === item.rcid) || {};
        const control = safeParse(parentControl.value || '[]', 'array')[0];
        const sourcevalue = control && JSON.parse(control.sourcevalue)[item.cid];
        const currentItem = _.find(parentControl.relationControls || [], re => re.controlId === item.cid);
        const sourceVal = sourcevalue && safeParse(sourcevalue);
        if (currentItem && _.isArray(sourceVal)) {
          const arrKey = getArrKey(currentItem);
          ranges[arrKey] = _.uniq((ranges[arrKey] || []).concat(sourceVal.map(s => s[FILTER_TYPE[currentItem.type]])));
        }
      } else {
        const currentItem = _.find(data || [], d => d.controlId === item.cid);
        if (currentItem) {
          const arrKey = getArrKey(currentItem);
          ranges[arrKey] = _.uniq(
            (ranges[arrKey] || []).concat(
              JSON.parse(currentItem.value || '[]').map(i => i[FILTER_TYPE[currentItem.type]]),
            ),
          );
        }
      }
    } else {
      const arrKey = getArrKey(item);
      ranges[arrKey] = _.uniq((ranges[arrKey] || []).concat(item.value));
    }
  });
  return ranges;
};

// 加载第三方集成 SDK
export function loadSDK() {
  const { IsLocal } = md.global.Config;
  const isWxWork = window.navigator.userAgent.toLowerCase().includes('wxwork');
  const isWx = window.navigator.userAgent.toLowerCase().includes('micromessenger') && !IsLocal && !isWxWork;
  const isWeLink = window.navigator.userAgent.toLowerCase().includes('huawei-anyoffice');
  const isDing = window.navigator.userAgent.toLowerCase().includes('dingtalk');
  const isFeishu = window.navigator.userAgent.toLowerCase().includes('feishu');

  if (isDing && !window.dd) {
    $.getScript('https://g.alicdn.com/dingding/dingtalk-jsapi/2.6.41/dingtalk.open.js');
  }
  if (isWeLink && !window.HWH5) {
    $.getScript('https://open-doc.welink.huaweicloud.com/docs/jsapi/2.0.4/hwh5-cloudonline.js');
  }
  if (isWx && !window.wx) {
    $.getScript('https://res2.wx.qq.com/open/js/jweixin-1.6.0.js');
  }
  if (isWxWork && !window.wx) {
    $.getScript('https://res.wx.qq.com/open/js/jweixin-1.2.0.js');
  }
  if (isFeishu && !window.h5sdk) {
    $.getScript('https://lf1-cdn-tos.bytegoofy.com/goofy/lark/op/h5-js-sdk-1.5.19.js');
  }
}

export const getControlsByTab = (controls = [], widgetStyle = {}, from, ignoreSection = false, otherTabs = []) => {
  // 基础控件
  let commonData = [];
  // 特殊控件
  let tabData = [];
  // 老的关联列表
  let oldRelateList = [];
  const tabPosition = widgetStyle.tabposition || '1';
  const isMobile = browserIsMobile();

  function sortList(list = []) {
    return list.sort((a, b) => {
      if (a.row === b.row) {
        return a.col - b.col;
      }
      return a.row - b.row;
    });
  }

  if (ignoreSection) {
    return { commonData: sortList(controls), tabData: [] };
  }

  controls
    .filter(c => !_.includes(ALL_SYS, c.controlId))
    .forEach(item => {
      if (item.type === 52) {
        item.child = sortList(controls.filter(i => i.sectionId === item.controlId));
        tabData.push(item);
      } else if (isTabSheetList(item)) {
        tabData.push(item);
      } else if (isOldSheetList(item)) {
        oldRelateList.push(item);
      } else if (!item.sectionId) {
        commonData.push(item);
      }
    });

  commonData = sortList(commonData);
  tabData = sortList(tabData).concat(sortList(oldRelateList));

  // h5或者配置在顶部的
  if (isMobile || (isMobile && !_.isEmpty(otherTabs)) || (_.includes(['2', '3', '4'], tabPosition) && !ignoreSection)) {
    const defaultTab = [
      {
        controlId: 'detail',
        controlName: widgetStyle.deftabname || _l('详情'),
        type: 52,
        sectionId: '',
        child: commonData,
        advancedSetting: { icon: widgetStyle.tabicon },
      },
    ];
    const allCommonHide = _.every(commonData, c => !(controlState(c, from).visible && !c.hidden));
    tabData = allCommonHide
      ? isMobile && !_.isEmpty(otherTabs)
        ? defaultTab.concat(tabData)
        : tabData
      : defaultTab.concat(tabData);
    commonData = [];
  }

  tabData = tabData.filter(v => (v.type == 52 ? v.child.length : true));

  if (isMobile) {
    // 将关联列表表格、标签页表格转换为卡片形式
    const updateMobileControls = (control = {}) => {
      if (_.includes([29, 51], control.type)) {
        const showType = _.get(control, 'advancedSetting.showtype');
        return {
          ...control,
          advancedSetting: {
            ...control.advancedSetting,
            showtype: control.type === 51 && showType === '5' ? '1' : _.includes(['5', '6'], showType) ? '2' : showType,
            icon: control.type === 29 && _.includes(['2', '6'], showType) ? 'link_record' : 'Worksheet_query',
          },
          sourceControlType: _.includes(['5', '6'], showType) ? 2 : control.sourceControlType,
        };
      }
      return control;
    };
    tabData = tabData.map(item => {
      return {
        ...updateMobileControls(item),
        child: (item.child || []).map(v => updateMobileControls(v)),
      };
    });
    commonData = commonData.map(v => updateMobileControls(v));
    if (_.isEmpty(commonData) && _.isEmpty(otherTabs) && tabData.length === 1) {
      commonData = tabData[0].child;
      tabData = [];
    }
  }

  return { commonData, tabData };
};

export const getValueStyle = data => {
  const item = Object.assign({}, data);
  let type = item.type;
  let { valuecolor = '#333', valuesize = '0', valuestyle = '0000' } = item.advancedSetting || {};
  if (item.type === 30) {
    valuecolor = _.get(item, 'sourceControl.advancedSetting.valuecolor') || '#333';
    valuesize = _.get(item, 'sourceControl.advancedSetting.valuesize') || '0';
    valuestyle = _.get(item, 'sourceControl.advancedSetting.valuestyle') || '0000';
    type = _.get(item, 'sourceControl.type');
  }
  return _.includes(HAVE_VALUE_STYLE_WIDGET, type)
    ? {
        type,
        isTextArea: item.type === 2 && item.enumDefault === 1,
        height: valuesize !== '0' ? (parseInt(valuesize) - 1) * 2 + 40 : 36,
        size: TITLE_SIZE_OPTIONS[valuesize],
        valueStyle: item.value ? `color: ${valuecolor} !important;${getTitleStyle(valuestyle)}` : '',
      }
    : { type };
};

// 部门控件渲染数据处理，后期可能有组织角色
export const dealRenderValue = (value, advancedSetting = {}) => {
  const { showdelete, allpath } = advancedSetting;
  const tempValue = _.isArray(value) ? value : safeParse(value || '[]');
  let deleteCount = 0;
  const result = [];

  tempValue.map(item => {
    if (item.isDelete) {
      deleteCount += 1;
    } else {
      const pathValue = (
        allpath === '1' ? (item.departmentPath || []).sort((a, b) => b.depth - a.depth).map(i => i.departmentName) : []
      ).concat([item.departmentName]);

      result.push({
        ...item,
        departmentName: pathValue.join('  /  '),
      });
    }
  });

  if (showdelete === '1' && !!deleteCount) {
    result.push({
      departmentId: '',
      departmentName: _l('已删除'),
      isDelete: true,
      deleteCount,
    });
  }
  return result;
};

// 标题隐藏按横向排列
export const getHideTitleStyle = (item = {}, data = []) => {
  const rowWidgets = data.filter(i => i.row === item.row);

  return rowWidgets.every(row => _.get(row, 'advancedSetting.hidetitle') === '1' && supportDisplayRow(row))
    ? { displayRow: true, titlewidth_pc: '0' }
    : {};
};

export const getArrBySpliceType = (filters = []) => {
  let num = 0;
  return Object.values(
    filters.reduce((res, item) => {
      res[num] ? res[num].push(item) : (res[num] = [item]);
      if (item.spliceType === 2) {
        num++;
      }
      return res;
    }, {}),
  );
};

// 不允许重复传参格式处理
export const formatControlValue = (value, type) => {
  if (_.includes([26, 29], type)) {
    return safeParse(value.startsWith('deleteRowIds') ? '[]' : value || '[]')
      .map(ac => ac[FILTER_TYPE[type]])
      .join('');
  }
  return value;
};

//非文本类控件
export const isUnTextWidget = (data = {}) => {
  //200自定义控件
  const UN_TEXT_TYPE = [9, 10, 11, 14, 15, 16, 19, 23, 24, 26, 27, 28, 29, 34, 35, 36, 40, 42, 45, 46, 47, 48, 200];
  if (_.includes(UN_TEXT_TYPE, data.type)) return true;
  if (data.type === 6 && _.includes(['2', '3'], _.get(data, 'advancedSetting.showtype'))) return true;
  if (data.type === 2 && browserIsMobile() && (data.strDefault || '10').split('')[1] === '1') return true;
  return false;
};

export const isPublicLink = () => {
  const {
    isPublicForm,
    isPublicView,
    isPublicPage,
    isPublicRecord,
    isPublicQuery,
    isPublicFormPreview,
    isPublicWorkflowRecord,
  } = _.get(window, 'shareState') || {};
  return (
    _.get(window, 'isPublicWorksheet') ||
    isPublicForm ||
    isPublicView ||
    isPublicPage ||
    isPublicRecord ||
    isPublicQuery ||
    isPublicFormPreview ||
    isPublicWorkflowRecord
  );
};
