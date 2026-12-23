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
