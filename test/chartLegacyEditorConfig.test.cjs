const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const parser = require('@babel/parser');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
test('legacy sparse display settings can open the chart editor', () => {
 const source = fs.readFileSync('src/pages/Statistics/common.js','utf8');
 const ast = parser.parse(source,{sourceType:'module'});
 const fn = ast.program.body.find(n=>n.type==='ExportNamedDeclaration' && n.declaration?.id?.name==='initConfigDetail').declaration;
 const init = vm.runInNewContext(`(${source.slice(fn.start,fn.end)})`,{_:require('lodash'),_l:x=>x, reportTypes:{BarChart:1,LineChart:2,PieChart:3,DualAxes:7},normTypes:[{value:1,text:'Sum'}],isNumberControl:()=>false,normalizeChartReportData:loadReactModule('src/pages/Statistics/Charts/chartConfigDefaults.js').normalizeChartReportData});
 const data={reportType:1,controls:[],xaxes:{controlId:'code'},yaxisList:[],summary:{type:1,name:'Count'},displaySetup:{showLegend:true}};
 const result=init('saved',data,{},{});
 assert.ok(result.currentReport.displaySetup.xdisplay);
 assert.ok(result.currentReport.displaySetup.ydisplay);
 assert.equal(result.currentReport.filter.rangeType,18);
 assert.ok(Array.isArray(result.currentReport.sorts));
 assert.equal(data.displaySetup.xdisplay,undefined);
 const pie = init('saved-pie', {
  ...data,
  reportType: 3,
  rightY: {},
  controls: [{ controlId: 'code', controlName: '牌号', type: 29 }],
 }, {}, {});
 assert.equal(pie.currentReport.rightY, undefined);
 assert.equal(pie.currentReport.xaxes.controlName, '牌号');
});
