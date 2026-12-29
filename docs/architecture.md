# MARIMBA RHEOSTAT architecture

This is the planned architecture for the game. The current implementation
renders five data-driven Canvas environments and simulates moving conveyor
cargo. Player controls, puzzle logic, collision resolution, and level
progression are not implemented.

## Runtime and module layout

The project uses ordered classic scripts with `defer`. Each architecture file
adds its contract to `window.MarimbaRheostat`. This keeps the project dependency-
free and preserves launch by opening `index.html` directly, while remaining
compatible with GitHub Pages.

```text
index.html
  js/core/namespace.js
  js/core/state-machine.js
  js/config/game-states.js
  js/config/levels.js
  js/render/canvas-renderer.js
  js/ui/menu-controller.js
  js/entities/player.js
  js/systems/input-system.js
  js/systems/conveyor-system.js
  js/systems/rheostat-system.js
  js/systems/collision-system.js
  js/systems/progression-system.js
  game.js (Canvas scene renderer)
```

The reusable Canvas renderer owns the frame lifecycle and visual-motion
preference; `game.js` supplies the scene drawing function. The menu controller
owns menu screens and navigation. Systems communicate through per-frame intents
and named events rather than directly drawing to the canvas. Rendering should
consume world state and remain separate from simulation.

## Game states

`js/config/game-states.js` defines the state names and allowed transitions:

```text
boot -> title -> level-select
             |-> how-to-play
             |-> settings
             |-> credits
             +-> level-loading -> playing (prototype preview)
                                      |-> paused -> playing
                                      |-> level-complete -> level-loading/title
                                      |-> game-over -> level-loading/title
```

`js/core/state-machine.js` owns the active state and rejects transitions not
listed in `stateTransitions`. Menu actions transition to their matching screens.
Play passes through `level-loading` to a non-playable `playing` preview until
gameplay exists. State changes should enter/exit a state once; pause must suspend
simulation time without discarding the current level.

## Main menu

`js/ui/menu-controller.js` connects Play, Level Selection, How to Play, Settings,
and Credits to game states. The five level choices are generated from
`levelOrder` and `levels`; each is a non-playable environment preview. The
Settings screen controls Canvas background motion (`system`, `reduced`, or
`full`) without changing the device preference. Menu screens remain
keyboard-accessible and return focus when navigating.

## Level configuration

`js/config/levels.js` defines the level template and data-only level registry.
The registry contains five environments, from `The Rhythm Foundry` to `Grand
Finale`. They share the same conveyor simulation but vary in belt flow, speeds,
cargo, and obstacles. These are environment previews, not playable puzzle
levels. Each level contains:

- `id`, `name`, and world dimensions
- `playerSpawn` position
- `solids` collision geometry
- `conveyors` and `rheostatNodes`
- an `exit` trigger
- a completion rule and optional `nextLevelId`

`levelOrder` is the canonical campaign order; `levels` maps IDs to definitions.
Each level includes a player start, destination, platform and percussion
obstacles, a linked multi-segment conveyor route, cargo objects, and rheostat
nodes.

## Player interaction and input

`js/entities/player.js` specifies the player entity's transform, collider,
movement, and interaction components. `js/systems/input-system.js` maps keyboard
input (arrows/A-D, E, Escape) to actions. Its future output is player intent,
not direct position changes:

1. Convert pressed keys to horizontal movement intent.
2. Detect one-shot interact and pause commands.
3. Pass movement intent to the simulation and interaction command to the
   rheostat system.

The player should interact with the nearest eligible node within configured
range. Input code should not decide whether a node is solvable.

## Conveyor and rheostat systems

`js/systems/conveyor-system.js` creates the same simulation for any level. It
advances cargo along linked belt segments using each belt's direction and base
speed, carries leftover distance across connected segments, and recycles cargo
at the end of the route. A shared 0–2x speed multiplier controls all lanes;
zero pauses cargo. The UI speed slider updates this multiplier, while arrow
animation and the readout visualize direction and speed. The system is
independent of player input and collision geometry.

`js/systems/rheostat-system.js` defines nodes with bounds, a normalized value
from 0 to 1, target, tolerance, and linked conveyor IDs. An interaction adjusts
the node value; reaching the target within tolerance emits `node-solved`.
Solved nodes update their linked belts. Adjustment step size and interaction
policy remain tunable game-design settings, not implemented behavior.

## Canvas rendering

`js/render/canvas-renderer.js` owns the reusable Canvas lifecycle: device-pixel
ratio scaling, resize handling, requestAnimationFrame scheduling, and system or
user-selected reduced motion. The scene renderer consumes the selected level's
data and draws the amphitheater, solids, start/exit markers, conveyor paths,
moving cargo, and rheostat nodes. Pointer hover and selection highlight a node
for inspection; they do not change its puzzle value or activate gameplay.

## Collision detection

`js/systems/collision-system.js` defines axis-aligned bounding boxes (AABBs) and
the player, solid, conveyor, rheostat-node, and exit categories. The planned
system has two responsibilities:

- Resolve solid overlap during movement so the player cannot pass through
  level geometry.
- Report trigger overlaps for conveyors, nodes, and exits without treating
  those objects as walls.

Collision resolution runs after proposed movement and conveyor carry. Trigger
events are consumed by the relevant system; collisions do not directly change
game states.

## Progression and frame order

`js/systems/progression-system.js` defines the `all-rheostat-nodes-solved`
completion rule and progression events. It observes node/exit events, emits a
level-completed event once the level's completion rule and exit condition are
met, then requests the configured next level. The state controller handles
the resulting transition.

Planned simulation order:

1. Read input into intent.
2. Compute player movement and conveyor carry.
3. Resolve solid collisions and collect trigger overlaps.
4. Apply node interactions and conveyor link state changes.
5. Evaluate level completion and progression.
6. Render the current state.

This order is a design contract only; the current runtime advances conveyor
cargo but does not yet include player-control or puzzle gameplay.
