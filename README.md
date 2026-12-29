# MARIMBA RHEOSTAT

A lightweight 2D game project scaffold using HTML5, CSS3, and vanilla JavaScript.
The project includes a responsive, animated Canvas visual preview. Gameplay has
not been implemented. The main menu is state-driven, and its Play option opens
a clearly labeled prototype preview rather than implying that gameplay exists.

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
- `game.js` — responsive Canvas scene renderer; gameplay is not wired.
- `js/core/` — shared browser-global namespace and game state machine.
- `js/config/` — game-state transitions and a data-driven foundry preview level.
- `js/entities/` — player component contract.
- `js/render/` — reusable high-DPI Canvas frame loop and motion controls.
- `js/systems/` — input, conveyor, rheostat, collision, and progression contracts.
- `js/ui/` — main-menu screens and state-driven navigation.
- `docs/architecture.md` — system responsibilities, data flow, and extension points.
- `assets/images/` — image assets.
- `assets/sounds/` — sound assets.
- `assets/sprites/` — sprite assets.

The scripts are classic deferred scripts rather than ES modules so the project
continues to run by opening `index.html` directly, as well as from GitHub Pages.
Gameplay mechanics and playable levels are not implemented yet.
