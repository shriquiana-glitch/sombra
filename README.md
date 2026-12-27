# Sombra · Site Take

One keyboard mission. Turn past runs into teammates, distract a patrol and plant a beacon. All game assets, audio and scores stay local.

## Run locally

Use Node.js 24 and npm. Open a terminal in the project directory. The first command needs access to the npm registry on a fresh machine.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [the game](http://127.0.0.1:5173/) in a desktop browser. Click **Start mission** or press **Enter**. Use Ctrl+C in the terminal to stop the server.

## Play

Click **Start mission** or press Enter. Use WASD or the arrow keys. Your first movement starts a 115-second mission clock, including planning, retries and the automatic replay. Every run has a separate ten-second clock. The game returns to the title after 45 seconds without input.

### 01 · Dusk Relay

Touch the cyan circle, then the pink square on the next run. The game saves each route automatically. Follow your two shadows through the gates to the gold beacon. Site Take starts immediately with a fresh team.

### 02 · Site Take

Watch the three-second bait demo or move to skip it. It uses a separate simulation and leaves all ten seconds on the first run's clock.

1. Enter the cone, then escape to BAIT in the upper left. Your first recording saves when the patrol follows you far enough.
2. Take the lower route. Once the decoy has diverted the patrol, stand on green P for one second. Wait for the ring to fill and go right to the pink KEY. This records your second shadow.
3. Go below the chase and turn toward the green gate. It stays powered while your shadow holds P and for 1.4 seconds afterward. Enter before the ring runs out. Your crossing latches the gate and KEY unlocks the second gate. Hold Space on SITE for two continuous seconds to fill the ring. Leaving or releasing cancels progress.

The guard follows its visible target. When it loses sight or recovers from a tag, it can switch to the nearest visible runner. Ties favor earlier recordings. Planting attracts an unoccupied guard. Watch the colored line, target flash and exclamation mark. Each runner has a distinct pursuit sound. Contact is dangerous outside the recovery window.

After every Site Take result—plant, capture, run timeout or mission deadline—**Coach Review** shows a tick-based timeline of all three runners' X/Y positions. It names one confirmed event (guard sight, a late arrival at the closed green door, or a sustained pause away from objectives), or says when the saved frames confirm no clear mistake. **Jump to moment** replays those saved world frames. **Retry Site Take** keeps the original 115-second deadline and compares completed stages with the previous attempt; after the deadline, start a new mission instead. Dusk Relay training is unchanged.

### Controls and scores

- **R** retries one run. **Z** replaces the most recent shadow. **Shift+R** restarts the current stage. None of these extends the mission clock.
- **M** toggles procedural audio. Reduced motion preferences disable camera shake.
- **Space**, **Enter** or **Escape** skips a replay. Use **Replay** on the result screen to review the winning run again.
- The trophy lists five distinct best times. Ranking uses the six accepted runs in simulation ticks. Retries consume mission time without adding to the score. This branch keeps a separate local board so earlier scores remain intact.

## Booth setup

Install dependencies once, then build and run on the booth computer.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the preview](http://127.0.0.1:4173/) and keep the local server running. Play needs no external network. Use the same browser profile and port for persistent local scores.

## Implementation and verification

- The game runs at 60 deterministic simulation ticks per second. Each track includes the spawn and up to 600 positions. Replays read samples directly and clamp to the endpoint.
- Dusk Relay requires distinct shadows on A and B. Site Take requires a successful diversion, a second recording to power the doors, and a third live runner to plant. Final and Coach replays read complete saved world frames; Coach timelines separate each run and never extrapolate missing runners.
- The former Chain Reaction level remains a test fixture. Its timed switch mechanic now participates in the mission. There is no level selector.
- Vitest covers both levels, deterministic pursuit, expired gates, interrupted planting, scoring, replay, idle reset and the full session with a simulated clock and interface. Coach Review tests verify diagnosis ticks against real simulation frames, required waits, saved snapshots, retry synchronization and improvement comparison.
- See [AI_SHOWCASE.md](AI_SHOWCASE.md) for test notes and performance measurements. Licensed under [MIT](LICENSE).
