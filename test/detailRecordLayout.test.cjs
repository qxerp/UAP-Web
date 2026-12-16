const test=require('node:test');
const assert=require('node:assert/strict');
const {loadReactModule}=require('./raven-builder-go/render-module.cjs');
const {detailSidebarWidth}=loadReactModule('src/pages/worksheet/common/recordInfo/detailLayout.js');
test('detail sidebar remains compact on wide screens and preserves space for form',()=>{
 assert.equal(detailSidebarWidth(2027,null),360);
 assert.equal(detailSidebarWidth(1400,'400'),400);
 assert.equal(detailSidebarWidth(2027,'900'),480);
 assert.equal(detailSidebarWidth(900,'broken'),360);
 assert.equal(detailSidebarWidth(700,null),250);
});
