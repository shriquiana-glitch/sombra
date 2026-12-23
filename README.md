# Sombra

Each ten-second run becomes a teammate that repeats your route. Dusk Relay is the only level in this milestone.

## Run locally

Use Node.js 24 and npm. Open a terminal in the project directory. The first command needs access to the npm registry on a fresh machine.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [the game](http://127.0.0.1:5173/) in a desktop browser. Click **Start run** or press **Enter**. Use Ctrl+C in the terminal to stop the server.

## Play

- Move with WASD or the arrow keys. Each clock starts on the first movement.
- Stop on the cyan circle and press Space. Your first shadow will replay that route and hold the switch.
- Cross the cyan gate, stop on the pink square and press Space. Your second shadow will join the first.
- Cross both gates and stand at the gold beacon while two distinct shadows hold the switches in either order. The win is automatic.
- A check and a solid line indicate occupancy. Chevrons indicate an open gate. A gate stays open while any runner overlaps the doorway.
- Space ends a running round immediately. Ten seconds also ends the round. Missing the required switch or ending the final run without winning yields a retry.
- **R** retries just this round, keeping earlier recordings. **Shift+R** starts over from round one. **Enter** after a win starts a new game.

## Booth setup

Build once and run the local preview on the booth computer. Keep the server running. All artwork and code are local. No internet connection is needed to play after setup.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open [the local preview](http://127.0.0.1:4173/) and select full screen in the browser. One successful attempt takes at most 30 seconds of running time. Planning and retries can extend the session. The title returns after 45 seconds without input.

Click the trophy to see the five fastest distinct totals. Only accepted runs count. Times persist in localStorage for that browser profile and origin. Use the same port throughout the event. If storage is unavailable, times last until page reload.

## Implementation and verification

- `src/level.ts` contains world geometry, switches, doors and wire routes.
- `src/game.ts` is a deterministic 60 Hz simulation. Each track has a spawn sample at tick zero and up to 600 movement samples. Replay reads positions directly and clamps at the final sample. Runners can overlap each other.
- `src/main.ts` handles fixed steps, screens and idle reset. Input, scores and Canvas rendering live in separate modules.
- `tests/game.test.ts` plays the level with direction inputs. The three accepted runs take 71, 182 and 308 ticks. This is one solution.
- Fewer runs cannot win. A run contributes at most one shadow to later rounds. The goal predicate needs different shadow indices for the two disjoint switch areas. With zero or one earlier recording no such pair exists, regardless of the player's path.

See [AI_SHOWCASE.md](AI_SHOWCASE.md) for the development log. Licensed under [MIT](LICENSE).
