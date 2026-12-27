export const SITE_URL = 'https://lastelevatorgame.org/';

export const MODES = Object.freeze(['classic', 'daily', 'endless']);

export const ROOMS = Object.freeze({
  office: { id: 'office', label: 'Office' },
  ward: { id: 'ward', label: 'Hospital ward' },
  atrium: { id: 'atrium', label: 'Greenhouse' },
});

export const THREATS = Object.freeze([
  { id: 'tilt', name: 'The Tilt', room: 'office', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'The head snaps sideways while the shoulders stay level.' },
  { id: 'reach', name: 'Longarms', room: 'office', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'The claws grow past the knees.' },
  { id: 'copy', name: 'The Copy', room: 'office', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'One office worker splits into identical figures moving in sync.' },
  { id: 'pursuer', name: 'The Pursuer', room: 'office', action: 'close-after-plus-one', scan: 'Pursuit. Close after +1.', cue: 'A dark-masked, long-armed shadow runs behind a sprinting survivor.' },
  { id: 'hollow', name: 'Hollow', room: 'ward', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'Two bright white eyes shine through a blank black face.' },
  { id: 'orderly', name: 'The Orderly', room: 'ward', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'A second pair of arms reaches out from the medical scrubs.' },
  { id: 'sleeper', name: 'The Sleeper', room: 'ward', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'Both feet lift clear of the floor while gliding forward.' },
  { id: 'warden', name: 'The Warden', room: 'ward', action: 'close-after-plus-one', scan: 'Pursuit. Close after +1.', cue: 'A bandaged figure in a straitjacket charges behind the runner.' },
  { id: 'bloom', name: 'The Bloom', room: 'atrium', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'Giant red petals open where the face should be.' },
  { id: 'roots', name: 'Rootbound', room: 'atrium', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'Thick twisting roots trail from both arms along the floor.' },
  { id: 'moth', name: 'The Moth', room: 'atrium', action: 'close-on-reveal', scan: 'Threat! Close now.', cue: 'Pale wings marked with eyespots spread behind the shoulders.' },
  { id: 'stag', name: 'The Stag', room: 'atrium', action: 'close-after-plus-one', scan: 'Pursuit. Close after +1.', cue: 'An antlered pale skull charges behind the runner.' },
]);

export const CHECKPOINTS = Object.freeze([
  { stop: 5, expectedSaved: 3, label: 'Opening 5 stops (50F human, 49F Hollow, 48F late, Tilt, Stag chase)' },
  { stop: 14, expectedSaved: 7, label: 'Sector 1 complete (stops 6–14: +2 regular, +1 late, +1 chase)' },
  { stop: 23, expectedSaved: 11, label: 'Sector 2 complete (stops 15–23: +2 regular, +1 late, +1 chase)' },
  { stop: 32, expectedSaved: 15, label: 'Sector 3 / Floor 2 complete (stops 24–32: +2 regular, +1 late, +1 chase)' },
]);

export function parseDurationMs(value) {
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError('Duration in ms must be a non-negative safe integer.');
    }
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed);
      if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Invalid ms integer.');
      return n;
    }
    const m = /^(\d{1,3}):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(trimmed);
    if (!m) throw new RangeError(`Invalid time format "${value}". Use mm:ss.mmm or integer ms.`);
    const mins = Number(m[1]);
    const secs = Number(m[2]);
    const ms = m[3] ? Number(m[3].padEnd(3, '0')) : 0;
    return mins * 60000 + secs * 1000 + ms;
  }
  throw new TypeError('Duration must be a non-negative integer (ms) or mm:ss.mmm string.');
}

