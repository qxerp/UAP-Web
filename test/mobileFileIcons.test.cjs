const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const webpack = require('webpack');
const Extract = require('mini-css-extract-plugin');

test('production base CSS references the original attachment images without embedding them', async () => {
  process.env.NODE_ENV = 'production';
  const root = path.resolve(__dirname,'../src/common/mdcss');
  const output = fs.mkdtempSync(path.join(os.tmpdir(),'mobile-file-icons-'));
  const compiler = webpack({ mode:'production', entry:path.join(root,'basic.css'),
    module:require('../CI/webpack.config').module, plugins:[new Extract({filename:'base.css'})],
    optimization:{minimize:false}, output:{path:output} });
  try {
    const result = await new Promise((ok,fail)=>compiler.run((err,stats)=>err?fail(err):ok(stats)));
    assert.equal(result.hasErrors(),false,result.toString('errors-only'));
    const css = fs.readFileSync(path.join(output,'base.css'),'utf8');
    const source = fs.readFileSync(path.join(root,'basic.css'),'utf8');
    const files = [...new Set([...source.matchAll(/url\(['"]?newfileIcons\/([\w-]+\.png)/g)].map(m=>m[1]))];
    assert.ok(files.length > 30);
    for (const file of files) {
      const name = fs.readdirSync(path.join(output,'static')).find(n=>n.startsWith(path.parse(file).name+'.') && n.endsWith('.png'));
      assert.ok(name, file+' must remain available on demand');
      assert.ok(css.includes('static/'+name));
      assert.deepEqual(fs.readFileSync(path.join(output,'static',name)),fs.readFileSync(path.join(root,'newfileIcons',file)));
    }
  } finally {
    await new Promise((ok,fail)=>compiler.close(err=>err?fail(err):ok()));
    fs.rmSync(output,{recursive:true,force:true});
  }
});
