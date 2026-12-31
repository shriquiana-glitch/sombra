# Sombra development log

## December 22, 2026 · Milestone 1

The human designer proposed the shadow mechanic, approved the plan and specified interchangeable shadow roles, safe doors, round retries and visual cues. Codex implemented the project in a WebStorm workspace. I used the integrated IDE Browser to inspect the page and the terminal to run Vitest, TypeScript and Vite.

### Work and corrections

- The first plan assigned specific shadows to A and B. The implemented win check accepts either order and requires two different shadows. This closes the shortcut of walking past a gate and leaving the switch empty.
- I separated simulation, level data, keyboard input, score storage and drawing. I used Canvas geometry and an inline SVG wordmark. The scenery is cached between resizes.
- The first dependency install failed with a registry access error. A permitted retry succeeded.
- The first test run passed six of seven checks. I expected 560 total ticks. The final route was one unit off the beacon's center line, so a vertical distance of 36 was outside the radius. I corrected the expected count to 561 without changing collision rules.
- The next run passed seven tests and the production build. The tests cover recorded positions, timeout, retries, door behavior, a complete solution and the minimum runner count.
- The IDE Browser exposed the title controls and showed the first round at a narrow width. The moon overlapped the round indicator. I moved the moon down and left.

### Remaining evidence

The full win was exercised by simulation. Human playtesting, offline booth operation, idle recovery and score persistence across browser restarts still need confirmation. No player impact or competition result has been measured.

## December 23, 2026 · Milestone 2.1

The designer confirmed that the first build worked and approved the gameplay phase. Codex added Chain Reaction, per-level progression and the Z key for replacing the most recent recording. Local times are separated by level to preserve the earlier Dusk Relay scores.

- A direct run past P or Q can close its gate before a teammate arrives. A gold arrow now forecasts a rightward run along the lower lane. It uses the normal movement function without affecting the board. A recording needs to let the forecast enter the matching gate before it can be saved.
- The first test pass had one failure in 13 checks. I expected the replacement shadow at the exact center of Q on tick 240. It had started moving after tick 236 and was still on the pad. I checked the center at 236 and compared the two recordings for actual occupancy at 240. I added a separate one-tick boundary check for Q.
- I inspected the title controls in the WebStorm IDE Browser and used a temporary local page to inspect the second board at a simulated tick. I removed that page after the visual check. Full keyboard playthroughs, human comprehension and booth timing still need playtesting.
- The final run passed all 14 Vitest checks across both levels. TypeScript and the Vite production build also passed.

## Chain Reaction playtest correction

One player reported seeing a missed round despite following the hold instruction. The report did not identify the exact key sequence. The old instruction stayed visible after a successful crossing, and pressing Space on a temporary pad ended the attempt. I split the prompt into waiting, moving and saving, protected both setup runs from early Space presses, and distinguished a missed crossing from a missed endpoint. Regression tests exercise both pads and the timeout.

## Milestone 2.2 · Feedback and sound

I added movement guidance, a pause symbol and crossing indicator, a save prompt, a short rewind of the saved route, and previews of earlier recordings. Timing rings read consecutive pad samples rather than guessing the duration of a visit. A failure silhouette shows the intended destination.

Audio is synthesized with Web Audio oscillators and gain envelopes on the user's device. The sound toggle, gate and switch events, saved routes, last three seconds, failure and victory all work independently of simulation timing. Automated checks cover cue scheduling, separate pad visits and the silent fallback. They cannot establish that the mix is audible or comfortable at a booth.

## Milestone 2.3 · One Team

The playtest fix passed 16 tests and the production build. Feedback and sound passed 19 tests and the build. I toggled mute in the IDE Browser and checked the accessible label in both states.

I implemented a variable-speed presentation clock over the three winning Chain Reaction tracks, plus camera movement, gate pulses, colored trails, slow motion, confetti and replay controls. Both level times contribute to a local ranking. Only the winning transition saves scores.

I inspected a simulated crossing in the IDE Browser using a temporary replay page. That page omitted a character encoding declaration and showed corrupted legend symbols. I used numeric HTML references for the production legend and removed the temporary page. I also corrected a potential single-frame flash of the result before playback. Unit tests check the replay against recorded positions. A separate controller test uses a stub display and clock. Real speaker volume, human playthrough time and booth conditions still need validation.

The first complete controller test exceeded Vitest's five-second timeout during a slow full-suite run. I raised only that integration test's timeout to 60 seconds. All gameplay clocks and assertions stayed unchanged.

