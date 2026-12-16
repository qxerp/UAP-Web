const assert = require('assert');
require('babel-register')({ babelrc:false, presets:[['env',{modules:'commonjs'}],'stage-2'] });
const play=require('../src/pages/chat/utils/safeMediaPlay').default;
(async()=>{
 assert.equal(await play(null),false);
 assert.equal(await play({play(){throw new Error('unsupported');}}),false);
 assert.equal(await play({play(){return Promise.reject(new Error('NotAllowedError'));}}),false);
 await play({play(){}});
 assert.equal(await play({play(){return Promise.resolve(true);}}),true);
 console.log('Chat audio autoplay denial handled');
})().catch(e=>{console.error(e);process.exitCode=1;});
