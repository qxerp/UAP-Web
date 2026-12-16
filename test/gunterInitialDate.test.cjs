const test = require('node:test');
const assert = require('node:assert/strict');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');

const { getGunterInitialDate } = loadReactModule('src/pages/worksheet/views/GunterView/initialDate.js');

test('opens on the first valid project schedule when the current timeline is empty', () => {
  const rows = [
    { startTime: '', endTime: '2024-03-31' },
    { startTime: '2024-03-07', endTime: '2024-07-01' },
    { startTime: '2024-03-05', endTime: '2024-12-31' },
    { startTime: '2026-12-31', endTime: '2026-01-01' },
  ];
  assert.equal(
    getGunterInitialDate(rows, [{ time: '2026-11-01' }, { time: '2026-11-30' }], 'day'),
    '2024-03-05',
  );
});

test('preserves the current period for overlapping schedules and incomplete dates', () => {
  const periods = [{ time: '2026-10-01' }, { time: '2026-11-01' }];
  assert.equal(
    getGunterInitialDate([{ startTime: '2026-11-20', endTime: '2026-11-25' }], periods, 'month'),
    undefined,
  );
  assert.equal(getGunterInitialDate([{ endTime: '2026-12-01' }], periods, 'month'), undefined);
});
