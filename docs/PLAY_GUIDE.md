# Play guide

Click **Start mission** or press Enter. Your first movement starts a 115-second mission clock, including planning, retries and the automatic replay. The clock pauses during Coach Review and its replay; retries do not renew it. Each run has a separate ten-second clock. The title returns after 45 seconds without input.

## Dusk Relay

Touch the cyan circle, then the pink square on the next run. Each route saves automatically. Follow your two shadows through the gates to the gold beacon. Site Take starts immediately with a fresh team.

## Site Take

Watch the three-second bait demo or move to skip it. The demo uses a separate simulation and leaves all ten seconds on the first run's clock.

1. Enter the cone, then escape to BAIT in the upper left. Your first recording saves when the patrol follows you far enough.
2. Take the lower route. Once the decoy has diverted the patrol, stand on green P for one second. Wait for the ring to fill and go right to the pink KEY. This records your second shadow.
3. Go below the chase and turn toward the green gate. It stays powered while your shadow holds P and for 1.3 seconds afterward. Enter before the ring runs out. Your crossing latches the gate and KEY unlocks the second gate. Hold Space on SITE for two continuous seconds. Leaving or releasing cancels progress. Starting the plant summons a second guard: heed the warning and finish before it reaches you.

The guard follows its visible target. When it loses sight or recovers from a tag, it can switch to the nearest visible runner. Ties favor earlier recordings. Planting attracts an unoccupied guard. Watch the colored line, target flash and exclamation mark. Each runner has a distinct pursuit sound. Contact is dangerous outside the recovery window.

After every Site Take result, Coach Review shows three runner traces and, where supported by saved frames, one observation and a mistake marker. **Watch mistake** replays saved world frames; skip the replay to return. **Close** or Escape dismisses the review. **Retry** starts Site Take again without renewing the deadline and compares progress with the previous attempt; after the deadline it starts a new mission.

Site Take medals use accepted Site Take run time: gold at 15 seconds or less, silver at 17 seconds or less, bronze at 20 seconds or less. The interface shows the next target. These thresholds do not include the tutorial; the local leaderboard combines both levels.

## Controls and scores

- **R** retries one run. **Z** replaces the most recent shadow. **Shift+R** restarts the current stage. None of these extends the mission clock.
- **M** toggles procedural audio; **F** toggles fullscreen where supported. Reduced motion preferences disable camera shake.
- **Space**, **Enter** or **Escape** skips a replay. Use **Replay** on the result screen to review the winning run again.
- The trophy lists five distinct best times. Ranking uses the six accepted runs in simulation ticks. Retries consume mission time without adding to the score. This mission keeps a separate local board so earlier scores remain intact.
- The booth operator can clear this mission's leaderboard with **Ctrl+Shift+Backspace**; earlier campaign boards are separate.

## Production and booth

After installing dependencies, run `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` and open <http://127.0.0.1:4173/>. Keep the local server running. Use the same browser profile and origin for persistent scores. The hosted page does not install an offline cache.

The GitHub Pages workflow builds and deploys `main`. In **Settings → Pages**, choose **GitHub Actions** as the source, then check **Actions → Deploy to GitHub Pages**. Availability for private repositories depends on the account plan.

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