const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./load-module.cjs');
const scope = loadModule('src/components/Mingo/modules/RavenBuilderGo/organizationScope.js');
test('dashboard and organization switches discard stale worksheet application context', () => {
 const base={appId:'old',projectId:'1',worksheetInfo:{projectId:'1'}};
 assert.equal(scope.selectedBuilderContext(base,'2','/dashboard').appId,'');
 assert.equal(scope.selectedBuilderContext(base,'2','/app/old/section/sheet').appId,'');
 assert.equal(scope.selectedBuilderContext(base,'1','/app/old/section/sheet').appId,'old');
 assert.equal(scope.selectedBuilderContext(base,'1','/app/other/section/sheet').appId,'');
 assert.equal(base.appId,'old');
});
test('automatic restore replaces only empty idle sessions bound to a different app',()=>{
 assert.equal(scope.isStaleIdleBinding({state:'IDLE',appId:'old'},''),true);
 assert.equal(scope.isStaleIdleBinding({state:'CLARIFYING',appId:'old'},''),false);
 assert.equal(scope.isStaleIdleBinding({state:'SUCCEEDED',appId:'built'},''),false);
});