export function formatDurationMs(ms) {
  const safe = parseDurationMs(ms);
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const rem = safe % 1000;
  return `${mins}:${String(secs).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
}

export function normalizeRun(input, defaultLabel = 'Run') {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Run input must be an object.');
  }
  const mode = String(input.mode || '').toLowerCase();
  if (!MODES.includes(mode)) {
    throw new RangeError(`Invalid mode "${input.mode}". Expected one of: ${MODES.join(', ')}.`);
  }
  const label = String(input.label ?? defaultLabel).trim() || defaultLabel;
  const saved = Number(input.saved);
  const stops = input.stops === undefined ? (mode === 'endless' ? NaN : 32) : Number(input.stops);
  const reachedLobby = input.reachedLobby === undefined ? mode !== 'endless' : Boolean(input.reachedLobby);

  if (!Number.isSafeInteger(saved) || saved < 0) {
    throw new RangeError('saved must be a non-negative integer.');
  }
  if (!Number.isSafeInteger(stops) || stops < 0 || stops > 2048) {
    throw new RangeError('stops must be an integer between 0 and 2048.');
  }
  if (mode !== 'endless') {
    if (saved > 15) throw new RangeError('Classic and Daily Shift saved count cannot exceed 15.');
    if (stops > 32) throw new RangeError('Classic and Daily Shift stops cannot exceed 32.');
    if (reachedLobby && stops !== 32) {
      throw new RangeError('A lobby finish in Classic or Daily Shift always completes 32 stops.');
    }
  }
  const ms = parseDurationMs(input.time ?? input.ms);
  const rankEligible = mode === 'endless' ? stops >= 1 : reachedLobby;
  const outcome = mode === 'endless'
    ? (input.outcome || (stops === 0 ? 'early-defeat' : 'endless-run'))
    : (!reachedLobby ? 'loss' : saved === 15 ? 'perfect' : 'escape');

  return {
    label,
    mode,
    stops,
    saved,
    ms,
    time: formatDurationMs(ms),
    reachedLobby: mode === 'endless' ? false : reachedLobby,
    rankEligible,
    outcome,
  };
}

/**
 * Compares Run A against Run B using the official ranking order of lastelevatorgame.org.
 * Signed deltas are strictly A minus B (delta = A - B):
 *   - savedDelta > 0 means A saved more survivors than B.
 *   - stopsDelta > 0 means A cleared more stops than B.
 *   - msDelta < 0 means A was faster than B.
 */
export function compareRuns(rawA, rawB) {
  const a = normalizeRun(rawA, 'Run A');
  const b = normalizeRun(rawB, 'Run B');
  if (a.mode !== b.mode) {
    throw new RangeError(`Cannot compare different modes (${a.mode} vs ${b.mode}).`);
  }

  let winner = 'tie';
  let decidedBy = 'exact-tie';

  if (a.mode === 'endless') {
    if (a.stops !== b.stops) {
      winner = a.stops > b.stops ? 'A' : 'B';
      decidedBy = 'stops';
    } else if (a.saved !== b.saved) {
      winner = a.saved > b.saved ? 'A' : 'B';
      decidedBy = 'saved';
    } else if (a.ms !== b.ms) {
      winner = a.ms < b.ms ? 'A' : 'B';
      decidedBy = 'time';
    }
  } else {
    if (a.reachedLobby !== b.reachedLobby) {
      winner = a.reachedLobby ? 'A' : 'B';
      decidedBy = 'lobby';
    } else if (!a.reachedLobby && a.stops !== b.stops) {
      winner = a.stops > b.stops ? 'A' : 'B';
      decidedBy = 'stops';
    } else if (a.saved !== b.saved) {
      winner = a.saved > b.saved ? 'A' : 'B';
      decidedBy = 'saved';
    } else if (a.ms !== b.ms) {
      winner = a.ms < b.ms ? 'A' : 'B';
      decidedBy = 'time';
    }
  }

  return {
    mode: a.mode,
    orderNote: 'Signed deltas are A minus B (A - B). Negative msDelta means Run A is faster.',
    winner,
    decidedBy,
    runA: a,
    runB: b,
    deltas: {
      stopsDelta: a.stops - b.stops,
      savedDelta: a.saved - b.saved,
      msDelta: a.ms - b.ms,
    },
  };
}

export function checkCheckpoints(counts) {
  if (!counts || typeof counts !== 'object' || Array.isArray(counts)) {
    throw new TypeError('Checkpoints input must be an object with keys stop5, stop14, stop23, stop32.');
  }
  const keys = ['stop5', 'stop14', 'stop23', 'stop32'];
  let prev = 0;
  const sectors = [];
  for (let i = 0; i < CHECKPOINTS.length; i++) {
    const cp = CHECKPOINTS[i];
    const raw = counts[keys[i]];
    if (raw === undefined || raw === null || raw === '') continue;
    const val = Number(raw);
    if (!Number.isSafeInteger(val) || val < 0 || val > 15) {
      throw new RangeError(`${keys[i]} must be an integer between 0 and 15.`);
    }
    if (val < prev) {
      throw new RangeError(`${keys[i]} (${val}) cannot be lower than previous checkpoint (${prev}).`);
    }
    const deficit = cp.expectedSaved - val;
    const sectorExpected = i === 0 ? 3 : 4;
    const sectorGained = val - prev;
    const sectorMissed = Math.max(0, sectorExpected - sectorGained);
    sectors.push({
      stop: cp.stop,
      label: cp.label,
      actualSaved: val,
      expectedSaved: cp.expectedSaved,
      cumulativeDeficit: deficit,
      sectorGained,
      sectorMissed,
      onTrackForPerfect: deficit === 0,
    });
    prev = val;
  }
  if (!sectors.length) {
    throw new RangeError('Provide at least one checkpoint value (stop5, stop14, stop23, or stop32).');
  }
  return {
    perfectPossible: sectors.every(s => s.onTrackForPerfect),
    totalMissedSoFar: sectors[sectors.length - 1].cumulativeDeficit,
    sectors,
  };
}

export function filterThreats({ room = 'all', action = 'all', query = '' } = {}) {
  const r = String(room).toLowerCase();
  const a = String(action).toLowerCase();
  const q = String(query).trim().toLowerCase();
  if (r !== 'all' && !Object.hasOwn(ROOMS, r)) {
    throw new RangeError(`Invalid room "${room}". Expected all, office, ward, or atrium.`);
  }
  if (!['all', 'close-on-reveal', 'close-after-plus-one'].includes(a)) {
    throw new RangeError(`Invalid action "${action}". Expected all, close-on-reveal, or close-after-plus-one.`);
  }
  return THREATS.filter(t => {
    if (r !== 'all' && t.room !== r) return false;
    if (a !== 'all' && t.action !== a) return false;
    if (q && !`${t.name} ${t.cue} ${ROOMS[t.room].label}`.toLowerCase().includes(q)) return false;
    return true;
  }).map(t => ({ ...t, roomLabel: ROOMS[t.room].label }));
}

export function dailyUtcInfo(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) throw new RangeError('Invalid date input.');
  const utcDate = d.toISOString().slice(0, 10);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0);
  const remainingMs = nextMidnight - d.getTime();
  const hours = Math.floor(remainingMs / 3600000);
  const mins = Math.floor((remainingMs % 3600000) / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);
  return {
    utcDate,
    nextResetIso: new Date(nextMidnight).toISOString(),
    remainingMs,
    countdown: `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`,
  };
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function exportComparisonCsv(report) {
  const header = ['metric', 'run_a', 'run_b', 'delta_a_minus_b'];
  const rows = [
    ['label', report.runA.label, report.runB.label, ''],
    ['mode', report.mode, report.mode, ''],
    ['outcome', report.runA.outcome, report.runB.outcome, `winner:${report.winner} (${report.decidedBy})`],
    ['stops', report.runA.stops, report.runB.stops, report.deltas.stopsDelta],
    ['saved', report.runA.saved, report.runB.saved, report.deltas.savedDelta],
    ['time_formatted', report.runA.time, report.runB.time, ''],
    ['time_ms', report.runA.ms, report.runB.ms, report.deltas.msDelta],
    ['rank_eligible', report.runA.rankEligible, report.runB.rankEligible, ''],
  ];
  return [header, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}
