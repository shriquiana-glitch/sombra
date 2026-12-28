# Sombra · Site Take

Turn your past runs into shadow teammates in a single-keyboard puzzle mission.

## [▶ PLAY NOW](https://shriquiana-glitch.github.io/sombra/)

![Sombra title-screen demo showing a shadow distracting a patrol in Site Take](docs/sombra-game.png)

For players who enjoy planning routes, stealth and coordinating with their past selves.

## How to play

1. Start the mission and move with **WASD** or the **arrow keys**.
2. In Dusk Relay, record two runs on the pads, then use their shadows to reach the beacon.
3. In Site Take, distract the guard, charge **P** and reach **KEY** with your next shadow, then cross the gates and hold **Space** on **SITE**.

**R** retries a run, **Z** redoes a shadow, **Shift+R** restarts the level, **M** mutes and **F** toggles fullscreen. See the [play guide](docs/PLAY_GUIDE.md) for details and reference routes.

## Run locally

Install Node.js 24 and run:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open <http://127.0.0.1:5173/>. In Windows PowerShell, use `npm.cmd` if `npm` is blocked by execution policy. The game runs without a network connection once dependencies are installed and the local server is running.

## Made with

Built in a JetBrains WebStorm workspace with the AI assistant Junie; the IDE Browser was used for earlier exploratory checks. See [methodology](docs/METHODOLOGY.md) and [development log](AI_SHOWCASE.md) for details and pending browser and human testing.

Licensed under the [MIT License](LICENSE).
