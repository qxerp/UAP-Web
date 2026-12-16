const test = require('node:test');
const assert = require('node:assert/strict');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs', targets: { node: 'current' } }]],
});

const { buildAsyncRowPatch } = require('./asyncRowPatch');

test('async derived-field updates do not overwrite a newer relation selection', () => {
  const staleCalculatedRow = {
    batch: '[]',
    productionDate: '2025-08-20 00:00:00',
    expiryDate: '',
  };
  const currentRow = {
    batch: '[{"sid":"batch-row","name":"23560"}]',
    productionDate: '',
    expiryDate: '',
  };

  const patch = buildAsyncRowPatch(staleCalculatedRow, 'productionDate', []);
  const merged = { ...currentRow, ...patch };

  assert.equal(merged.batch, currentRow.batch);
  assert.equal(merged.productionDate, '2025-08-20 00:00:00');
});

test('async patches exclude controls merely marked updated when their stale value did not change', () => {
  const baselineRow = {
    batch: '[]',
    productionDate: '',
  };
  const staleCalculatedRow = {
    batch: '[]',
    productionDate: '2025-08-20 00:00:00',
  };
  const currentRow = {
    batch: '[{"sid":"batch-row","name":"23560"}]',
    productionDate: '',
  };

  const patch = buildAsyncRowPatch(staleCalculatedRow, 'productionDate', ['batch'], baselineRow);
  const merged = { ...currentRow, ...patch };

  assert.deepEqual(patch, { productionDate: '2025-08-20 00:00:00' });
  assert.equal(merged.batch, currentRow.batch);
});

test('stale async callbacks do not reapply an unchanged empty target over a newer selection', () => {
  const baselineRow = {
    batch: '[]',
  };
  const staleCalculatedRow = {
    batch: '[]',
  };
  const currentRow = {
    batch: '[{"sid":"batch-row","name":"23560"}]',
  };

  const patch = buildAsyncRowPatch(staleCalculatedRow, 'batch', [], baselineRow);
  const merged = { ...currentRow, ...patch };

  assert.deepEqual(patch, {});
  assert.equal(merged.batch, currentRow.batch);
});

test('async updates include synchronous downstream fields from the same calculation', () => {
  const calculatedRow = {
    source: 'new',
    formula: '42',
    unrelated: 'stale',
  };

  assert.deepEqual(buildAsyncRowPatch(calculatedRow, 'source', ['formula'], { source: 'old', formula: '' }), {
    source: 'new',
    formula: '42',
  });
});
