import React from 'react';
import DynamicDefaultValue from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue';
import _ from 'lodash';

// 填写内容里每个字段的默认值编辑器。
// 单选/多选（9/10/11）曾经只提供静态选项下拉，无法引用当前记录字段；
// 现在与其它类型一样走 DynamicDefaultValue，由 util.getControls 保证
// 只有“相同选项集”的字段可选，避免选项值语义错配。
export default function Input(props) {
  const { data = {} } = props;
  const getAdvancedSetting = () => {
    let { advancedSetting = {} } = data;
    let { defsource = '' } = advancedSetting;
    try {
      defsource = JSON.parse(defsource);
    } catch (error) {
      defsource = defsource;
    }
    if (data.type === 34 && defsource.length <= 0) {
      //子表 默认值清空呈现异化
      return { ...advancedSetting, defaulttype: '' };
    } else {
      return advancedSetting;
    }
  };
  // 选项控件自身的 default 属于控件配置，不能自动变成填写内容的默认值
  const isOptionControl = [9, 10, 11].includes(data.type);
  return (
    <DynamicDefaultValue
      {..._.pick(props, ['allControls', 'globalSheetInfo', 'onChange', 'titleControl'])}
      data={{
        ...props.data,
        ...(isOptionControl ? { default: '' } : {}),
        advancedSetting: getAdvancedSetting(),
      }}
      from={1}
      writeObject={props.writeObject}
    />
  );
}
