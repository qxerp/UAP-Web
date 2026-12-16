import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const code = fs.readFileSync(new URL('../../src/components/newCustomFields/tools/pbcActionRunner.js', import.meta.url), 'utf8');
const { runPbcAction, getPbcActionState, subscribePbcActions, disposePbcActions, retryPbcActions } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

test('submission stays blocked until the latest response has finished applying', async () => {
 const owner = {}; const states = []; let old; let latest; let applied;
 const unsubscribe = subscribePbcActions(owner, state => states.push(state.pending));
 const first = runPbcAction(owner, 'field', 'old', () => new Promise(resolve => { old = resolve; }), () => assert.fail('stale apply'));
 const second = runPbcAction(owner, 'field', 'new', () => new Promise(resolve => { latest = resolve; }), () => new Promise(resolve => { applied = resolve; }));
 assert.equal(getPbcActionState(owner).pending, true);
 old(1); await first;
 assert.equal(getPbcActionState(owner).pending, true);
 latest(2); await new Promise(resolve => setImmediate(resolve));
 assert.equal(getPbcActionState(owner).pending, true);
 applied(); await second;
 assert.equal(getPbcActionState(owner).pending, false);
 assert.equal(states.at(-1), false); assert.ok(states.includes(true)); unsubscribe();
});
test('failure preserves existing values and explicit retry clears failure after applying', async () => {
 const owner = {}; let attempts = 0; let value = 'existing';
 await assert.rejects(runPbcAction(owner, 'field', 'input', async () => {
   if (++attempts === 1) throw new Error('OCR unavailable');
   return 'recognized';
 }, result => { value = result; }));
 assert.equal(value, 'existing');
 assert.deepEqual(getPbcActionState(owner), {pending: false, failed: true});
 await retryPbcActions(owner);
 assert.equal(value, 'recognized');
 assert.deepEqual(getPbcActionState(owner), {pending: false, failed: false});
});
test('unmount prevents late writeback and another form is not blocked', async () => {
 const owner = {}; let finish;
 const pending = runPbcAction(owner, 'field', 'input', () => new Promise(resolve => { finish = resolve; }), () => assert.fail('unmounted form changed'));
 assert.equal(getPbcActionState({}).pending, false);
 disposePbcActions(owner); finish(42); await pending;
 assert.equal(getPbcActionState(owner).pending, false);
});
test('PBC applies returned values once and suppresses recursive same input', async () => {
 const owner = () => {}; let calls = 0; const values = [];
 const request = async () => { calls++; return { total: 2 + 3 * 4 }; };
 const apply = result => { values.push(result.total); runPbcAction(owner, 'field', '2,3,4', request, apply); };
 await runPbcAction(owner, 'field', '2,3,4', request, apply);
 await runPbcAction(owner, 'field', '2,3,4', request, apply);
 assert.deepEqual(values, [14]); assert.equal(calls, 1);
});
test('PBC ignores old response when newer input finishes first', async () => {
 const owner = () => {}; let old; const values = [];
 const pending = runPbcAction(owner, 'field', 'old', () => new Promise(resolve => { old = resolve; }), value => values.push(value));
 await runPbcAction(owner, 'field', 'new', async () => 14, value => values.push(value));
 old(8); await pending; assert.deepEqual(values, [14]);
});
test('PBC failed requests preserve fields and can retry', async () => {
 const owner = () => {}; const values = [];
 await assert.rejects(runPbcAction(owner, 'field', 'x', async () => { throw new Error('failed'); }, value => values.push(value)));
 await runPbcAction(owner, 'field', 'x', async () => undefined, value => values.push(value));
 assert.deepEqual(values, []);
 await runPbcAction(owner, 'field', 'x', async () => ({ zero: 0, flag: false }), value => values.push(value));
 assert.deepEqual(values, [{ zero: 0, flag: false }]);
});
test('separate form callbacks do not share duplicate state', async () => {
 let calls = 0;
 for (const owner of [() => {}, () => {}]) await runPbcAction(owner, 'same', 'same', async () => ++calls, () => {});
 assert.equal(calls, 2);
});