## Site Take · Standalone prototype

The designer reported a lack of tension. I branched from the clean campaign commit 614c128 and added a single patrol encounter with automatic recordings, a gate and an interruptible two-second plant. The cone uses the same clipped rays as the sight test. Defender movement is recalculated each round against immutable tracks, then the final replay uses the resulting frame history. No random decisions or frame times enter the AI.

I tested alternate paths. In an early build a straight sprint got caught and a long detour failed two ticks before planting finished. I added 24 recovery ticks after the second shadow is tagged. I also corrected a test route that grazed the key pad and could accidentally have started the next round. The test now checks the round number as well as the gate.

All 28 tests and the production build passed. The site checks include pursuit, sight occlusion, a successful plant, interrupted planting, deterministic retries, exact playback and shadow replacement. I inspected the starting board and controls in the IDE Browser. Actual tension, reaction time and sound levels require a human playtest.

## Mission branch · Tutorial and Site Take

I started prototype/mission at af54e1e. The player liked both versions but reported slow play. I joined the tutorial and Site Take into one flow with automatic saves and a shared 115-second limit from first movement. The second shadow charges a temporary green gate and unlocks the pink inner gate. The planter must cross during the opening. I kept the former timed level as a simulation fixture.

The bundled Chrome tracing daemon timed out on startup. I used the WebStorm IDE Browser and two temporary local test pages instead. The IDE viewport reported 582 × 523 even after a resize request, so I used a fixed 1920 × 1080 frame at device pixel ratio 1 for both measurements. Each used two scripted tracks and the same runner inputs, 30 warmup frames and 180 measured animation frames. These are isolated canvas measurements, without the full interface, on a scaled preview. They do not establish the cause of the reported slowdown or predict performance on another display.

| Measurement | Site Take baseline | Integrated site renderer |
|---|---:|---:|
| Internal pixels | 1920 × 1080 | 1600 × 900 |
| Median draw submission | 1.40 ms | 1.50 ms |
| 95th percentile draw submission | 2.40 ms | 2.30 ms |
| 95th percentile frame interval | 25.00 ms | 16.80 ms |
| Mean frame rate | 62.8 fps | 69.2 fps |

I capped the internal canvas at about 1.44 million pixels, shared the backing surface, reduced visual cone samples and limited idle redraws to 30 fps. The simulation rate and analytical vision test stay unchanged. The pixel cap trades some sharpness for less rendering work. Draw submission times were similar. I removed the temporary pages after measurement.

I checked the title screen in the IDE Browser. The automated session test plays the six runs through simulated input, checks ranking and replay, and verifies the session limit despite retries. The suite passed 30 tests and the production build succeeded. A timed human playtest on the target PC is still needed.

## Playtest follow-up · Guard and planting

Players liked the audio but were unsure why the guard switched shadows or how to plant. The old logic could acquire another target after a tag or in response to planting. I changed it to acquire only once per run, including through the final plant. The guard stays at a captured decoy. Direct collisions, early exposure, the shutter and the clock remain hazards. Planting is safer once the decoy succeeds.

### Follow-up · Restored pursuit

The designer found the permanent lock too easy. I restored the previous visibility, recovery and alarm logic, kept the demo and planting guidance, and added target-specific tones, names and expanding rings. The tests now check the full sequence from the first shadow to the second and then the planter. A brief interruption can be recovered, but releasing just before completion now costs the run in the reference route.

I shortened the first hold to 15 ticks but mistakenly left a 119-tick expectation there. A temporary trace showed the game still running at tick 337 with 15 ticks of progress. I checked the full 119-tick boundary both before a late cancellation and after an early one. The reference route wins on tick 442 with no delay, or up to 39 ticks later. A 40-tick delay leads to capture on tick 482. This is a simulated timing margin, not human playtest data. No rule was changed to fix the test.

The three-second preview uses an isolated SiteGame recording. The live HUD and board show the target, a hold prompt, the filling ring and cancellation. I inspected a demo frame and a partially filled plant ring in the IDE Browser using a temporary preview page, then removed the page. Tests cover the first sighting, simultaneous arrivals, risky shortcuts in runs two and three, cancellation, a successful second attempt and the plant deadline. A fresh human playtest is needed to judge comprehension.

## Coach Review · December 27, 2026

