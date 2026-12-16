const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
global._l = value => value;
global.window = {};
const noop = () => null;
const mocks = {
 'worksheet/components/CellControls': ({cell}) => React.createElement('span', null, cell.value || 'empty'),
 'worksheet/components/CellControls/renderText': cell => cell.value || '',
 'worksheet/components/CellControls/Switch': noop, 'worksheet/components/RecordOperate': noop,
 'ming-ui': { Icon: noop }, 'antd-mobile': { Checkbox: noop },
 'worksheet/styled': { FlexCenter: 'div', Text: 'span' },
 'src/pages/worksheet/util': { checkCellIsEmpty: value => !value, getRecordColor: noop, getControlStyles: noop },
 'src/util': { getAdvanceSetting: view => view.advancedSetting || {}, browserIsMobile: () => false },
 './CardCoverImage': noop, 'src/pages/FormSet/util.js': { isOpenPermit: () => false },
 'src/pages/FormSet/config.js': { permitList: {} },
 '../util': { getCardDisplayPara: ({currentView}) => currentView, getMultiRelateViewConfig: view => view, isListRelate: () => false, isTextTitle: () => true },
 'src/components/newCustomFields/tools/utils': { controlState: () => ({editable: false}) },
 'worksheet/common/newRecord/addRecord': noop, 'src/util/transControlDefaultValue': {},
 'src/pages/worksheet/common/ViewConfig/util.js': { getCanDisplayControls: fields => fields },
};
const filename = path.resolve(__dirname, '../src/pages/worksheet/views/components/BaseCard.jsx');
const original = Module._load;
let Card;
try {
 Module._load = function(name, ...args) { return Object.hasOwn(mocks,name) ? mocks[name] : original.call(this,name,...args); };
 const mod = new Module(filename,module); mod.paths = Module._nodeModulePaths(path.dirname(filename));
 mod._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename); Card = mod.exports.default;
} finally { Module._load = original; }
function render(abstract) {
 const fields = [{controlId:'title',attribute:1,type:2,value:'Record title'},{controlId:'description',type:2,value:'Description',controlName:'描述'},{controlId:'file',type:14,value:'Attachment',controlName:'附件'}];
 return renderToStaticMarkup(React.createElement(Card,{currentView:{viewType:3,showControlName:true,advancedSetting:{abstract}},data:{rowId:'row',fields,formData:fields,abstractValue:abstract === 'title' ? 'Record title' : 'Separate summary'},fieldShowCount:2}));
}
test('gallery displays title once while keeping two configured fields', () => {
 const html = render('title');
 assert.equal((html.match(/>Record title</g)||[]).length,1);
 assert.ok(html.includes('Description') && html.includes('Attachment'));
});
test('gallery keeps a distinct configured summary', () => {
 assert.ok(render('description').includes('Separate summary'));
});
