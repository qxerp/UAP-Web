const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(
  path.join(__dirname, '../src/components/Mingo/modules/HelpBot/intent.js'),
  'utf8',
);
const modulePromise = import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('how-to questions stay in help intent', async () => {
  const { detectRavenIntent } = await modulePromise;
  assert.equal(detectRavenIntent('如何搭建应用'), 'help');
  assert.equal(detectRavenIntent('如何配置请假审批流'), 'help');
  assert.equal(detectRavenIntent('子表和关联记录的区别'), 'help');
});

test('application requests hand off to builder intent', async () => {
  const { detectRavenIntent } = await modulePromise;
  assert.equal(detectRavenIntent('搭建一个客户、商机和跟进任务管理应用'), 'build');
  assert.equal(detectRavenIntent('帮我做一个工单交期系统'), 'build');
  assert.equal(detectRavenIntent('搭建请假申请与审批'), 'build');
});

test('SSE and history unescape literal newline sequences', async () => {
  const { decodeHelpSSEData, unescapeHelpContent } = await modulePromise;
  assert.equal(decodeHelpSSEData(JSON.stringify('应用管理\n工作表')), '应用管理\n工作表');
  assert.equal(unescapeHelpContent('应用管理：创建。\\n\\n- 工作表'), '应用管理：创建。\n\n- 工作表');
});

test('natural creation requests enter building while negation and consultation remain help', async () => {
  const { detectRavenIntent } = await modulePromise;
  for (const text of ['创建一个客户关系系统', '我需要搭建一个客户关系系统', '为我创建一个设备管理应用', '请创建一个 CRM 系统', '我想建一个库存系统']) {
    assert.equal(detectRavenIntent(text), 'build', text);
  }
  for (const text of ['不要创建应用', '先别帮我搭建系统', '我不需要创建应用', '创建应用是什么意思', '可以介绍如何搭建客户管理应用吗', '取消创建应用']) {
    assert.equal(detectRavenIntent(text), 'help', text);
  }
});

test('resume and modify requests preserve an existing journey', async () => {
  const { detectRavenIntent } = await modulePromise;
  assert.equal(detectRavenIntent('继续上次的应用搭建'), 'resume');
  assert.equal(detectRavenIntent('恢复创建应用'), 'resume');
  assert.equal(detectRavenIntent('帮我修改应用方案'), 'modify');
  assert.equal(detectRavenIntent('如何修改应用方案'), 'help');
});

test('software development and conversational confirmation launch the builder with prior requirements', async () => {
 const {detectRavenIntent,buildRavenRequirement}=await modulePromise;
 const history=[{role:'user',content:'帮我开发一个敏捷开发软件，来管理项目'},{role:'assistant',content:'建议先做项目、迭代与任务管理'},{role:'user',content:'可以，就从核心部分开始'}];
 for(const text of ['帮我开发一个敏捷开发软件，来管理项目','可以了，搭建应用','开始搭建应用'])assert.equal(detectRavenIntent(text),'build',text);
 assert.equal(detectRavenIntent('继续',history),'build');
 assert.equal(detectRavenIntent('继续',[{role:'user',content:'如何配置权限'}]),'help');
 assert.equal(detectRavenIntent('不要创建应用',history),'help');
 const requirement=buildRavenRequirement('开始搭建应用',history);
 assert.match(requirement,/敏捷开发软件/);assert.match(requirement,/核心部分/);assert.match(requirement,/开始搭建应用/);
});


test('only current discussion attachments are forwarded and duplicate file IDs are collapsed', () => {
 const { collectRavenFiles } = require('./raven-builder-go/render-module.cjs').loadReactModule('src/components/Mingo/modules/HelpBot/intent.js');
 assert.deepEqual(collectRavenFiles([{role:'user',files:[{fileId:'previous-app'}]},{builderSessionId:'old'},{role:'user',files:[{fileId:'current',name:'需求.docx'}]}],[{fileId:'current',name:'需求.docx'}]),[{fileId:'current',name:'需求.docx',status:'uploaded'}]);
});

test('application package export requests use product help while building an export feature stays in the builder', async () => {
  const { detectAppExportHelp } = await modulePromise;
  for (const question of ['应用怎么导出', '请问应用在哪里导出', '怎么导出当前应用', '导出成 .sapk 文件', 'How do I export an application?']) {
    assert.equal(detectAppExportHelp(question), true, question);
  }
  for (const requirement of ['给应用增加导出按钮', '搭建一个支持导出应用配置的系统', '仅导出当前应用中的全部业务数据', '怎么导入 .sapk 文件', '只有管理员能导出']) {
    assert.equal(detectAppExportHelp(requirement), false, requirement);
  }
});

test('questions about current application features and incidental build wording stay in Q&A', async () => {
  const { detectRavenIntent } = await modulePromise;
  for (const question of [
    '如何设置应用权限', '创建自定义页面', '创建应用的自定义页面',
    '我想知道自定义页面的用途', '帮我看看应用有什么权限', '应用创建在哪里',
    '帮我做个对比', '今天有什么新消息？', '继续',
  ]) {
    assert.equal(detectRavenIntent(question), 'help', question);
  }
});
