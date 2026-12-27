# The Last Elevator — Offline Shift Kit & Player Guides

An independent, MIT-licensed offline companion toolkit and field reference for **[The Last Elevator](https://lastelevatorgame.org/)** — a free single-player browser observation horror game (inspired by Hirako; this companion repository is independent and does not contain the game's source code or backend).

- **Play the game free online**: [https://lastelevatorgame.org/](https://lastelevatorgame.org/)
- **Interactive companion tool (GitHub Pages)**: [https://cydiz.github.io/lastelevator-shift-kit/](https://cydiz.github.io/lastelevator-shift-kit/)
- **Official guides**: [How to Play](https://lastelevatorgame.org/how-to-play/) · [Classic Walkthrough](https://lastelevatorgame.org/walkthrough/) · [All 12 Monsters](https://lastelevatorgame.org/monsters/) · [All 3 Endings](https://lastelevatorgame.org/endings/) · [Save All 15](https://lastelevatorgame.org/save-all-15/) · [6 Games Like The Last Elevator](https://lastelevatorgame.org/games-like-the-last-elevator/)

## What This Offline Toolkit Does
1. **Run Score Comparator**: Compares two Classic, Daily Shift, or Endless runs using the exact official tie-breaking order (`saved -> time` or `stops -> saved -> time`), outputs signed `A - B` deltas, and exports JSON/CSV.
2. **32-Stop Checkpoint Diagnostics**: Checks your survivor totals at stops 5, 14, 23, and 32 (`3 / 7 / 11 / 15`) to pinpoint where a 14/15 run lost a survivor.
3. **All 12 Monsters Location Filter**: Offline quick-filter across Office, Hospital ward, and Greenhouse (`close-on-reveal` vs `close-after-plus-one`).
4. **Daily Shift UTC Reset Helper**: Computes the active UTC shift date and time remaining until the midnight UTC reset.

> **Scope & Limitations**: This is a pure offline companion helper and documentation kit. It does not call game APIs, submit leaderboard scores, or include proprietary game assets or server code.

## Start With the Guides
1. [Getting Started, Controls & Scan Rules](./guides/getting-started-controls.md)
2. [All 12 Monsters by Location](./guides/all-12-monsters-by-location.md)
3. [How to Save All 15 Survivors (Checkpoints)](./guides/save-all-15-checkpoint-routine.md)
4. [All 3 Endings & Leaderboard Rules](./guides/comparing-runs-and-endings.md)

## Usage (Node.js 18+)
Clone this repository or install the release tarball (npm registry publish pending):

```bash
git clone https://github.com/cydiz/lastelevator-shift-kit.git
cd lastelevator-shift-kit
npm test

# Compare two Classic runs and export CSV
node bin/cli.mjs compare --mode classic --a-saved 15 --a-time 2:34.120 --b-saved 14 --b-time 2:28.500 --csv

# Check 32-stop rescue milestones
node bin/cli.mjs checkpoints --stop5 3 --stop14 7 --stop23 10 --stop32 14

# Filter all 3 chase pursuers across locations
node bin/cli.mjs threats --action close-after-plus-one
```

## License
MIT License — covers only the original offline companion scripts, browser tool, and documentation in this repository.
