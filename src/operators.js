'use strict';
(() => {
  // Six operators per group, three on each side. ID modulo six also determines team on the relay.
  const lineup = [
    ['Slate', 'Flex kit', 'flex', 'Restock utility and gain a spare breach kit.'],
    ['Volt', 'Static pulse', 'emp', 'Suppress enemy devices within 9 m for 12 seconds.'],
    ['Wisp', 'Arc rover', 'shock', 'Send out a scout. Press G again to zap the nearest device.'],
    ['Rivet', 'Field supply', 'reserve', 'Refill utility and receive two extra reinforcement plates.'],
    ['Fume', 'Vapor pod', 'gas', 'Deploy a short-lived damage field at the point of aim.'],
    ['Lock', 'Steel curtain', 'gate', 'Seal a nearby doorway with a destructible armored panel.'],

    [
      'Wall',
      'Tower shield',
      'guard',
      'Block incoming frontal fire for 12 seconds. Firing lowers the shield.',
    ],
    ['Ochre', 'Thermal optic', 'heat', 'See enemy signatures through smoke while aiming for 14 seconds.'],
    ['Scatter', 'Cascade', 'cluster', 'Target a wall to send three shock pulses to its far side.'],
    ['Drum', 'Life scanner', 'pulse', 'Locate the closest opponent within 13 m through walls.'],
    ['Patch', 'Rescue beam', 'heal', 'Restore 45 health to the most injured ally, including yourself.'],
    ['Kiln', 'Cinder field', 'fire', 'Ignite a small area for 9 seconds.'],

    ['Beacon', 'Flash guard', 'flashguard', 'Raise a frontal shield and dazzle opponents facing you.'],
    ['Trace', 'Signal lens', 'detect', 'Reveal the nearest enemy device through cover for 9 seconds.'],
    ['Chisel', 'Break barrel', 'short', 'Clear a soft wall or barricade within 6 m.'],
    ['Crown', 'Interceptor', 'intercept', 'Place a unit that intercepts two enemy projectiles within 5 m.'],
    ['Coil', 'Live metal', 'wire', 'Electrify nearby reinforcement. Destroy attached charges.'],
    ['Vale', 'Floor clamp', 'mat', 'Drop a pressure trap that stops and damages the first enemy.'],

    ['Bulwark', 'Ram guard', 'ram', 'Break a close soft wall and raise a shield for 6 seconds.'],
    ['Pyre', 'Ember bolt', 'bolt', 'Fire a lingering incendiary patch at a visible surface.'],
    ['Pixel', 'Breach nodes', 'pellet', 'Attach remote cutting nodes to a distant panel, including metal.'],
    ['Finch', 'Lookout', 'cam', 'Place a camera where aimed. Open observation and press 6 to cycle.'],
    ['Mink', 'Soft step', 'sneak', 'Silence your footsteps and evade motion scans for 16 seconds.'],
    ['Hum', 'Sonic relay', 'sonic', 'Disorient opponents near your aim point and slow their movement.'],

    ['Lynx', 'Track reader', 'track', 'Mark the nearest moving opponent for 8 seconds.'],
    ['Flare', 'Triple strobe', 'strobe', 'Send three delayed flashes to the point of aim.'],
    ['Rift', 'Shock round', 'impact', 'Breach soft cover or stagger nearby enemies with an impact pulse.'],
    ['Glass', 'View port', 'mirror', 'Mount a camera on the far side of a wall. Use 5 and 6 to inspect.'],
    ['Briar', 'Needle trap', 'poison', 'Plant a concealed snare that causes lingering damage.'],
    ['Kite', 'Daze mine', 'daze', 'Trigger distortion and slow movement in a small radius.'],

    ['Chime', 'Signal call', 'call', 'Reveal an enemy and disrupt gadgets around them.'],
    ['Radar', 'Motion sweep', 'scan', 'Mark the nearest moving enemy, even across the map.'],
    ['Bloom', 'Squad boost', 'surge', 'Heal the team and reduce recoil for 12 seconds.'],
    ['Null', 'Ghost mesh', 'cloak', 'Hide from drones, cameras and electronic scans for 15 seconds.'],
    ['Watch', 'Beam turret', 'turret', 'Deploy an automated sentry with six pulses of charge.'],
    ['Veil', 'Projector', 'decoy', 'Deploy a decoy that reveals the opponent who hits it.'],

    ['Etch', 'Hot cutter', 'cut', 'Cut an opening through metal or soft cover within 3 m.'],
    ['Gust', 'Repulsion pod', 'push', 'Plant a device that pushes the first nearby enemy back.'],
    ['Burr', 'Spike field', 'spikes', 'Leave a patch of spikes that slows and hurts opponents.'],
    ['Storm', 'Shock shield', 'shockshield', 'Block frontal hits and slow nearby enemies for 8 seconds.'],
    ['Arc', 'Induction field', 'coil', 'Disable enemy electronics in a small area for 25 seconds.'],
    ['Tint', 'Clear lens', 'clear', 'Resist flashes and see through smoke for 17 seconds.'],

    ['Shade', 'Quiet veil', 'hidden', 'Move silently and disappear from surveillance for 12 seconds.'],
    ['Cable', 'Quick winch', 'winch', 'Travel rapidly toward a clear point ahead, up to 7 m.'],
    ['Pike', 'Piercing lance', 'lance', 'Disable devices on both sides of the targeted surface.'],
    ['Cask', 'Heat canister', 'can', 'Deploy a tank that ignites when an opponent shoots it.'],
    ['Orbit', 'Catch array', 'catch', 'Catch an incoming projectile and turn it into a team ping.'],
    ['Rush', 'Shoulder drive', 'dash', 'Rush forward, breaking soft cover and staggering nearby enemies.'],

    ['Echoic', 'False image', 'holo', 'Send a decoy a few metres ahead. It marks whoever shoots it.'],
    ['Delta', 'Fold charge', 'fold', 'Attach a fast breaching charge to soft or metal cover.'],
    ['Pin', 'Needle camera', 'needle', 'Mount a camera on the far side of a surface. Use 5 to view.'],
    ['Peal', 'Alarm field', 'alarm', 'Deploy a slowing alarm that broadcasts enemy positions.'],
    ['Arch', 'Light beam', 'beam', 'Place a doorway beam that damages the first enemy crossing it.'],
    ['Oasis', 'Recovery station', 'station', 'Place a station that restores nearby teammates over time.'],

    [
      'Fusebox',
      'Blast rover',
      'blast',
      'Drive a scout, then press G again to burst and clear nearby soft walls.',
    ],
    ['Pane', 'Clear guard', 'panel', 'Place a transparent barrier in front of you.'],
    ['Spectra', 'Light curtain', 'smoke', 'Project an opaque cloud to conceal a crossing for 11 seconds.'],
    ['Thistle', 'Delay trap', 'delay', 'Place a proximity device with a short warning before it triggers.'],
    ['Clay', 'Repair screen', 'patch', 'Create a temporary barrier across a gap where aimed.'],
    ['Vector', 'Signal sweep', 'tech', 'Find a hostile device or the defuser carrier through walls.'],

    ['Buzz', 'Tracker cloud', 'swarm', 'Create a tracking zone that marks opponents walking through it.'],
    ['Cipher', 'Override scout', 'hack', 'Drive a rover. Press G again to convert a nearby hostile device.'],
    ['Roller', 'Clearance bot', 'plow', 'Clear nearby soft surfaces and disable nearby utility.'],
    ['Murk', 'Blind zone', 'blind', 'Plant a zone that narrows enemy vision while inside.'],
    ['Rime', 'Freeze field', 'freeze', 'Pause nearby electronics and slow enemies for 12 seconds.'],
    ['Twin', 'Spare shell', 'swap', 'Place a spare shell at your feet. Press G again to swap positions.'],

    [
      'Seeker',
      'Reciprocal mark',
      'hunt',
      'Track an opponent for 10 seconds while revealing your own location.',
    ],
    ['Port', 'Shutter', 'shutter', 'Place a doorway barricade. Press G again nearby to retract it.'],
    ['Scout', 'Recon pulse', 'radar', 'Mark the closest opponent or device and replenish a sensor.'],
    ['Trip', 'Wire node', 'trip', 'Mount a door beam that slows, damages and reveals its target.'],
    ['Coal', 'Heat spike', 'spike', 'Cancel nearby shields and leave a burning patch where aimed.'],
    ['Cove', 'Cover kit', 'cover', 'Place a low shield in front of you for cover.'],

    ['Tempo', 'Sprint relay', 'speed', 'Boost squad movement for 9 seconds.'],
    ['Mender', 'Aid pulse', 'aid', 'Heal nearby teammates and cleanse slowing effects.'],
    ['Quill', 'Supply link', 'ammo', 'Refill squad ammunition and reduce recoil for 8 seconds.'],
    ['Nest', 'Trap network', 'nest', 'Drop a motion sensor and replenish a secondary device.'],
    ['Fjord', 'Fortifier', 'fort', 'Instantly reinforce a soft wall within 5 m.'],
    ['Lumen', 'Curtain pod', 'fog', 'Launch a dense smoke cloud to conceal a rotation.'],
  ];
  const guns = [
    ['Kestrel AR', 30, 31, 0.097, 2.16],
    ['Vapor SMG', 36, 23, 0.071, 1.86],
    ['Quartz DMR', 15, 53, 0.225, 2.22],
    ['Talon LMG', 60, 28, 0.115, 3.6],
  ];
  const badges = [
    'M4 3H20L17 17 12 21 7 17Z M9 7L12 15 15 7Z',
    'M2 11L12 2 22 11 17 11 12 7 7 11ZM2 20L12 11 22 20H16L12 17 8 20Z',
    'M11 1H14V9H22V13H14V22H10V13H2V9H10Z',
    'M1 12L8 5H16L23 12 16 19H8ZM7 12L12 16 17 12 12 8Z',
    'M3 2H8V12L12 16 16 12V2H21V14L12 23 3 14Z',
    'M12 1L15 8 23 9 17 14 19 22 12 18 5 22 7 14 1 9 9 8Z',
    'M3 3H21V8H14V22H10V8H3Z',
    'M4 2H20V22H4ZM7 6V10H17V6ZM7 14V18H17V14Z',
    'M11 1L21 7V17L11 23 3 17V7ZM8 9V15L12 17 16 15V9L12 7Z',
    'M2 4H22L12 22ZM8 8L12 15 16 8Z',
    'M5 2L12 8 19 2 22 5 15 12 22 19 19 22 12 15 5 22 2 19 9 12 2 5Z',
    'M1 6L12 1 23 6 12 11ZM1 12L6 9 12 14 18 9 23 12 12 18ZM4 17L12 21 20 17 12 24Z',
  ];
  for (const [name, gadget, skill, description] of lineup) {
    const id = FL.roster.length,
      side = +(id % 6 >= 3);
    const [base, mag, damage, interval, reload] = guns[(id + Math.floor(id / 6)) % 4];
    const hue = (id * 137.508) % 360;
    FL.roster.push({
      id,
      side,
      name,
      gadget,
      skill,
      description,
      weapon: base,
      mag,
      damage,
      interval,
      reload,
      charges: [
        'fold',
        'pellet',
        'shutter',
        'swap',
        'shock',
        'hack',
        'blast',
        'cut',
        'station',
        'lance',
      ].includes(skill)
        ? 2
        : 3,
      color: 'hsl(' + Math.floor(hue) + ',82%,65%)',
      icon: badges[(id + Math.floor(id / 6)) % badges.length],
    });
  }
  const maps = FL.venues?.map((v) => v[0]) || ['Killhouse', 'Cold Store', 'Switchyard'];
  const backups = [
    ['Kite P12', 12, 34, 0.195, 1.36, 1, 'Pistol'],
    ['Flint .45', 8, 46, 0.275, 1.61, 1, 'Heavy pistol'],
    ['Wren M20', 20, 20, 0.075, 1.77, 1, 'Machine pistol'],
    ['Argo Six', 6, 57, 0.38, 2.27, 1, 'Revolver'],
    ['Boreal Short', 4, 16, 0.65, 2.6, 7, 'Pump shotgun'],
    ['Duet S2', 2, 19, 0.32, 1.97, 8, 'Twin shotgun'],
  ].map(([weapon, mag, damage, interval, reload, pellets, type], index) => ({
    weapon,
    mag,
    damage,
    interval,
    reload,
    pellets,
    type,
    gun: index + 5,
    scope: 0,
  }));
  function sidearms(id) {
    const seed = (id * 7 + Math.floor(id / 6)) % 4;
    return [backups[seed], backups[(seed + 1 + (id % 2)) % 4], backups[4 + ((id + Math.floor(id / 6)) % 2)]];
  }
  function swap(a, slot, remote = false) {
    if (!a.weapons || slot === a.slot || (!remote && (!a.hp || a.use || a.stun || a.swapDelay))) return false;
    a.pouches[a.slot] = [a.ammo, a.reserve];
    a.op = a.weapons[slot];
    a.slot = slot;
    [a.ammo, a.reserve] = a.pouches[slot];
    a.reloadTime = a.burst = a.ads = 0;
    a.cool = Math.max(0.26, a.cool);
    a.swapDelay = 0.26;
    return true;
  }
  function equipped(op, kit) {
    const gun = kit % 5,
      scope = Math.floor(kit / 5) % 3,
      utility = Math.floor(kit / 15) % 4;
    const [weapon, mag, damage, interval, reload] = guns[gun - 1] || [
      op.weapon,
      op.mag,
      op.damage,
      op.interval,
      op.reload,
    ];
    return { ...op, weapon, mag, damage, interval, reload, scope, utility, gun };
  }
  function equipKit(a, kit) {
    a.op = equipped(FL.roster[a.op.id], kit);
    a.slot = 0;
    a.weapons = [a.op, { ...a.op, ...sidearms(a.op.id)[Math.floor(kit / 60) % 3] }];
    a.pouches = a.weapons.map((w) => [w.mag, w.mag * 5]);
    a.ammo = a.op.mag;
    a.reserve = a.ammo * 5;
  }
  function chosenKit() {
    const val = (id) => +document.getElementById(id + 'Kit').value;
    return val('primary') + val('optic') * 5 + val('utility') * 15 + 60 * val('backup');
  }
  Object.assign(FL, { sidearms, swap, maps, equipKit, equipped, chosenKit });
})();
