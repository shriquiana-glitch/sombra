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

Click **Start mission** or press Enter. Use WASD or the arrow keys. Your first movement starts a 115-second mission clock, including planning, retries and the automatic replay. The clock pauses during Coach Review and its replay; retries do not renew it. Every run has a separate ten-second clock. The game returns to the title after 45 seconds without input.

### 01 · Dusk Relay

Touch the cyan circle, then the pink square on the next run. The game saves each route automatically. Follow your two shadows through the gates to the gold beacon. Site Take starts immediately with a fresh team.

### 02 · Site Take

Watch the three-second bait demo or move to skip it. It uses a separate simulation and leaves all ten seconds on the first run's clock.

1. Enter the cone, then escape to BAIT in the upper left. Your first recording saves when the patrol follows you far enough.
2. Take the lower route. Once the decoy has diverted the patrol, stand on green P for one second. Wait for the ring to fill and go right to the pink KEY. This records your second shadow.
3. Go below the chase and turn toward the green gate. It stays powered while your shadow holds P and for 1.3 seconds afterward. Enter before the ring runs out. Your crossing latches the gate and KEY unlocks the second gate. Hold Space on SITE for two continuous seconds. Leaving or releasing cancels progress. Starting the plant summons a second guard: heed the warning and finish before it reaches you.

The guard follows its visible target. When it loses sight or recovers from a tag, it can switch to the nearest visible runner. Ties favor earlier recordings. Planting attracts an unoccupied guard. Watch the colored line, target flash and exclamation mark. Each runner has a distinct pursuit sound. Contact is dangerous outside the recovery window.

After every Site Take result—plant, capture, run timeout or mission deadline—**Coach Review** shows three runner traces and, where supported by saved frames, one observation and a mistake marker. **Watch mistake** replays saved world frames; skip the replay to return. **Close** or Escape dismisses the review. **Retry** starts Site Take again without renewing the deadline and compares progress with the previous attempt; after the deadline it starts a new mission. Dusk Relay training is unchanged.

Site Take medals use accepted Site Take run time: gold at 15 seconds or less, silver at 17 seconds or less, bronze at 20 seconds or less. The interface shows the next target. These thresholds do not include the tutorial; the local leaderboard combines both levels.

### Controls and scores

- **R** retries one run. **Z** replaces the most recent shadow. **Shift+R** restarts the current stage. None of these extends the mission clock.
- **M** toggles procedural audio; **F** toggles fullscreen where supported. Reduced motion preferences disable camera shake.
- **Space**, **Enter** or **Escape** skips a replay. Use **Replay** on the result screen to review the winning run again.
- The trophy lists five distinct best times. Ranking uses the six accepted runs in simulation ticks. Retries consume mission time without adding to the score. This mission keeps a separate local board so earlier scores remain intact.

## Booth setup

Install dependencies once, then build and run on the booth computer.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the preview](http://127.0.0.1:4173/) and keep the local server running. Once installed and built, the local server and game have no external network dependency; a fresh installation needs the npm registry. The hosted page does not install an offline cache. Use the same browser profile and origin for persistent local scores. The booth operator can clear this mission's leaderboard with **Ctrl+Shift+Backspace**; earlier campaign boards are separate.

## Deploy with GitHub Pages

The workflow builds and deploys `main` with relative asset paths. In the repository's **Settings → Pages**, choose **GitHub Actions** as the source, then check **Actions → Deploy to GitHub Pages**. For this repository, the expected URL is <https://shriquiana-glitch.github.io/sombra/> once deployment succeeds. GitHub Pages availability for private repositories depends on the account plan; see the repository's Pages settings. Deployment and the live URL have not yet been verified.

## Reference solutions and minimum runners

The following are simulation inputs at 60 ticks per second, not a human playtest. Each run starts at spawn. Stop entering the sequence when the game automatically accepts the recording. The exact tests are in `tests/game.test.ts` and `tests/site.test.ts`.

| Level | Run | Input directions and ticks |
|---|---:|---|
| Dusk Relay | 1 | Up 30, right 41 |
| Dusk Relay | 2 | Down 14, right 152, down 16 |
| Dusk Relay | 3 | Down 14, right 130, up 28, right 133, down 14 |
| Site Take | 1 | Right 46, up 42, left 46, wait up to 20 |
| Site Take | 2 | Down 34, right 104, wait 60 on P, right 47 |
| Site Take | 3 | Down 24, right 158, up 24, right 116, hold Space 120 |

Dusk Relay requires two different recorded shadows on the disjoint A and B pads while a live runner reaches the beacon; one shadow cannot occupy both pads, so fewer than three runners cannot win. In Site Take, saving the first track requires the diversion, saving the second requires the charged entry and key, and planting is enabled only on the third live run. Neither a forecast nor a temporary switch substitutes for the two permanent Dusk Relay pads.

## Implementation and verification

- The game runs at 60 deterministic simulation ticks per second. Each track includes the spawn and up to 600 positions. Replays read samples directly and clamp to the endpoint.
- Dusk Relay requires distinct shadows on A and B. Site Take requires a successful diversion, a second recording to power the doors, and a third live runner to plant. Final and Coach replays read complete saved world frames; Coach timelines separate each run and never extrapolate missing runners.
- The former Chain Reaction level remains a test fixture; it is not a selectable mission level.
- Vitest covers both levels, deterministic pursuit, expired gates, interrupted planting, scoring, replay, idle reset and the full session with a simulated clock and interface. Coach Review tests verify diagnosis ticks against real simulation frames, required waits, saved snapshots, retry synchronization and improvement comparison.
- Final-build Chrome checks for keyboard focus, resize, tab switching, offline use, empty or blocked storage and console errors are **pending**. Human playtesting and target-PC performance checks are also pending.
- See [METHODOLOGY](docs/METHODOLOGY.md), [AI_SHOWCASE.md](AI_SHOWCASE.md) and the [draft Devpost description](docs/DEVPOST_DRAFT.md). Licensed under [MIT](LICENSE).

## JetBrains tools

The work was done in a WebStorm workspace with JetBrains' AI assistant Junie. The IDE Browser was used for earlier exploratory checks, but timed out during final QA; its partial observations are not a substitute for the pending Chrome checks. Terminal commands ran Vitest, TypeScript, Vite and Git.
