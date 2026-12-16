/**
 * 控件类型枚举
 * 与后端 ControlType.java 对应
 * 值来源于 ComponentTypeKeyConstant
 */
export enum ControlType {
  TEXT = 2,
  PHONE = 3,
  MAIL = 5,
  NUMBER = 6,
  AMOUNT = 8,
  SELECT_TILE = 9,
  SELECT_MULTI = 10,
  SELECT = 11,
  ATTACHMENT = 14,
  DATE = 15,
  DATE_TIME = 16,
  AREA_PROVINCE = 19,
  LINK_FREE = 21,
  AREA_CITY = 23,
  AREA = 24,
  BIG_AMOUNT = 25,
  MEMBER = 26,
  DEPARTMENT = 27,
  LEVEL = 28,
  RELATION_RECORD = 29,
  OTHER_FORM_FIELD = 30,
  FORMULA_NUM = 31,
  TEXT_COMPOSE = 32,
  AUTO_CODE = 33,
  SUB_FORM = 34,
  LEVEL_LINK = 35,
  INSPECT_ITEM = 36,
  SUM = 37,
  FORMULA_DATE = 38,
  RICH_TEXT = 41,
  SIGN = 42,
  TIME = 46,
  ROLE = 48,
  QUERY_RECORD = 51,
}

/**
 * 控件类型标签映射
 */
export const ControlTypeLabels: Record<number, string> = {
  [ControlType.TEXT]: '文本',
  [ControlType.PHONE]: '电话',
  [ControlType.MAIL]: '邮箱',
  [ControlType.NUMBER]: '数值',
  [ControlType.AMOUNT]: '金额',
  [ControlType.SELECT_TILE]: '单选平铺',
  [ControlType.SELECT_MULTI]: '多选',
  [ControlType.SELECT]: '单选',
  [ControlType.ATTACHMENT]: '附件',
  [ControlType.DATE]: '日期',
  [ControlType.DATE_TIME]: '日期时间',
  [ControlType.AREA_PROVINCE]: '省',
  [ControlType.LINK_FREE]: '自由连接',
  [ControlType.AREA_CITY]: '市',
  [ControlType.AREA]: '地区',
  [ControlType.BIG_AMOUNT]: '大写金额',
  [ControlType.MEMBER]: '成员',
  [ControlType.DEPARTMENT]: '部门',
  [ControlType.LEVEL]: '等级',
  [ControlType.RELATION_RECORD]: '关联记录',
  [ControlType.OTHER_FORM_FIELD]: '他表字段',
  [ControlType.FORMULA_NUM]: '公式（数字）',
  [ControlType.TEXT_COMPOSE]: '文本组合',
  [ControlType.AUTO_CODE]: '自动编号',
  [ControlType.SUB_FORM]: '子表',
  [ControlType.LEVEL_LINK]: '级联选择',
  [ControlType.INSPECT_ITEM]: '检查项',
  [ControlType.SUM]: '汇总',
  [ControlType.FORMULA_DATE]: '公式（日期）',
  [ControlType.RICH_TEXT]: '富文本',
  [ControlType.SIGN]: '签名',
  [ControlType.TIME]: '时间',
  [ControlType.ROLE]: '组织角色',
  [ControlType.QUERY_RECORD]: '查询记录',
};

/**
 * 根据类型码获取标签
 */
export function getControlTypeLabel(code: number): string {
  return ControlTypeLabels[code] || '未知';
}
