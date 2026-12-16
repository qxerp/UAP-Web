function getOtherWorksheetFieldValue({ data, dataSource, sourceControlId }, parseValue = window.safeParse) {
  try {
    const parentControl = data.find(control => control.controlId === dataSource.slice(1, -1));
    if (!parentControl) {
      return '';
    }

    const parsedValue = parseValue(parentControl.value);
    const valueRecord = Array.isArray(parsedValue) ? parsedValue[0] : undefined;
    const cachedRecord = Array.isArray(parentControl.relationRecordData)
      ? parentControl.relationRecordData[0]
      : undefined;
    const record = valueRecord || cachedRecord;
    if (!record) {
      return '';
    }

    const sourceControl = (parentControl.relationControls || []).find(
      control => control.controlId === sourceControlId,
    );
    const sourceData = parseValue(record.sourcevalue);
    if (sourceControl && [29, 35].includes(sourceControl.type)) {
      const sourceControlValue = parseValue(sourceData[sourceControlId]);
      const sourceControlValueRecord = Array.isArray(sourceControlValue) ? sourceControlValue[0] : undefined;
      return sourceControlValueRecord ? sourceControlValueRecord.name : '';
    }
    return sourceData[sourceControlId];
  } catch (err) {
    return '';
  }
}

module.exports = getOtherWorksheetFieldValue;
