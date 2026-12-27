#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import {
  compareRuns,
  checkCheckpoints,
  filterThreats,
  dailyUtcInfo,
  exportComparisonCsv,
} from '../src/kit.mjs';

function parseArgs(argv) {
  const cmd = argv[0];
  const flags = {};
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) flags[key] = true;
      else { flags[key] = next; i++; }
    }
  }
  return { cmd, flags };
}

function usage() {
  console.log(`lastelevator-kit — Offline companion CLI for The Last Elevator (https://lastelevatorgame.org/)

Usage:
  lastelevator-kit compare --mode classic|daily|endless --a-saved 15 --a-time 2:31.400 --b-saved 14 --b-time 2:28.100 [--a-stops 32] [--b-stops 32] [--csv|--json]
  lastelevator-kit compare --stdin [--csv|--json]
  lastelevator-kit checkpoints --stop5 3 --stop14 7 --stop23 10 --stop32 14
  lastelevator-kit threats [--room office|ward|atrium] [--action close-on-reveal|close-after-plus-one] [--query text]
  lastelevator-kit daily
`);
}

try {
  const { cmd, flags } = parseArgs(process.argv.slice(2));
  if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
    usage();
    process.exit(0);
  }
  if (cmd === 'compare') {
    let report;
    if (flags.stdin) {
      const payload = JSON.parse(readFileSync(0, 'utf8'));
      report = compareRuns(payload.runA, payload.runB);
    } else {
      const mode = flags.mode;
      const runA = {
        label: flags['a-label'] || 'Run A',
        mode,
        saved: Number(flags['a-saved']),
        time: flags['a-time'],
        ...(flags['a-stops'] !== undefined ? { stops: Number(flags['a-stops']) } : {}),
        ...(flags['a-lobby'] !== undefined ? { reachedLobby: flags['a-lobby'] !== 'false' } : {}),
      };
      const runB = {
        label: flags['b-label'] || 'Run B',
        mode,
        saved: Number(flags['b-saved']),
        time: flags['b-time'],
        ...(flags['b-stops'] !== undefined ? { stops: Number(flags['b-stops']) } : {}),
        ...(flags['b-lobby'] !== undefined ? { reachedLobby: flags['b-lobby'] !== 'false' } : {}),
      };
      report = compareRuns(runA, runB);
    }
    if (flags.csv) process.stdout.write(exportComparisonCsv(report));
    else process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    process.exit(0);
  }
  if (cmd === 'checkpoints') {
    const res = checkCheckpoints({
      stop5: flags.stop5,
      stop14: flags.stop14,
      stop23: flags.stop23,
      stop32: flags.stop32,
    });
    process.stdout.write(JSON.stringify(res, null, 2) + '\n');
    process.exit(0);
  }
  if (cmd === 'threats') {
    const res = filterThreats({
      room: flags.room || 'all',
      action: flags.action || 'all',
      query: flags.query || '',
    });
    process.stdout.write(JSON.stringify(res, null, 2) + '\n');
    process.exit(0);
  }
  if (cmd === 'daily') {
    process.stdout.write(JSON.stringify(dailyUtcInfo(), null, 2) + '\n');
    process.exit(0);
  }
  throw new RangeError(`Unknown command "${cmd}".`);
} catch (err) {
  console.error('Error:', err.message);
  process.exit(2);
}
