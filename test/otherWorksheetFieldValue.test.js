const assert = require('assert');
const getOtherWorksheetFieldValue = require('../src/components/newCustomFields/tools/otherWorksheetFieldValue');

const safeParse = value => {
  if (!value) return {};
  try {
    return JSON.parse(value);
  } catch (err) {
    return {};
  }
};

const relationControlId = 'relation';
const sourceControlId = 'source-name';
const selectedRecord = {
  rowid: 'row-1',
  [sourceControlId]: '测试2',
};
const data = [
  {
    controlId: relationControlId,
    type: 29,
    value: 1,
    relationRecordData: [{ sourcevalue: JSON.stringify(selectedRecord) }],
    relationControls: [{ controlId: sourceControlId, type: 2 }],
  },
];

assert.strictEqual(
  getOtherWorksheetFieldValue(
    {
      data,
      dataSource: `$${relationControlId}$`,
      sourceControlId,
    },
    safeParse,
  ),
  '测试2',
);

console.log('otherWorksheetFieldValue list-mode regression passed');
