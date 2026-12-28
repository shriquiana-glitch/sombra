# Methodology

## Design and implementation

The human designer chose the shadow mechanic, reviewed iterations and requested the mission, Coach Review, challenge and booth features. AI-assisted implementation in a WebStorm workspace used small deterministic simulation modules, TypeScript, Canvas 2D and Vite. Geometry and challenge values are kept in level and configuration data. The tutorial leads directly into Site Take; Duel is not part of this release.

Simulation runs at 60 ticks per second independently of rendering. Tracks include the spawn and store actual positions; shorter tracks hold their final sample. Site Take saves complete world frames for replay. Coach Review identifies observations from recorded state rather than predicting player intent, and reports when it has no clear diagnosis. Score storage is local and separated from earlier campaign boards.

## Verification

Run `npm test` and `npm run build`. Vitest exercises the reference inputs in the [play guide](PLAY_GUIDE.md), distinct pad occupancy, pursuit, doors, planting, saved-frame replay, coach diagnoses, scores and a simulated controller session. The release preparation run passed 46 tests across eight files and the TypeScript/Vite build. The generated HTML was inspected for relative asset URLs. These are automated and artifact checks, not browser QA or human playtests.

The challenge tests demonstrate a winning scripted route, interrupted planting and retry behavior. The test labeled as planting hesitation continues holding Space throughout its loop, so it does not establish a 30-tick human reaction margin. Fairness, timing tolerance, readability, audio comfort and performance on the target Windows PC remain unverified by people.

## Pending Chrome checklist

Use the production build served locally, then repeat against the deployed Pages URL after it is available:

- Check keyboard-only focus, starting, movement, review, replay, retry, mute and fullscreen.
- Resize the window and switch tabs while playing; check controls and clocks on return.
- With the local server still running, disconnect the network and play the production build. A cold offline visit to the hosted page is not supported by an installed service worker.
- Test an empty leaderboard and storage blocked by browser settings; confirm the game remains usable.
- Check the browser console for errors, including at the repository subpath on Pages.
- Ask people to play and assess difficulty, five-second review readability, sound, and performance. Record actual results separately.

Earlier IDE Browser observations were partial; final-build checks above are pending because reload timed out. No browser check in this list is claimed as passed. See [AI_SHOWCASE.md](../AI_SHOWCASE.md) for corrections and earlier observations.