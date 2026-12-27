import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  compareRuns,
  checkCheckpoints,
  filterThreats,
  dailyUtcInfo,
  exportComparisonCsv,
  THREATS,
} from '../src/kit.mjs';

test('Classic/Daily ranking prioritizes saved count, then fastest time, with A-B deltas', () => {
  const r = compareRuns(
    { label: 'Mine', mode: 'classic', saved: 14, time: '2:10.500' },
    { label: 'Best', mode: 'classic', saved: 15, time: '2:35.000' }
  );
  assert.equal(r.winner, 'B');
  assert.equal(r.decidedBy, 'saved');
  assert.equal(r.deltas.savedDelta, -1);
  assert.equal(r.deltas.msDelta, -24500);
});

test('Classic tie on saved count breaks on faster active time', () => {
  const r = compareRuns(
    { mode: 'daily', saved: 15, time: '2:20.000' },
    { mode: 'daily', saved: 15, time: '2:21.250' }
  );
  assert.equal(r.winner, 'A');
  assert.equal(r.decidedBy, 'time');
  assert.equal(r.deltas.msDelta, -1250);
});

test('Exact tie and all-zero / perfect 15/15 boundary cases', () => {
  const tie = compareRuns(
    { mode: 'classic', saved: 0, time: '1:30.000' },
    { mode: 'classic', saved: 0, time: '1:30.000' }
  );
  assert.equal(tie.winner, 'tie');
  assert.equal(tie.runA.outcome, 'escape');
  assert.equal(tie.runA.rankEligible, true);

  const zeroEndless = compareRuns(
    { mode: 'endless', stops: 0, saved: 0, time: '0:04.200' },
    { mode: 'endless', stops: 1, saved: 0, time: '0:09.100' }
  );
  assert.equal(zeroEndless.winner, 'B');
  assert.equal(zeroEndless.decidedBy, 'stops');
  assert.equal(zeroEndless.runA.rankEligible, false);
  assert.equal(zeroEndless.runB.rankEligible, true);
});

test('Endless tie-breaking order: stops > saved > time', () => {
  const r = compareRuns(
    { mode: 'endless', stops: 18, saved: 9, time: '1:40.000' },
    { mode: 'endless', stops: 18, saved: 8, time: '1:20.000' }
  );
  assert.equal(r.winner, 'A');
  assert.equal(r.decidedBy, 'saved');
  assert.equal(r.deltas.stopsDelta, 0);
  assert.equal(r.deltas.savedDelta, 1);
  assert.equal(r.deltas.msDelta, 20000);
});

test('Invalid inputs reject cleanly', () => {
  assert.throws(() => compareRuns({ mode: 'speedrun', saved: 15, time: '2:00.000' }, { mode: 'speedrun', saved: 15, time: '2:00.000' }));
  assert.throws(() => compareRuns({ mode: 'classic', saved: 16, time: '2:00.000' }, { mode: 'classic', saved: 15, time: '2:00.000' }));
  assert.throws(() => compareRuns({ mode: 'classic', saved: 15, time: '2:99.000' }, { mode: 'classic', saved: 15, time: '2:00.000' }));
  assert.throws(() => compareRuns({ mode: 'classic', saved: 15, time: '2:00.000' }, { mode: 'daily', saved: 15, time: '2:00.000' }));
});

test('Checkpoints detect missed sector and reject decreasing totals', () => {
  const res = checkCheckpoints({ stop5: 3, stop14: 6, stop23: 10, stop32: 14 });
  assert.equal(res.perfectPossible, false);
  assert.equal(res.totalMissedSoFar, 1);
  assert.equal(res.sectors[1].sectorMissed, 1);
  assert.throws(() => checkCheckpoints({ stop5: 3, stop14: 2 }));
});

test('All 12 threats filter accurately across 3 locations and 2 actions', () => {
  assert.equal(THREATS.length, 12);
  assert.equal(filterThreats({ room: 'office' }).length, 4);
  assert.equal(filterThreats({ room: 'ward' }).length, 4);
  assert.equal(filterThreats({ room: 'atrium' }).length, 4);
  assert.equal(filterThreats({ action: 'close-after-plus-one' }).length, 3);
  assert.equal(filterThreats({ action: 'close-on-reveal' }).length, 9);
  assert.equal(filterThreats({ query: 'antler' })[0].id, 'stag');
});

test('CSV export and CLI exit codes (0 valid, 2 invalid)', () => {
  const report = compareRuns(
    { label: 'Run A', mode: 'classic', saved: 15, time: '2:30.100' },
    { label: 'Run B', mode: 'classic', saved: 14, time: '2:25.000' }
  );
  const csv = exportComparisonCsv(report);
  assert.ok(csv.includes('saved,15,14,1'));
  assert.ok(csv.includes('time_ms,150100,145000,5100'));

  const ok = spawnSync(process.execPath, ['bin/cli.mjs', 'compare', '--stdin', '--csv'], {
    input: JSON.stringify({
      runA: { mode: 'classic', saved: 15, time: '2:30.100' },
      runB: { mode: 'classic', saved: 14, time: '2:25.000' },
    }),
    encoding: 'utf8',
  });
  assert.equal(ok.status, 0);
  assert.ok(ok.stdout.includes('winner:A (saved)'));

  const bad = spawnSync(process.execPath, ['bin/cli.mjs', 'compare', '--mode', 'classic', '--a-saved', '99', '--a-time', '2:00.000', '--b-saved', '10', '--b-time', '2:00.000'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);

  const utc = dailyUtcInfo(new Date('2026-12-27T12:00:00.000Z'));
  assert.equal(utc.utcDate, '2026-12-27');
  assert.equal(utc.countdown, '12h 00m 00s');
});
