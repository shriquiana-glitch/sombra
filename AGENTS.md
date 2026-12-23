# Sombra contributor guide

Keep repository content in English. The desktop mission goes directly from Dusk Relay training into Site Take. Keep previous campaign scores separate.

- Use strict TypeScript, Vite, Canvas 2D and Vitest. Keep the game playable offline with a local server. Use original art and names.
- Define geometry in level data. Keep simulation independent of browser APIs, animation timing and rendering. Each tick is 1/60 second.
- Record actual positions, including the spawn. Never simulate shadow input again. Hold the last sample after a recording ends.
- Preserve distinct shadow occupancy for victory, doorway safety for every runner and separate retry and full restart actions.
- Keep the forecast separate from actual runners. Only the two permanent pads count for recording endpoints and victory.
- In Site Take, retain a visible target, reacquire the nearest visible runner after losing it, and signal target changes. Keep the plant alarm, contact danger, the temporary outer gate and inner key. Record complete world frames for replay. Retries must not renew the 115-second budget.
- Derive sound and visuals from game state. Replay from saved positions, keep the original score, and allow immediate skipping. Keep every cue understandable with audio muted.
- Communicate state through shapes and motion as well as color and English text.
- Run `npm test` and `npm run build` after changes. Keep a three-run input solution and the fewer-run impossibility argument in sync with the level.
- Update AI_SHOWCASE.md with actual work, mistakes, fixes, checks and limitations. Distinguish automated checks from human playtests.
