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
    ['Glass', 'View port', 'mirror', 'Mount a camera on the far side of a wall. Use 7 and 6 to inspect.'],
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
    ['Pin', 'Needle camera', 'needle', 'Mount a camera on the far side of a surface. Use 7 to view.'],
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
  // Five rotating families complement each specialist's signature and shared weapons.
  const catalog = [
    ['Ridge A4', 32, 30, 0.087, 2.24],
    ['Vesper K', 28, 34, 0.108, 2.06],
    ['Sierra 31', 31, 31, 0.093, 2.16],
    ['Ironwood', 25, 38, 0.119, 2.43],
    ['Nightjar', 35, 27, 0.082, 2.31],
    ['Mako S', 36, 22, 0.062, 1.85],
    ['Chime 9', 40, 21, 0.064, 2.15],
    ['Dart 45', 24, 32, 0.091, 1.73],
    ['Rookery', 30, 26, 0.071, 1.94],
    ['Wasp C', 42, 20, 0.059, 2.11],
    ['Lyra D', 16, 51, 0.23, 2.07],
    ['Raven 12', 12, 64, 0.31, 2.55],
    ['Ranger M', 20, 44, 0.176, 2.27],
    ['Aster 10', 10, 70, 0.43, 2.5],
    ['Tempest', 18, 48, 0.203, 2.21],
    ['Bison 60', 60, 26, 0.093, 3.64],
    ['Mesa L', 75, 23, 0.085, 4.07],
    ['Titan 80', 80, 29, 0.117, 4.57],
    ['Fathom', 45, 32, 0.109, 3.18],
    ['Monarch', 55, 30, 0.103, 3.49],
    ['Brim 8', 8, 16, 0.57, 2.8, 8],
    ['Juno 6', 6, 19, 0.71, 2.38, 8],
    ['Thunder', 10, 12, 0.35, 3.01, 7],
    ['Harbor 5', 5, 21, 0.83, 2.6, 9],
    ['Bramble', 7, 15, 0.495, 2.72, 8],
  ];
  const families = ['Carbine', 'SMG', 'Marksman', 'Support', 'Shotgun'];
  const talents = [
    ['Overdrive', 'Move faster for six seconds.', (a) => (a.boost = 6)],
    ['Stabilize', 'Steady recoil for ten seconds.', (a) => (a.focusTime = 10)],
    ['Second wind', 'Recover up to 28 HP.', (a) => (a.hp = Math.min(a.maxHp, a.hp + 28))],
    ['Cold lens', 'Gain thermal vision for seven seconds.', (a) => (a.thermal = 7)],
    ['Ghost walk', 'Suppress footsteps and tracking for eight seconds.', (a) => (a.cloak = 8)],
    [
      'Reserve',
      'Replenish one magazine for each weapon.',
      (a) => {
        a.reserve += a.op.mag;
        if (a.pouches) a.pouches[1 - a.slot][1] += a.weapons[1 - a.slot].mag;
      },
    ],
    ['Clarity', 'Clear dizziness, stun and slows.', (a) => (a.stun = a.dazzle = a.slow = 0)],
    [
      'Quick swap',
      'Top off the active magazine from reserves.',
      (a) => {
        const extra = Math.min(a.op.mag - a.ammo, a.reserve);
        a.ammo += extra;
        a.reserve -= extra;
        a.reloadTime = 0;
      },
    ],
    [
      'Beacon',
      'Mark the closest visible opponent for four seconds.',
      (a, m) => {
        const seen = m.units
          .filter(
            (b) =>
              b.hp &&
              b.side !== a.side &&
              !b.cloak &&
              !FL.pick(m.layout.solids, a.view, FL.vec(a.view, b.view), FL.distance(a, b) - 0.1)
          )
          .sort((u, v) => FL.distance(a, u) - FL.distance(a, v))[0];
        if (!seen) return false;
        FL.markTeam(m, a.side, seen, 4);
      },
    ],
    [
      'Insulate',
      'Pause nearby hostile devices for six seconds.',
      (a, m) => {
        for (const i of m.items)
          if (i.active && i.owner.side !== a.side && FL.distance(a, i) < 5) i.paused = m.elapsed + 6;
      },
    ],
    [
      'Field care',
      'Heal nearby squadmates for 16 HP.',
      (a, m) => {
        for (const b of m.units)
          if (b.hp && a.side === b.side && FL.distance(a, b) < 6) b.hp = Math.min(b.maxHp, b.hp + 16);
      },
    ],
    ['Spare optic', 'Restore one throwable camera.', (a) => (a.cams = Math.min(2, a.cams + 1))],
  ];
  for (const o of FL.roster) {
    o.talent = (o.id * 5 + Math.floor(o.id / 12)) % talents.length;
    o.power = talents[o.talent][0];
    o.effect = talents[o.talent][1];
  }
  FL.activatePower = (m, a) => {
    if (!a.hp || a.use || a.powerTime || m.phase === 'prep' || m.phase === 'end') return;
    if (talents[a.op.talent][2](a, m) === false) {
      if (!a.bot) m.notify('No visible opponents');
      return;
    }
    a.powerTime = 42;
    m.emit('equip', { a });
    if (!a.bot) m.notify(a.op.power + ' active');
  };
  function primaryCode(slot) {
    return slot < 5 ? slot : 180 + slot - 5;
  }
  FL.primaryCode = primaryCode;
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
    let group = gun ? gun - 1 : [0, 0, 1, 1, 1, 3][op.id % 6];
    let variant = op.id % 5;
    const extended = kit >= 180;
    if (extended) group = gun;
    if (!extended && !gun && op.id >= 6) group = (op.id + Math.floor(op.id / 6) + 1) % 5;
    const unique = extended || (!gun && op.id >= 6);
    if (unique) variant = (op.id * 3 + group * 2 + Math.floor(op.id / 7) + (extended ? 0 : 1)) % 5;
    const [weapon, mag, damage, interval, reload, pellets = 1] = unique
      ? catalog[group * 5 + variant]
      : guns[gun - 1] || [op.weapon, op.mag, op.damage, op.interval, op.reload];
    return {
      ...op,
      weapon,
      mag,
      damage,
      interval,
      reload,
      pellets,
      scope,
      utility,
      gun: extended ? 11 + gun : gun,
      family: group,
      variant,
      type: families[group],
      recoil: [1, 0.74, 1.95, 1.13, 2.1][group],
      precision: [1, 1.15, 0.48, 1.18, 1][group],
    };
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
    return primaryCode(val('primary')) + val('optic') * 5 + val('utility') * 15 + 60 * val('backup');
  }
  Object.assign(FL, { sidearms, swap, maps, equipKit, equipped, chosenKit });
})();
