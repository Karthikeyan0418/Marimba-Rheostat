# MARIMBA RHEOSTAT

A lightweight 2D game project scaffold using HTML5, CSS3, and vanilla JavaScript.
The project includes a responsive Canvas environment with animated, adjustable
conveyor transport across five configured levels. Interactive pitch rheostats
adjust linked conveyor resistance and speed. Player movement and level-completion
gameplay are still in development. The main menu is state-driven, and Play opens
a clearly labeled prototype preview.

## Rheostat controls

- Click a Canvas dial to raise its resistance by 5%, or drag around it to set a
  precise value. Each node's slider also supports mouse, touch, and keyboard.
- Focus the Canvas and press `1`–`3` to select a node, use the arrow keys to
  adjust it, and use `Home`/`End` for minimum/maximum resistance.
- Higher resistance slows linked conveyors; 100% resistance stops them. The
  readouts show resistance, mallet pitch, linked lane speeds, and each node's
  tuning target.

## Run locally

Open `index.html` in a modern web browser. No build step or dependencies are
required.

## Publish with GitHub Pages

1. Push this project to a GitHub repository.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select the branch to publish and the `/ (root)` folder, then save.

The site uses root-relative-to-the-project asset paths, so it works when hosted
at a GitHub Pages project URL.

## Project structure

- `index.html` — page markup and Canvas element.
- `style.css` — responsive page and Canvas presentation.
- `game.js` — responsive Canvas scene renderer and Canvas dial/keyboard input.
- `js/core/` — shared browser-global namespace and game state machine.
- `js/config/` — game-state transitions and five data-driven level layouts.
- `js/entities/` — player component contract.
- `js/render/` — reusable high-DPI Canvas frame loop and motion controls.
- `js/systems/` — reusable conveyor and rheostat simulations plus input, collision, and progression contracts.
- `js/ui/` — main-menu navigation, conveyor-speed controls, and accessible rheostat tuning controls.
- `docs/architecture.md` — system responsibilities, data flow, and extension points.
- `assets/images/` — image assets.
- `assets/sounds/` — sound assets.
- `assets/sprites/` — sprite assets.

The scripts are classic deferred scripts rather than ES modules so the project
continues to run by opening `index.html` directly, as well as from GitHub Pages.
Player movement, collision resolution, and level progression are not
implemented yet; the five levels are previews with active conveyor and
rheostat systems.
