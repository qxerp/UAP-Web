// Default metadata is stored in Chinese; custom names and app translations belong to the app.
export function getWorksheetRecordName(entityName, translatedName) {
  if (translatedName) return translatedName;
  return !entityName || entityName === '记录' ? _l('记录') : entityName;
}
