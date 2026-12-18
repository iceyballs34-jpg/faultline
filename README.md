# Faultline

A first-person browser game built with Three.js, Cannon-es and Web Audio. [Open Faultline](https://iceyballs34-jpg.github.io/faultline/) to host a match or play solo. Use a browser with hardware acceleration and WebGL. Landscape works best for touch controls.

## Choose a match

- **Solo vs bots** starts a 5v5 match with nine computer players. Choose attack or defense. **Free roam** lets you practice solo with replenished charges.
- **Play online → Create room** creates a human-only match. Each side needs one to five people. The host can start any pairing, including 1v3 and 5v2. Empty slots stay open until the host starts, then the teams lock. There is no public matchmaking.
- **Play online → Host direct room** lets trusted friends play over a peer connection if the room service is unavailable. Share the link or the eight-character code starting with `D0`. Guests use the regular join box. This option loads PeerJS from jsDelivr and uses PeerJS signaling and WebRTC. It requires compatible browsers and networks. Direct connections can reveal network addresses to other players. Friend requests and invitations still need the standard service.
- **Friends** gives you a code in the form `FAULT-XXXXXX`. Send a request using the other person's code. Once accepted, use **Invite friends** inside a lobby. Keep your browser's site data to retain your profile. Invitations expire after ten minutes.
- **Copy link** shares access to a specific room. Guests can also enter the separate eight-character room code. Anyone with that code can enter an open room. Share it only with your group.
- The host runs the simulation and must keep the game open. A disconnected guest is eliminated. Closing the host ends the room. Rounds in the same match share a room. Create another room after the final score.

## Pick your gear

1. In **Locations**, choose one of 32 maps. Guests use the host’s selection. The first eight are outdoor estates with walkable roofs, a garage and an open skylight. The remaining 24 are indoor layouts. Switch between **1F** and **2F** to preview the stairway, upper windows and skylight on the estates. Pick an entry and a side.
2. In **Operators**, choose from 42 specialists on each side. Search by name, gadget, skill or signature sidearm. Hover over a card or focus it using the keyboard to preview the operator, primary, sidearm and gadget together. Each online player needs a different operator. See [the roster](OPERATORS.md) for gadget details.
3. In **Loadout**, pick a primary, a secondary, an optic and a utility. Each operator has ten primary choices from a pool of 35 and three secondary choices including a shotgun. Each of the 84 operators has a named ★ signature sidearm based on one of 14 configurations. The other two choices come from six shared models. Select **Primary** or **Sidearm** to inspect the equipped weapon and its stats in 3D. Primary and secondary magazines are tracked separately. The operator's signature weapon may also be available as a shared weapon.
4. In **Ready**, check your picks and deploy, create a room or join the host.

## Outdoor traversal

On attack, hold Space for a moment beside a house or garage. Use W and S to climb or descend and A and D to move sideways. Hold Shift to go faster. Tap Ctrl while on the rope to flip upside down or back upright. Hold Q or E to peek left or right in either orientation. At the top, you step onto the roof. Hold Space near the edge to attach again. Release and tap Space to detach. Line up with an upper window on the rope and press C to enter. You can also drop through the orange skylight onto the second floor. Use the stairs to move between floors.

## Bomb rules

- Each match lasts four to nine rounds. Teams switch sides after three rounds. Four wins ends regulation. At 3–3, teams alternate sides in overtime until one has five wins. Choose an operator between rounds. The online intermission lasts up to 15 seconds.
- After elimination, cycle living teammates or check team cameras. The spectator card shows the watched operator’s health, gear, eliminations, headshots, damage and drone kills for this round. Throw a camera at a surface to mount it. While viewing the camera, use X to see a rotating 3D scan of the surfaces it can see within 16 metres. Walls occlude scans and flash effects.

- During 30 seconds of preparation attackers scout with jumping drones. The smaller drones roll up and down stairs and fit beneath boarded doors and through the ground-level gaps under windows on both floors. Look for a pair of teal lights at each 0.98 m wide, 0.19 m high window vent. If yours is destroyed, watch surviving friendly feeds and use 6 to cycle. Defenders can place gear and reinforce drywall. The host or solo player can skip preparation.
- During 150 seconds of action, attackers can eliminate all defenders or carry the defuser into either objective ring and hold F for 7.5 seconds. If the carrier falls, another attacker can collect the device by walking over it.
- Once planted, the device runs for 45 seconds. Defenders can interrupt it by holding F for 7.5 seconds. Eliminating the attackers after a plant leaves the countdown running. Before a plant, defenders win by eliminating all attackers or running out the action clock.
- A headshot eliminates immediately. Body damage varies by weapon. Friendly fire is off. Atlas offers a 35-point armor upgrade.
- V always performs a short melee strike and chips at most one cell of a soft panel. For a full hammer breach, select Anvil and use G. Gunfire can cut holes through soft panels. Gaps affect sight, shots, movement and AI navigation. Metal blocks ordinary fire and soft breaches.

## Controls

| Action | Default |
| --- | --- |
| Move, look | WASD, mouse |
| Sprint, quiet walk | Shift, Alt |
| Lean left or right | Hold Q or E |
| Crouch, prone | Tap C or Ctrl |
| Fire, aim, reload | Left click, right click, R |
| Vault, jump drone, cycle spectator | Space |
| Rappel up or down | Hold Space to attach, W and S, Shift for speed |
| Flip on rope, peek, enter aligned window | Ctrl, Q or E, C |
| Primary, secondary, switch | 1, 2, Y or mouse wheel |
| Flash, throw sticky camera, scan feed | B, T, X |
| Spectator previous or next | Q or E |
| Scoreboard | Hold Tab |
| Operator gadget, operator skill, secondary utility | G, U, middle mouse |
| Melee, interact | V, hold F |
| Observation, cycle feed, ping | 7, 6, Z |
| Skip preparation | Enter |
| Floor plan, controls | M, H |
| Pause or leave | P or Esc |

Use the key bindings panel to assign alternate keys. If pointer lock is unavailable, drag to look and use J and K to fire and aim. In online rounds a local menu leaves the match running. On a standard gamepad, move and look with the sticks, aim and fire with the triggers, lean with the bumpers and use the face buttons for vault, crouch, interact and gadget.

## Running the project

- Open `index.html` from the checkout for local play. It uses the bundled libraries from disk. GitHub Pages loads the bundled engine files. Other HTTP hosts try the pinned CDN modules first. The portable `Faultline.html` includes its own solo dependencies. Use the GitHub Pages URL for online play. Browser profiles are scoped to their original website, so the first visit on Pages creates a new friend code.
- For a local multiplayer test server, use Node.js 24 and run `node server/local.mjs` from this folder. Open [localhost](http://127.0.0.1:8080/) in two browser profiles. The local database is in memory and resets on restart.
- Run `node --test tests/*.cjs` for the gameplay and room tests. To rebuild the single file from edited source, run `python portable.py` with Python 3. It writes to the parent directory and refuses to overwrite an existing export. Move the result into the repository root before testing it with the local server.
- The hosted handler in `server/relay.mjs` uses a D1 database bound to `DB` with the ordered SQL files in `drizzle/`. Deploy `app()` as a Worker to serve the room API and redirect visitors to the GitHub Pages client. Cross-origin browser requests are restricted to the Pages origin. The local test server uses `app(page)` with the portable game. Guests send inputs and the host shares snapshots through the room service. This design is for trusted private groups. Latency and host performance affect all players.

## Scope and performance

The mode is multi-round Bomb. The eight outdoor layouts share a house and garage construction system. The 24 indoor layouts use shared modular rooms. Bots can enter upstairs by rappel and take the stairs down. Ranked queues, bans, hostage mode, destructible floors and a dedicated game server are outside this version. Operators share procedural rigs and some ability mechanics. They use independent rules and tuning. Auto graphics targets 50 FPS with adaptive resolution. Settings also include Performance and Detailed. The frame counter reports actual rendered frames. Performance varies by device.

The operator emblems come from Game-icons.net under CC BY 3.0. [Artwork credits](CREDITS.md) list each artist and source. The vectors are included with the game for offline use.

Three.js 0.160.0 and Cannon-es 0.20.0 are bundled under MIT licenses. Anton, Barlow Condensed and IBM Plex Mono are packaged from Fontsource under the SIL Open Font License. See the included notices in `vendor/` and `fonts/`.
