// 根据工作流节点的配置，过滤掉不需要展示的字段
export function filterControlsByFlowNode(controls = [], flowNode = {}) {
  const { addNotAllowView, formProperties = [] } = flowNode;

  return controls.reduce((newControls, control) => {
    const curFormProperties = formProperties.find(rule => rule.id === control.controlId);

    // 没有配置 formProperties 的控件认为是新增的控件
    if (!curFormProperties) {
      // addNotAllowView:
      //   true  → 新增字段默认不可查看（隐藏）
      //   false → 新增字段默认可查看（只读，不可编辑）
      if (!addNotAllowView) {
        newControls.push({
          ...control,
          disabled: true,
          controlPermissions: '100',
          fieldPermission: '100',
        });
      }
      return newControls;
    }

    switch (curFormProperties.property) {
      case 1: { // 可查看；子表的操作权限单独配置
        const editableSubform =
          control.type === 34 &&
          curFormProperties.workflow === true &&
          ['allowAdd', 'allowEdit', 'allowCancel'].some(key => curFormProperties[key] === '1');
        // 子表父字段仍是“可查看”，但必须放开容器才能执行已授权的明细操作。
        // ChildTable 继续按各操作开关和 subFormProperties 限制行、列权限。
        const permissions = editableSubform ? '110' : '100';
        newControls.push({
          ...control,
          disabled: !editableSubform,
          controlPermissions: permissions,
          fieldPermission: permissions,
        });
        break;
      }
      case 2: // 可编辑
        newControls.push({ ...control, controlPermissions: '110', fieldPermission: '110' });
        break;
      case 3: // 必填
        newControls.push({ ...control, required: true, controlPermissions: '110', fieldPermission: '110' });
        break;
      // case 4: // 不显示
      //   break;
      default:
        break;
    }

    return newControls;
  }, []);
}
