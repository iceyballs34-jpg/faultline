# FAULTLINE · Killhouse

An original solo 3D tactical game for the browser. Choose either team and play one 5v5 round with nine bots, or explore the same warehouse in free roam.

## Play

Extract the ZIP and open `index.html` in a modern browser with WebGL and hardware acceleration. If you have the standalone `Faultline.html` download, open that file directly. Both formats work offline.

Choose **Play 5v5**, select **Attack** or **Defend**, choose a specialist and press **Deploy**. The timer pauses when you open the map or controls. To leave a round, pause and use the arrow beside Resume. For a practice run, choose **Free roam** on the main menu. It uses your last selected operator and replenishes gadget charges.

The editable project also runs from any static host. For example, run `python -m http.server 8000 --bind 127.0.0.1` in this folder and visit [localhost](http://127.0.0.1:8000/). The HTTP version requests pinned libraries from jsDelivr with a bundled fallback. The local file version uses the bundled libraries immediately.

## Round rules

- During 30 seconds of preparation, attackers scout the warehouse with a jumping drone. Look at site A to tag it. Defenders can place gear and reinforce drywall. Press Enter to skip the remaining preparation.
- During the 2 minute 30 second action phase, attackers can eliminate the defenders or hold F inside the yellow ring in Unit 01 to plant the defuser. Every attacker can plant. Defenders win if the clock expires before a plant or the attacking team falls before planting.
- After planting, attackers must guard the device for 35 seconds. Defenders can hold F at site A for four seconds to disable it. Losing the last attacker does not end this countdown.
- Head hits eliminate immediately. Body damage varies by operator. Armor raises maximum health to 135. Friendly fire is off.
- When eliminated, watch surviving teammates and switch views with Space. After the result screen, select Play again to reselect your team.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and look | W A S D and mouse |
| Sprint | Hold Shift while moving forward |
| Lean | Hold Q or E |
| Crouch | Tap C |
| Prone | Tap Ctrl and release before moving |
| Fire and aim | Left mouse and right mouse |
| Reload | R |
| Operator gadget | G |
| Break boards | V near a painted X |
| Reinforce drywall, take armor, plant or disable | Hold F at the prompt |
| Drone jump or switch spectator | Space |
| Skip preparation | Enter |
| Floor plan and help | M and H |
| Pause | Esc or P |

If the browser declines pointer lock, drag to look and use J and K for fire and aim. On touchscreens, move with the stick, swipe to look and use the action buttons. ADS toggles aim. Hold Use to interact. Landscape is recommended. Settings include field of view, sound, camera motion, sensitivity and render scale.

## Operators

| Side | Operator | Gadget |
| --- | --- | --- |
| Attack | Anvil | Impact hammer removes a nearby soft wall or barricade. |
| Attack | Flux | Thermal charge removes a reinforced or soft surface after a short countdown. |
| Attack | Comet | Breach launcher clears a soft surface at range. |
| Defend | Hush | Signal jammer interrupts scout drones and suspends nearby remote charges. |
| Defend | Prism | A door-mounted laser triggers once when an opponent crosses it. |
| Defend | Atlas | An armor pack offers each teammate one 35-point health upgrade. |

Ordinary hits remove individual grid cells. The visible gaps also change collision, line of sight and bot navigation. Metal blocks ordinary hits and soft breaches. In practice V can remove entire soft panels for movement testing.

## Source and tests

There is no build step. The project uses classic browser scripts under the FL namespace so it works from a local folder.

| Path | Purpose |
| --- | --- |
| `index.html`, `style.css` | Menus, accessible buttons, HUD and touch layout |
| `src/start.js`, `src/game.js` | Dependencies, render loop, settings and input |
| `src/layout.js`, `src/hall.js`, `src/killhouse.js` | Level geometry, physical partitions, lighting and debris |
| `src/motion.js`, `src/combat.js` | Collision, stance, lean, hitscan, ammunition and destructible cells |
| `src/match.js`, `src/squad.js` | Round rules, drone, gadgets, bot navigation and decisions |
| `src/materials.js`, `src/models.js`, `src/visuals.js` | Textures, procedural models, effects and first-person animation |
| `src/hud.js`, `src/audio.js` | Live feedback, operator picker and synthesized audio |
| `tests/` | Movement, destruction, gadget, team and objective checks |
| `portable.py` | Optional offline single-file exporter |

Run `node --test tests/motion.test.cjs tests/round.test.cjs` from this folder with a recent Node.js installation. To export a portable file, run `python portable.py` with Python 3. The exporter writes `Faultline.html` beside the project folder and stops if that file already exists.

## Credits

The map, operators and sound effects are procedural. Three.js 0.160.0 and Cannon-es 0.20.0 are bundled under MIT licenses. The local JavaScript bundles were produced with esbuild 0.25.0. Anton, Barlow Condensed and IBM Plex Mono are packaged from Fontsource under the SIL Open Font License. See the included notices in `vendor/` and `fonts/`.
