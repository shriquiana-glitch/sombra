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

### Controls and scores

- **R** retries one run. **Z** replaces the most recent shadow. **Shift+R** restarts the current stage. None of these extends the mission clock.
- **M** toggles procedural audio. Reduced motion preferences disable camera shake.
- **Space**, **Enter** or **Escape** skips a replay. Use **Replay** on the result screen to review the winning run again.
- The trophy lists five distinct best times. Ranking uses the six accepted runs in simulation ticks. Retries consume mission time without adding to the score. This branch keeps a separate local board so earlier scores remain intact.

### Local Duel

Open **Duel 1v1** from the menu for a pass-and-play match. The defender chooses one of the three numbered trap sites with `1`–`3` and confirms with `Enter`; the attacker moves with WASD or the arrow keys. The first movement starts a 10-second run clock. The runner automatically records at each permanent pad, and all traps placed so far stay active. Touching any trap ends that attack. After the first attack, pass the keyboard and confirm the role exchange. On the third run, hold `Space` continuously at SITE for two seconds to plant.

Each attack has three runs, each with its own 10-second limit. The score is the accumulated simulation time across all three runs; the faster successful plant wins, and two failed attacks draw. `R` retries the current player's attack while preserving the other player's result; `Shift+R` restarts the full duel. Setup, role exchange and retries do not advance the simulation clock. Duel results are not written to the campaign leaderboard.

Reference solution used by `tests/duel.test.ts`: choose the upper marker (`1`) in each run, take the lower lane around it, then steer to the next pad. The deterministic movement inputs are `S` 20 ticks, `D` 60, `W` 38 for pad 1; `S` 20, `D` 60, `W` 20, `D` 40, `S` 20, `D` 64, `W` 20, `S` 18 for pad 2; then `S` 20, `D` 60, `W` 20, `D` 40, `S` 20, `D` 64, `W` 20, `D` 40, `S` 20, `D` 80, `W` 20 to SITE, followed by a 120-tick Space hold. The simulation saves as soon as a pad is reached, so stop the current input when the placement prompt returns. The test measures this reference attack at 847 ticks (14.12 seconds). It also exercises all 27 trap combinations for both attackers.

Fewer than three runs cannot plant: the first two runs must record the two distinct permanent pads, and the second gate cannot open until its pad recording replays; the runner only enters the site-planting state on run three. This is enforced by the round and gate state and covered by the Duel tests.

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
- Dusk Relay requires distinct shadows on A and B. Site Take requires a successful diversion, a second recording to power the doors, and a third live runner to plant. The final replay reads the recorded defender, gates, runners and plant progress.
- The former Chain Reaction level remains a test fixture. Its timed switch mechanic now participates in the mission. There is no level selector.
- Vitest covers both campaign levels, deterministic pursuit, expired gates, interrupted planting, scoring, replay, idle reset, and the full session with a simulated clock and interface. Duel tests cover both turn orders, retry/restart behavior, the reference route, the fewer-than-three-runs barrier and all 27 trap combinations.
- See [AI_SHOWCASE.md](AI_SHOWCASE.md) for test notes and performance measurements. Licensed under [MIT](LICENSE).
