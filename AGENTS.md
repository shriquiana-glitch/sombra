# Sombra contributor guide

Keep repository content in English. Milestone 1 covers one playable desktop keyboard level.

- Use strict TypeScript, Vite, Canvas 2D and Vitest. Keep the game playable offline with a local server. Use original art and names.
- Define geometry in level data. Keep simulation independent of browser APIs, animation timing and rendering. Each tick is 1/60 second.
- Record actual positions, including the spawn. Never simulate shadow input again. Hold the last sample after a recording ends.
- Preserve distinct shadow occupancy for victory, doorway safety for every runner and separate retry and full restart actions.
- Communicate state through shapes and motion as well as color and English text.
- Run `npm test` and `npm run build` after changes. Keep a three-run input solution and the fewer-run impossibility argument in sync with the level.
- Update AI_SHOWCASE.md with actual work, mistakes, fixes, checks and limitations. Distinguish automated checks from human playtests.
