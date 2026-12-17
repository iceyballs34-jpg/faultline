# Faultline

A first-person browser game built with Three.js, Cannon-es and Web Audio. [Open Faultline](https://faultline-killhouse.husheddock2.chatgpt.site/) to host a round or play solo. Use a browser with hardware acceleration and WebGL. Landscape works best for touch controls.

## Choose a match

- **Solo vs bots** starts a 5v5 round with nine computer players. Choose attack or defense. **Free roam** lets you practice solo with replenished charges.
- **Play online → Create room** creates a human-only match. Each side needs one to five people. The host can start any pairing, including 1v3 and 5v2. Empty slots stay open until the host starts, then the teams lock. There is no public matchmaking.
- **Friends** gives you a code in the form `FAULT-XXXXXX`. Send a request using the other person's code. Once accepted, use **Invite friends** inside a lobby. Keep your browser's site data to retain your profile. Invitations expire after ten minutes.
- **Copy link** shares access to a specific room. Guests can also enter the separate eight-character room code. Anyone with that code can enter an open room. Share it only with your group.
- The host runs the simulation and must keep the game open. A disconnected guest is eliminated. Closing the host ends the room. A new round uses a new room.

## Pick your gear

1. In **Locations**, the host or solo player chooses Killhouse, Cold Store or Switchyard. These are three layouts of an industrial training facility. Pick an entry and a side.
2. In **Operators**, choose from 42 specialists on each side. Search by name or gadget. Each online player needs a different operator. See [the roster](OPERATORS.md) for gadget details.
3. In **Loadout**, choose a primary weapon, optic and utility. The operator's signature weapon may also be available as a shared weapon.
4. In **Ready**, check your picks and deploy, create a room or join the host.

## Bomb rules

- During 30 seconds of preparation attackers scout with jumping drones. Defenders can place gear and reinforce drywall. The host or solo player can skip preparation.
- During 150 seconds of action, attackers can eliminate all defenders or carry the defuser into either objective ring and hold F for 7.5 seconds. If the carrier falls, another attacker can collect the device by walking over it.
- Once planted, the device runs for 45 seconds. Defenders can interrupt it by holding F for 7.5 seconds. Eliminating the attackers after a plant leaves the countdown running. Before a plant, defenders win by eliminating all attackers or running out the action clock.
- A headshot eliminates immediately. Body damage varies by weapon. Friendly fire is off. Atlas offers a 35-point armor upgrade.
- Gunfire can cut holes through soft panels. Gaps affect sight, shots, movement and AI navigation. Metal blocks ordinary fire and soft breaches.

## Controls

| Action | Default |
| --- | --- |
| Move, look | WASD, mouse |
| Sprint, quiet walk | Shift, Alt |
| Lean left or right | Hold Q or E |
| Crouch, prone | Tap C or Ctrl |
| Fire, aim, reload | Left click, right click, R |
| Vault, jump drone, cycle spectator | Space |
| Operator gadget, secondary utility | G, middle mouse |
| Break boards, interact | V, hold F |
| Observation, cycle feed, ping | 5, 6, Z |
| Skip preparation | Enter |
| Floor plan, controls | M, H |
| Pause or leave | P or Esc |

Use the key bindings panel to assign alternate keys. If pointer lock is unavailable, drag to look and use J and K to fire and aim. In online rounds a local menu leaves the match running. On a standard gamepad, move and look with the sticks, aim and fire with the triggers, lean with the bumpers and use the face buttons for vault, crouch, interact and gadget.

## Running the project

- Open `index.html` from the checkout for local play. It uses the bundled libraries from disk. Static HTTP hosting tries pinned CDN modules first. The portable `Faultline.html` includes its own dependencies. Both static versions open the hosted game for online play.
- For a local multiplayer test server, use Node.js 24 and run `node server/local.mjs` from this folder. Open [localhost](http://127.0.0.1:8080/) in two browser profiles. The local database is in memory and resets on restart.
- Run `node --test tests/*.cjs` for the gameplay and room tests. To rebuild the single file from edited source, run `python portable.py` with Python 3. It writes to the parent directory and refuses to overwrite an existing export. Move the result into the repository root before testing it with the local server.
- The hosted handler in `server/relay.mjs` uses a D1 database bound to `DB` with the ordered SQL files in `drizzle/`. Pass the portable page text to `app` to build the fetch handler. Guests send inputs and the host shares snapshots through the room service. This design is for trusted private groups. Latency and host performance affect all players.

## Scope and performance

The current mode is single-round Bomb on three original single-level layouts. There is no ranked queue, ban phase, hostage mode, rappelling, floor destruction or dedicated game server. Operators share procedural rigs and some ability mechanics. They use independent rules and tuning. Auto graphics targets 50 FPS with adaptive resolution. Settings also include Performance and Detailed. The frame counter reports actual rendered frames. Performance varies by device.

Three.js 0.160.0 and Cannon-es 0.20.0 are bundled under MIT licenses. Anton, Barlow Condensed and IBM Plex Mono are packaged from Fontsource under the SIL Open Font License. See the included notices in `vendor/` and `fonts/`.
