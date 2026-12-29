# MARIMBA RHEOSTAT

A lightweight 2D game project scaffold using HTML5, CSS3, and vanilla JavaScript.
The project currently contains a working HTML5 Canvas setup; gameplay has not
been implemented.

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
- `game.js` — Canvas initialization and static starter screen; gameplay is not wired.
- `js/core/` — shared browser-global namespace.
- `js/config/` — game-state transitions and level configuration contract.
- `js/entities/` — player component contract.
- `js/systems/` — input, conveyor, rheostat, collision, and progression contracts.
- `docs/architecture.md` — system responsibilities, data flow, and extension points.
- `assets/images/` — image assets.
- `assets/sounds/` — sound assets.
- `assets/sprites/` — sprite assets.

The scripts are classic deferred scripts rather than ES modules so the starter
continues to run by opening `index.html` directly, as well as from GitHub Pages.
They currently register architecture contracts only; they do not implement
gameplay.
