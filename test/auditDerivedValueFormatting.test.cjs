const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
process.env.TZ = 'Asia/Shanghai';
const scope = { _: require('lodash'), React: require('react'), moment: require('moment'), _l: s => s,
 checkIsTextControl: () => false, getShowFormat: c => c.type === 16 ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD',
 CIRCLE_TAGS_CONTROL_TYPE: [], RECT_TAGS_CONTROL_TYPE: [6,8,15,16,31,37,38], RETURN_OBJECT_CONTROL_TYPE: [],
 WorksheetRecordLogSelectTags: () => null,
};
vm.createContext(scope);
const util = fs.readFileSync('src/util/index.js','utf8');
const start = util.indexOf('export function toFixed(');
vm.runInContext(util.slice(start,util.indexOf('\n}\n',start)+3).replace('export function toFixed','this.toFixed = function'),scope);
const cell = fs.readFileSync('src/pages/worksheet/components/CellControls/renderText.js','utf8');
vm.runInContext(cell.slice(cell.indexOf('export default function renderText(')).replace('export default function renderText','this.renderText = function'),scope);
const log = fs.readFileSync('src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog.jsx','utf8');
const code = log.slice(log.indexOf('function renderContent('),log.indexOf('const WorksheetRocordLogItem'));
vm.runInContext(esbuild.transformSync(code,{loader:'jsx',target:'es2018'}).code,scope);
for (const [control,value,expected] of [
 [{type:38,enumDefault:1,dot:0,unit:'3',advancedSetting:{}},'18.38644068287037','18天'],
 [{type:38,enumDefault:1,dot:0,unit:'3',advancedSetting:{}},0,'0天'],
 [{type:31,dot:2,advancedSetting:{}},'1.23400000001','1.23'],
 [{type:37,enumDefault:2,enumDefault2:15,advancedSetting:{}},'2026-11-13T01:16:28Z','2026-11-13'],
 [{type:37,enumDefault:3,enumDefault2:15,advancedSetting:{}},'2026-10-25T16:00:00Z','2026-10-26'],
 [{type:37,enumDefault:5,enumDefault2:6,dot:0,advancedSetting:{}},'20974.440000000002','20,974'],
]) {
 const c = {...control,controlId:'field'};
 const result = scope.renderContent({type:c.type,id:'field',oldValue:'',newValue:value,editType:0},{controls:[c]},{});
 assert.equal(result.props.newValue[0],expected);
 const old = scope.renderContent({type:c.type,id:'field',oldValue:value,newValue:'',editType:0},{controls:[c]},{});
 assert.equal(old.props.oldValue[0],expected);
}
console.log('audit derived field formatting passed');
