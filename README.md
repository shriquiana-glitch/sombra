# Sombra

Each ten-second run becomes a teammate that repeats your route. Complete Dusk Relay, then use two timed openings to solve Chain Reaction.

## Run locally

Use Node.js 24 and npm. Open a terminal in the project directory. The first command needs access to the npm registry on a fresh machine.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [the game](http://127.0.0.1:5173/) in a desktop browser. Click **Start run** or press **Enter**. Use Ctrl+C in the terminal to stop the server.

## Play

- Move with WASD or the arrow keys. Each clock starts on the first movement.
- In Dusk Relay, stop on the cyan circle and press Space. Your first shadow will replay that route and hold the switch.
- Cross the cyan gate, stop on the pink square and press Space. Your second shadow will join the first.
- Cross both gates and stand at the gold beacon while two distinct shadows hold the switches in either order. The win is automatic.
- A check and a solid line indicate occupancy. Chevrons indicate an open gate. A gate stays open while any runner overlaps the doorway.
- Space saves a recording early. In Chain Reaction the first two runs ignore premature Space presses. Each round ends at ten seconds. Missing the required switch or ending the final run without winning yields a retry.
- **R** retries just this round. **Z** discards the current attempt and reopens the last recorded round, keeping older shadows. **Shift+R** restarts the current level from round one.
- Press **Enter** after the first win to begin Chain Reaction. At the final results screen, **Enter** starts a new game.

## Chain Reaction

1. Go up to the green triangle P. Keep it powered until the gold arrow enters its gate, then go right to A and press Space.
2. Go right through P and turn up into the opening just past the gate. Hold the violet diamond Q until the arrow enters its gate, then go right to B and press Space.
3. Follow the lower lane through both temporary gates while your shadows open them. Wait for A and B to open, then turn up at the far right to reach the beacon.

The arrow forecasts a runner moving right from the start. It uses the same speed, collisions and recorded shadows as the next attempt. It cannot operate a real switch or hold a real gate open. During these two setup runs, Space only saves on the correct endpoint after the crossing. Pressing it early leaves the clock running. Leave P or Q when the arrow changes color and reach A or B before time runs out.

## One Team

Finishing Chain Reaction automatically replays the three winning routes from that level. The camera follows the gold runner. Pulses show gate crossings, and the last stretch plays in slow motion. Press **Space**, **Enter** or **Escape**, or click **Skip replay**, to see your results immediately. Click **Replay** on the results screen to watch again. The presentation takes 6.6 to 9.5 seconds and adds nothing to your score.

The final time is the sum of the six accepted recordings, measured in simulation ticks. Each displayed time is rounded separately. The trophy shows the current level's five fastest distinct times during play and combined times on the results screen. The title shows combined times once available. Identical totals share a rank. No names are collected.

## Booth setup

The speaker button or **M** toggles synthesized sound. The first keyboard or button interaction enables Web Audio when available. The game uses no audio files. Cyan and pink dotted routes preview your recordings between runs. A pause symbol means stay put. Moving chevrons mean leave the pad. The countdown ring on a replayed gate drains as the shadow prepares to leave.

Build once and run the local preview on the booth computer. Keep the server running. All artwork and code are local. No internet connection is needed to play after setup.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local preview](http://127.0.0.1:4173/) and select full screen in the browser. Six accepted runs take at most 60 seconds of running time. Planning and retries can extend the session. The title returns after 45 seconds without input.

Times persist in localStorage for that browser profile and origin. Use the same port throughout the event. If storage is unavailable, times last until page reload.

## Implementation and verification

- `src/level.ts` contains world geometry, switches, doors and wire routes.
- `src/game.ts` is a deterministic 60 Hz simulation. Each track has a spawn sample at tick zero and up to 600 movement samples. Replay reads positions directly and clamps at the final sample. Runners can overlap each other.
- `src/main.ts` handles fixed steps, screens and idle reset. Input, scores and Canvas rendering live in separate modules.
- `tests/game.test.ts` plays Dusk Relay with direction inputs. The three accepted runs take 71, 182 and 308 ticks. This is one solution.
- `tests/chain.test.ts` plays Chain Reaction with a 40-tick pause on each temporary switch. It also checks early and late crossings, the one-tick entry boundaries and replacement of saved tracks.
- `tests/feedback.test.ts`, `tests/replay.test.ts` and `tests/session.test.ts` cover cues, exact replay samples, local ranks and the two-level flow using a simulated browser interface.
- Fewer runs cannot win. A run contributes at most one shadow to later rounds. The goal predicate needs different shadow indices for the two disjoint switch areas. With zero or one earlier recording no such pair exists, regardless of the player's path.

See [AI_SHOWCASE.md](AI_SHOWCASE.md) for the development log. Licensed under [MIT](LICENSE).
