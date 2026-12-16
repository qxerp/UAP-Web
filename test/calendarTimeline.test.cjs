const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const dom = { window: require('jsdom').jsdom('<div id="calendar"></div>').defaultView };
global.window = dom.window; global.document = dom.window.document;
const $ = require('jquery'); global.$ = $;
global._l = text => text;
const filename = path.resolve(__dirname, '../src/pages/calendar/modules/calendar/calendar.js');
const original = Module._load;
let Calendar;
try {
 Module._load = function(name,...args) {
  if (name === 'moment') return original.call(this,name,...args);
  if (name === '../comm/comm') return {settings:{otherUsers:[]}};
  return {};
 };
 const m = new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
 m._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8')+'\nexport { Calendar };',{loader:'js',format:'cjs'}).code,filename);
 Calendar=m.exports.Calendar;
} finally {Module._load=original;}
test('calendar provides visible fallback colors for native schedule events',()=>{
 let options;$.fn.fullCalendar=function(value){options=value;return this;};
 Calendar.Method.getCategoryIDsFun=()=>'';
 Calendar.Method.loadFullCalendar({date:'2026-10-19',currentView:'agendaDay',scrollTime:'08:00'});
 assert.ok(options.eventColor,'native events without a color are invisible');
 assert.ok(options.eventTextColor);assert.notEqual(options.eventTextColor,options.eventColor);
});
test('current time line uses time-grid geometry and is absent outside today',()=>{
 assert.equal(typeof Calendar.Method.updateCurrentTimeIndicator,'function');
 const moment=require('moment');
 $.fullCalendar={moment};
 const today=moment('2026-10-19T15:30:00');
 $('#calendar').html('<div class="fc-time-grid"><div class="fc-bg"><table><tr><td data-date="2026-10-19"></td></tr></table></div></div>');
 const view={name:'agendaDay',timeGrid:{computeDateTop:()=>635.5}};
 $.fn.fullCalendar=function(){return view;};
 Calendar.Method.updateCurrentTimeIndicator(today);
 assert.equal($('.calendarNowIndicator').length,1);
 assert.equal($('.calendarNowIndicator')[0].style.top,'635.5px');
 Calendar.Method.updateCurrentTimeIndicator(moment('2026-10-20T15:30:00'));
 assert.equal($('.calendarNowIndicator').length,0);
});
test('legacy calendar measures 18:30–20:45 as a duration block with visible fallback skin',()=>{
 const vendor = path.resolve(__dirname,'../src/pages/calendar/modules/calendarControl/javascript/fullcalendar.js');
 const m = new Module(vendor,module);m.filename=vendor;m.paths=Module._nodeModulePaths(path.dirname(vendor));
 m._compile(esbuild.transformSync(fs.readFileSync(vendor,'utf8'),{format:'cjs'}).code,vendor);
 $.expr.filters.visible=()=>true;
 $.browser={msie:false};
 $('#calendar').empty().fullCalendar({defaultView:'agendaDay',defaultDate:'2026-10-19',height:600,eventColor:'#E3F2FD',eventTextColor:'#1F4B7A',events:[]});
 const view=$('#calendar').fullCalendar('getView');
 assert.ok(view.timeGrid);
 const grid=view.timeGrid;
 // Initial render can measure the grid while its parent is still detached.
 // Fetch completion must discard those offsets before positioning events.
 const measuredTops=Array.from({length:49},(_,i)=>i*20.5);
 grid.slatTops=measuredTops.map(v=>239.375+v*47/82);
 const measure=grid.computeSlatTops;
 grid.computeSlatTops=function(){this.slatTops=measuredTops.slice();};
 grid.renderEvents([]);
 assert.deepEqual(grid.slatTops,measuredTops,'event rendering must refresh stale slot geometry');
 grid.destroyEvents();
 grid.computeSlatTops=measure;
 grid.slatTops=Array.from({length:49},(_,i)=>i*20.5);
 const moment=$.fullCalendar.moment;
 const seg={start:moment('2026-10-19T18:30:00'),end:moment('2026-10-19T20:45:00')};
 grid.computeSegVerticals([seg]);
 assert.equal(seg.bottom-seg.top,92.25);
 assert.match(grid.getEventSkinCss({}),/background-color:#E3F2FD/);
 assert.match(grid.getEventSkinCss({color:'#F44336'}),/background-color:#F44336/);
 Calendar.Method.updateCurrentTimeIndicator(moment('2026-10-19T15:30:00'));
 assert.equal($('.calendarNowIndicator').length,1);
 assert.equal(parseFloat($('.calendarNowIndicator')[0].style.top),635.5);
 $('#calendar').fullCalendar('destroy');
});
