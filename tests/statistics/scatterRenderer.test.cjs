const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');
const dependencies = process.env.QXERP_WEB_DEPENDENCIES;
if (!dependencies) throw new Error('QXERP_WEB_DEPENDENCIES must point to installed node_modules');
const jsdom = require(path.join(dependencies, 'jsdom'));
// Load before installing the DOM so optional browser workers remain disabled.
const { Scatter } = require(path.join(dependencies, '@antv/g2plot'));
(async () => {
  const sharedSource = fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics/Charts/chartPointMatch.js'), 'utf8');
  const sharedURL = `data:text/javascript;base64,${Buffer.from(sharedSource).toString('base64')}`;
  let source = fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics/Charts/scatterData.js'), 'utf8');
  source = source.replace("'./chartPointMatch'", JSON.stringify(sharedURL));
  const { formatScatterData, SCATTER_SPLIT_KEY } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  const doc = jsdom.jsdom('<!doctype html><div id="chart"></div>');
  const win = doc.defaultView;
  Object.assign(global, { window: win, document: doc, HTMLElement: win.HTMLElement, getComputedStyle: win.getComputedStyle, requestAnimationFrame: callback => setTimeout(callback, 16), cancelAnimationFrame: clearTimeout });
  win.requestAnimationFrame = global.requestAnimationFrame;
  win.cancelAnimationFrame = clearTimeout;
  // SVG renderer uses canvas only for text measurement in this headless test.
  win.HTMLCanvasElement.prototype.getContext = () => ({ save() {}, restore() {}, measureText: text => ({ width: String(text).length * 7 }) });
  const data = formatScatterData([
    { originalKey:'red',key:'Red',value:[{x:'A',originalX:'A',m:{xMetric:15,yMetric:24,sizeMetric:3}}] },
    { originalKey:'blue',key:'Blue',value:[{x:'B',originalX:'B',m:{xMetric:30,yMetric:40,sizeMetric:4}}] },
    { originalKey:'',key:'未选择',value:[{x:'C',originalX:'C',m:{xMetric:7,yMetric:8,sizeMetric:1}}] },
  ], 'team');
  const plot = new Scatter(doc.getElementById('chart'), { width:600,height:400,autoFit:false,renderer:'svg',animation:false,data,xField:'xMetric',yField:'yMetric',sizeField:'sizeMetric',size:[5,20],colorField:SCATTER_SPLIT_KEY,quadrant:{xBaseline:0,yBaseline:0,lineStyle:{stroke:'#aaaaaa'}} });
  try {
    plot.render();
    assert.equal(doc.querySelectorAll('svg').length,1);
    assert.equal(plot.chart.geometries[0].elements.length,3);
    const rendered = plot.chart.getData();
    assert.deepEqual(rendered.map(point => [point.originalId,point[SCATTER_SPLIT_KEY],point.xMetric,point.yMetric,point.sizeMetric]), [['A','red',15,24,3],['B','blue',30,40,4],['C','',7,8,1]]);
    const { scatterPointMatch } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
    const component = fs.readFileSync(path.join(__dirname, '../../src/pages/Statistics/Charts/ScatterChart.js'), 'utf8');
    const start = component.indexOf('  handleClick = '), end = component.indexOf('  handleRequestOriginalData', start);
    const arrow = component.slice(start,end).split(' = ').slice(1).join(' = ').trim();
    const factory = runInNewContext(`(function(){return ${arrow};})`, { scatterPointMatch, isFormatNumber: type => type === 6 });
    const instance = { props:{reportData:{xaxes:{controlId:'category',controlType:2},split:{controlId:'team',controlType:2}}},setState(update){this.state=update;} };
    let clicks=0;
    plot.on('element:click', event => {clicks++;factory.call(instance)(event);});
    const elements=plot.chart.geometries[0].elements;
    for(const element of elements) {
      const point=element.getData();
      plot.chart.emit('element:click',{type:'element:click',data:{data:point},gEvent:{x:1,y:2}});
      assert.deepEqual(instance.state.match,{category:point.originalId,team:point[SCATTER_SPLIT_KEY]});
    }
    assert.equal(clicks,3);
    console.log('Real G2Plot SVG scatter rendering passed: split coordinates, sizes, empty group, quadrant, native element click forwarding');
  } finally { plot.destroy(); }
  win.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
