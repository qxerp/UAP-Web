function isWorksheetInheritanceEnabled(globalState = typeof md === 'undefined' ? undefined : md) {
  return !!(
    globalState &&
    globalState.global &&
    globalState.global.SysSettings &&
    globalState.global.SysSettings.worksheetInheritanceLicensed === true &&
    globalState.global.SysSettings.enableWorksheetInheritance === true
  );
}

module.exports = { isWorksheetInheritanceEnabled };
