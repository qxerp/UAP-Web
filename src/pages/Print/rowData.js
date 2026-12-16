const getMemberName = member => {
  if (!member) return '';
  if (typeof member === 'string') return member;
  return member.fullname || member.fullName || member.name || member.accountName || '';
};

const parseRowData = value => {
  if (!value || typeof value !== 'string') return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    return {};
  }
};

export const mergePrintRowData = (printData = {}, rowDetail = {}) => {
  const rowValues = parseRowData(rowDetail.rowData);
  const sourceControls = rowDetail.formData || rowDetail.templateControls || printData.receiveControls || [];
  const saveControls = printData.saveControls || [];
  const savedControlIds = new Set(saveControls.map(control => control.controlId).filter(Boolean));
  const hasSavedControls = saveControls.length > 0;
  const receiveControls = sourceControls.map(control => ({
    ...control,
    value: control.value !== undefined ? control.value : rowValues[control.controlId],
    checked: hasSavedControls ? savedControlIds.has(control.controlId) : control.checked !== false,
  }));

  return {
    ...printData,
    rowId: rowDetail.rowId || printData.rowId,
    formName: printData.formName || rowDetail.worksheetName || printData.formName,
    ownerAccount: getMemberName(rowDetail.ownerAccount) || printData.ownerAccount,
    createAccount: getMemberName(rowDetail.createAccount) || printData.createAccount,
    updateAccount: getMemberName(rowDetail.editAccount || rowDetail.updateAccount) || printData.updateAccount,
    createTime: rowDetail.createTime || printData.createTime,
    updateTime: rowDetail.updateTime || printData.updateTime,
    receiveControls,
  };
};
