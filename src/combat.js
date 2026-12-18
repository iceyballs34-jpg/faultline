'use strict';
(() => {
  const { clamp, rayBox } = FL;
  const roster = [
    [
      'Anvil',
      'Rift 30',
      'Impact hammer',
      'Shatter a nearby wooden barricade or drywall panel in one swing.',
      8,
      30,
      32,
      0.099,
      2.08,
      '#ff7337',
      'M4 6h11l4 4-4 4H4V6Zm5 8h3v7H9z',
    ],
    [
      'Flux',
      'Arc 26',
      'Thermal charge',
      'Attach a remote charge to metal or soft cover. Nearby jammers suspend the countdown.',
      2,
      26,
      36,
      0.112,
      2.25,
      '#ffb649',
      'M14 2 4 14h7l-1 8L20 9h-7Z',
    ],
    [
      'Comet',
      'Pulse 32',
      'Breach launcher',
      'Launch a pulse across the room to clear one soft surface. Metal blocks the pulse.',
      3,
      32,
      26,
      0.082,
      1.91,
      '#ff5066',
      'M3 19 16 4l5-1-1 5-15 13 5-9Zm9-3 7-5-4 6-8 5Z',
    ],
    [
      'Hush',
      'Vox 28',
      'Signal jammer',
      'Drop a field unit that interrupts scout drones and remote charges within 3.6 m.',
      3,
      28,
      31,
      0.091,
      1.98,
      '#4bddc6',
      'M11 2h2v20h-2zM6 6h2v12H6zm10 0h2v12h-2zM2 10h2v4H2zm18 0h2v4h-2z',
    ],
    [
      'Prism',
      'Lumen 34',
      'Laser tripwire',
      'Face a doorway and mount a beam across it. An enemy crossing the beam triggers a single hit.',
      4,
      34,
      25,
      0.076,
      2.06,
      '#70abff',
      'M12 2 23 21H1Zm0 6-6 10h12Z',
    ],
    [
      'Atlas',
      'Forge 40',
      'Armor pack',
      'Place a pack for your team. Hold F beside it for 35 extra health once per round.',
      1,
      40,
      29,
      0.105,
      2.46,
      '#a298ff',
      'M3 5 12 2l9 3v7q-1 6-9 10-8-4-9-10ZM11 7v3H8v3h3v3h2v-3h3v-3h-3V7Z',
    ],
  ].map(([name, weapon, gadget, description, charges, mag, damage, interval, reload, color, icon], id) => ({
    id,
    name,
    weapon,
    gadget,
    description,
    charges,
    mag,
    damage,
    interval,
    reload,
    color,
    icon,
    side: id < 3 ? 0 : 1,
  }));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const vec = (from, to) => {
    const x = to.x - from.x,
      y = to.y - from.y,
      z = to.z - from.z;
    const l = Math.hypot(x, y, z) || 1;
    return { x: x / l, y: y / l, z: z / l };
  };
  const along = (p, d, t) => ({ x: p.x + d.x * t, y: p.y + d.y * t, z: p.z + d.z * t });
  const facing = (yaw, pitch = 0) => ({
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
  });
  function bounds(x, y, z, w, h, d) {
    return {
      x,
      y,
      z,
      w,
      h,
      d,
      x0: x - w / 2,
      x1: x + w / 2,
      y0: y - h / 2,
      y1: y + h / 2,
      z0: z - d / 2,
      z1: z + d / 2,
    };
  }
  function trace(solids, o, d, limit = 55) {
    let t = limit,
      box = null;
    for (const b of solids) {
      if (!b.active) continue;
      const hit = rayBox(o, d, b);
      if (hit < t) {
        t = hit;
        box = b;
      }
    }
    let normal = { x: 0, y: d.y > 0 ? -1 : 1, z: 0 };
    const floor = d.y < 0 ? -o.y / d.y : solids.outdoor ? Infinity : (10.6 - o.y) / d.y;
    if (floor > 0 && floor < t) {
      box = null;
      t = floor;
    }
    const point = along(o, d, t);
    if (box)
      for (const axis of ['x', 'y', 'z']) {
        const side = d[axis] > 0 ? '0' : '1';
        if (Math.abs(point[axis] - box[axis + side]) < 1e-4) {
          normal = { x: 0, y: 0, z: 0 };
          normal[axis] = side === '0' ? -1 : 1;
          break;
        }
      }
    return { t, point, normal, box };
  }
  // Logical panels stay intact until their first hit. The replacement cells are shared
  // by movement, rays, visibility, the map, and the renderer.
  function damagePanel(match, b, point, d, whole = false, thermal = false) {
    const panel = b?.parent || b;
    if (!panel?.breakable || panel.gone || (panel.metal && !thermal)) return false;
    if (whole) {
      panel.active = false;
      panel.gone = true;
      for (const cell of panel.grid || []) cell.active = false;
      match.emit('panel', { panel, d, whole: true });
    } else {
      const alongX = panel.axis === 'x',
        wood = panel.kind === 'boards';
      if (!panel.grid) {
        const cols = wood ? 4 : 6,
          rows = wood ? 9 : Math.ceil(panel.h / 0.38);
        panel.active = false;
        panel.grid = [];
        for (let row = 0; row < rows; row++)
          for (let col = 0; col < cols; col++) {
            const w = panel.w / (alongX ? cols : 1),
              h = panel.h / rows,
              depth = panel.d / (alongX ? 1 : cols);
            const cell = bounds(
              panel.x0 + w * (alongX ? col + 0.5 : 0.5),
              panel.y0 + h * (row + 0.5),
              panel.z0 + depth * (alongX ? 0.5 : col + 0.5),
              w,
              h,
              depth
            );
            Object.assign(cell, {
              parent: panel,
              active: true,
              kind: panel.kind,
              axis: panel.axis,
              breakable: true,
              row,
              col,
              id: match.layout.solids.length,
            });
            panel.grid.push(cell);
            match.layout.solids.push(cell);
          }
      }
      const available = panel.grid.filter((c) => c.active);
      const score = (c) => Math.abs(point.x - c.x) + Math.abs(point.y - c.y) + Math.abs(point.z - c.z);
      const cell = b.parent ? b : available.reduce((a, c) => (score(c) < score(a) ? c : a));
      cell.active = false;
      if (available.length === 1) panel.gone = true;
      match.emit('panel', { panel, cell, d, whole: false });
    }
    match.revision++;
    return true;
  }
  function reinforce(match, panel, replicated = false) {
    panel = panel?.parent || panel;
    if (!panel || panel.gone || panel.kind !== 'drywall' || panel.metal) return false;
    if (
      !replicated &&
      match.units.some(
        (a) =>
          a.hp > 0 &&
          a.lift < panel.y1 &&
          a.lift + a.eye + 0.18 > panel.y0 &&
          a.x > panel.x0 - 0.31 &&
          a.x < panel.x1 + 0.31 &&
          a.z > panel.z0 - 0.31 &&
          a.z < panel.z1 + 0.31
      )
    )
      return false;
    for (const c of panel.grid || []) c.active = false;
    panel.metal = true;
    panel.active = true;
    match.revision++;
    match.emit('metal', { panel });
    return true;
  }
  class Unit extends FL.Motion {
    constructor(layout, id, op, pos, bot) {
      super(layout);
      this.id = id;
      this.op = roster[op];
      this.side = this.op.side;
      this.bot = bot;
      this.name = this.op.name + (bot ? ' ' + (id + 1) : '');
      this.x = pos[0];
      this.z = pos[1];
      this.yaw = pos[2] || 0;
      this.pitch = 0;
      this.hp = this.maxHp = 100;
      this.kills = this.damageDone = this.headshots = this.drones = 0;
      this.armored = false;
      this.charges = this.op.charges;
      this.sensors = 2;
      this.flashes = 2;
      this.cams = 1;
      this.swapDelay = 0;
      this.slot = 0;
      this.guard = this.thermal = this.cloak = this.boost = this.focusTime = this.dazzle = this.slow = 0;
      this.plates = this.side ? 2 : 0;
      this.ammo = this.op.mag;
      this.reserve = this.ammo * 5;
      this.cool =
        this.reloadTime =
        this.gadgetTime =
        this.flash =
        this.ads =
        this.burst =
        this.kick =
        this.kx =
        this.ky =
          0;
      this.use = 0;
      this.task = null;
      this.strideTime = 0;
      this.powerTime = this.stun = 0;
      this.step(0);
    }
    origin() {
      return { x: this.view.x, y: this.view.y, z: this.view.z };
    }
    direction() {
      return facing(this.yaw + this.kx, this.pitch + this.ky);
    }
    reload() {
      if (this.hp > 0 && !this.reloadTime && this.reserve && this.ammo < this.op.mag) {
        this.reloadTime = this.op.reload;
        this.burst = 0;
        return true;
      }
      return false;
    }
    tick(dt) {
      for (const k of [
        'swapDelay',
        'powerTime',
        'cool',
        'gadgetTime',
        'flash',
        'stun',
        'strideTime',
        'guard',
        'thermal',
        'cloak',
        'boost',
        'focusTime',
        'dazzle',
        'slow',
      ])
        this[k] = Math.max(0, this[k] - dt);
      if (this.reloadTime) {
        this.reloadTime = Math.max(0, this.reloadTime - dt);
        if (!this.reloadTime) {
          const n = Math.min(this.op.mag - this.ammo, this.reserve);
          this.reserve -= n;
          this.ammo += n;
        }
      }
      this.kx *= Math.exp(-7 * dt);
      this.ky *= Math.exp(-6.1 * dt);
      this.kick *= Math.exp(-16 * dt);
      if (!this.cool) this.burst = Math.max(0, this.burst - 17 * dt);
    }
  }
  function shoot(match, a, dir = null) {
    if (a.cool > 0 || a.hp <= 0 || a.reloadTime || a.use > 0 || a.stun > 0) return false;
    if (!a.ammo) {
      a.reload();
      return false;
    }
    const o = a.origin(),
      bot = a.bot,
      aim = dir || a.direction(),
      op = a.op;
    const pellets = op.pellets || 1;
    const spreadBase = bot
      ? 0.036 + Math.random() * 0.068
      : (0.0012 + 0.015 * (1 - a.ads) + a.wave * 0.009 + Math.min(a.burst, 10) * 0.0009) *
        (a.mode === 'stand' ? 1 : 0.75);
    const tuning = a.slot && !op.signature ? 1 : op.precision || 1;
    const sigma = pellets > 1 ? 0.054 * tuning + spreadBase : spreadBase * tuning;
    for (let i = 0; i < pellets; i++) {
      if (i && match.phase === 'end') break;
      firePellet(match, a, o, aim, op, sigma, bot, i);
    }
    if (a.ammo === 0 && a.reload()) match.emit('reload', { a });
    return true;
  }
  function ropeBody(o, d, a) {
    const head = a.view;
    const dx = head.x - a.x,
      dy = head.y - (a.lift + 0.9),
      dz = head.z - a.z;
    let t = Infinity;
    // Keep a gap between the head and vest. Follow the pivot even halfway through a flip.
    for (const f of [0.54, 0.19, -0.18, -0.57, -0.92]) {
      const span = f < -0.2 ? 0.34 : 0.44;
      t = Math.min(
        t,
        rayBox(o, d, bounds(a.x + dx * f, a.lift + 0.9 + dy * f, a.z + dz * f, span, span, span))
      );
    }
    return t;
  }
  function firePellet(match, a, o, aim, op, sigma, bot, pellet) {
    const angle = Math.random() * Math.PI * 2,
      spread = Math.sqrt(Math.random()) * sigma;
    const d = vec(
      { x: 0, y: 0, z: 0 },
      {
        x: aim.x + Math.cos(angle) * spread * Math.cos(a.yaw),
        y: aim.y + Math.sin(angle) * spread,
        z: aim.z - Math.cos(angle) * spread * Math.sin(a.yaw),
      }
    );
    const hit = trace(match.layout.solids, o, d);
    let target = null,
      head = false,
      device = null;
    for (const other of match.units) {
      if (other.hp <= 0 || other.side === a.side) continue;
      const e = other.origin(),
        top = e.y - 0.155;
      const body = other.line
        ? ropeBody(o, d, other)
        : rayBox(
            o,
            d,
            bounds(
              (e.x + other.x) * 0.5,
              (top + other.lift) * 0.5,
              (e.z + other.z) * 0.5,
              0.54,
              top - other.lift,
              0.43
            )
          );
      const skull = rayBox(o, d, bounds(e.x, e.y, e.z, 0.34, 0.335, 0.34));
      if (Math.min(body, skull) < hit.t) {
        head = skull <= body;
        target = other;
        hit.t = Math.min(body, skull);
      }
    }
    for (const item of match.items) {
      if (
        !item.active ||
        (!item.block && item.owner.side === a.side) ||
        ['gas', 'smoke', 'fire', 'swarm'].includes(item.kind)
      )
        continue;
      const t = rayBox(o, d, item.box);
      if (t < hit.t || (item.block && t === hit.t && Number.isFinite(t))) {
        target = null;
        device = item;
        hit.t = t;
      }
    }
    let roller = null;
    if (a.side && match.rollers)
      for (const drone of match.rollers()) {
        if (!drone || drone.destroyed) continue;
        const t = rayBox(
          o,
          d,
          bounds(drone.x, drone.y + FL.scoutSize.height / 2, drone.z, 0.24, FL.scoutSize.height, 0.18)
        );
        if (t < hit.t) {
          hit.t = t;
          roller = drone;
        }
      }
    if (!pellet) {
      a.guard = 0;
      a.ammo--;
      a.cool = bot ? Math.max(0.145, op.interval) + Math.random() * 0.083 : op.interval;
      a.flash = 0.055;
      a.kick = 1;
      a.burst++;
      if (!bot) {
        a.ky +=
          Math.cos(Math.PI * a.flip) *
          (a.slot && !op.signature ? 1 : op.recoil || 1) *
          (a.focusTime ? 0.28 : 1) *
          (0.009 + (a.ads < 0.5 ? 0.013 : 0.005) + Math.min(a.burst, 12) * 0.00075);
        a.kx += Math.sin(a.burst * 0.82 + op.id) * 0.007;
      }
    }
    const end = along(o, d, hit.t);
    if (!pellet) match.emit('shot', { a, o, end });
    if (roller) {
      match.smashDrone(roller, a);
      return true;
    }
    if (target?.guard && Math.sin(target.yaw) * d.x + Math.cos(target.yaw) * d.z > 0.32) {
      match.emit('burst', { point: end });
      return true;
    }
    if (target) match.hurt(target, head ? Infinity : bot ? 14 : op.damage, a, head ? 'Headshot' : op.weapon);
    else if (device) {
      if (FL.destroy) FL.destroy(match, device, a, op.damage);
      else {
        device.active = false;
        match.emit('burst', { point: end });
      }
    } else if (hit.box?.breakable && !(hit.box.parent || hit.box).metal) damagePanel(match, hit.box, end, d);
    else if (hit.t < 55) match.emit('decal', hit);
  }
  Object.assign(FL, {
    roster,
    distance,
    vec,
    along,
    facing,
    bounds,
    trace,
    damagePanel,
    reinforce,
    Unit,
    shoot,
  });
})();