I continued from `prototype/mission` at `8a2f2f6` on `prototype/coach-review`. After every completed Site Take attempt, the controller now shows three runner timelines built from complete saved world frames, one evidence-backed observation, a jump into the selected run's replay and a retry comparison. Retry restarts Site Take only; it retains the original mission deadline and leaves Dusk Relay training and campaign score storage unchanged.

### Mistakes and fixes

- My first late-door check required physical contact with the shutter. A route test showed the guard can catch the player just before contact, so I changed it to require a real rightward approach within the short blocked-door corridor after the green window expires.
- Joining all frames into one SVG line drew a false teleport between runs when each runner returned to spawn. I split the plotted paths at each run boundary and leave unrecorded runners blank.
- The first wait test stopped on BAIT, which is an objective rather than wasted time. I excluded waits at BAIT, during the key charge, at SITE, and during guard recovery; a wait diagnosis now requires a sustained stationary interval away from objectives.

### Checks and limits

- `npm test` passed all 43 tests across 7 files; `npm run build` passed TypeScript and Vite. The focused Coach/session checks validate diagnostic ticks against simulated frames, spawn-inclusive snapshots, retry/redo/restart synchronization, timeline separation, replay navigation, deadline preservation and an improved retry.
- These are simulation and controller tests, not human playtests. No browser-based keyboard, five-second readability, screen-reader or sound-quality playtest was performed; clarity at the target display remains to be confirmed by a person.

## Release preparation · December 27, 2026

Coach Review was simplified and its open panel pauses the mission clock. The challenge gained a second planting guard, configurable timings and medal targets. The booth title gained a recorded demo, idle reset, fullscreen and a local leaderboard reset. Automated tests exercised these changes; the most recent prior run passed 46 tests and the production build.

An IDE Browser check showed a title screen at 800 × 600, but subsequent reloads timed out. The final build's keyboard focus, resize, tab switching, offline operation, blocked or empty storage and console checks remain pending in Chrome; none is claimed as a passed browser QA check. No human playtest was performed.

For deployment, I fast-forwarded `main` to `prototype/coach-review`, set Vite's asset base to a relative path, and added a GitHub Pages workflow that tests and builds before deployment. Pages activation and the deployed site still require verification on GitHub.

The release check passed 46 Vitest tests and the TypeScript/Vite build. Inspection of the generated HTML confirmed relative JavaScript and stylesheet paths; it did not test a browser or a Pages deployment. I pushed `main` and the Coach Review branch to GitHub.

For documentation, I corrected the stated green-gate window from 1.4 to 1.3 seconds, updated Coach controls and medal thresholds, and added the tested input routes and minimum-run argument. On reviewing the challenge tests, I found that the test named for 30 ticks of planting hesitation holds Space continuously, so it does not prove a 30-tick reaction margin. Human tolerance and fairness remain unverified. I retained the existing MIT license and added only the project-relative Git mapping from `.idea`, excluding personal workspace settings.

## Judge-facing README · December 27, 2026

I shortened the README around the play link, three-step introduction, controls, local setup, tools and license. I moved the detailed instructions, tested input routes and minimum-run argument into `docs/PLAY_GUIDE.md` and updated the methodology link. The image is a screenshot of the live game's title-screen demo captured with headless Chrome; it is not a recreated mockup.

The live page responded and the captured image was inspected. An initial browser-location check timed out; a direct path check succeeded. `npm test` passed 46 tests across eight files and `npm run build` passed. These are automated checks; the screenshot capture was not browser QA or a human playtest. The final-browser and playtesting checks remain pending. No gameplay or simulation was changed.

## Coach dismissal and procedural ambience · December 31, 2026

A regression reproduced the Coach Review bug: after Close cleared the review, the still-terminal mission phase called `finishCoach()` again on the next simulation tick and reopened the panel. I added a per-attempt latch that is reset by retry or a new mission, a Close review control during the mistake replay, and focus release when review controls are hidden. The session test covers closing from replay, returning with Escape, closing the panel, and keeping a dismissed review closed.

I added two quiet, code-generated Web Audio loops for the title and mission, crossfaded on mode changes and routed through the same master gain as sound effects. The first pointer or keyboard gesture enables audio and is consumed so it cannot start the mission; `M` still toggles all audio. The tests validate generated looping buffers, mode changes, mute, and the start-screen hint. `npm test` passed 47 tests across 9 files and `npm run build` passed.

Chrome did not load for the requested physical mouse check, so the automated click-event tests do not verify hit-testing or pointer coordinates. No human listening or modest-PC performance playtest was performed; mix comfort and target-hardware behavior remain unverified.
