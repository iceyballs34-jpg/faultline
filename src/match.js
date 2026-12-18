'use strict';
(() => {
  const { clamp, distance, bounds, trace, along, damagePanel, reinforce } = FL;
  const site = { x: 1.45, y: 0.68, z: -0.68, name: 'A' };
  const annex = { x: -8.72, y: 0.68, z: -1.54, name: 'B' };
  const spawns = [
    [-3.8, 10.8, -0.714],
    [1.95, 11.52, 0],
    [-8.1, 11.5, 0],
    [8.5, 11.62, 0.1],
    [12, 8.55, 0.2],
    [-0.86, 2.32, 1.11],
    [2.2, -2, Math.PI],
    [5.75, 2.32, -1.3],
    [0.39, -0.69, 1.52],
    [4.85, -1.61, 0.1],
  ];
  function gate(o) {
    return { x: o.axis === 'x' ? o.center : o.line, z: o.axis === 'x' ? o.line : o.center };
  }
  class Scout extends FL.Motion {
    constructor(layout) {
      super(layout);
      this.r = FL.scoutSize.radius;
      this.destroyed = false;
      this.view.y = FL.scoutSize.eye;
      this.vy = 0;
      this.y = 0;
      this.z -= 0.93;
      this.grounded = true;
      this.jammed = false;
      this.yaw = 0.025;
      this.pitch = 0.015;
    }
    tick(dt, match) {
      if (this.destroyed) return;
      this.jammed = match.jammed(this);
      if (this.jammed) {
        this.release();
        return;
      }
      const key = (k) => Number(this.keys.has(k));
      const f = key('KeyW') - key('KeyS') + this.stickZ,
        r = key('KeyD') - key('KeyA') + this.stickX;
      const speed = 5.4 / Math.max(1, Math.hypot(f, r)),
        s = Math.sin(this.yaw),
        c = Math.cos(this.yaw);
      this.vx = FL.damp(this.vx, (r * c - f * s) * speed, 13, dt);
      this.vz = FL.damp(this.vz, (-r * s - f * c) * speed, 13, dt);
      if (this.jump && this.grounded) this.vy = 5.45;
      this.jump = false;
      this.vy -= 13.2 * dt;
      let next = this.y + this.vy * dt;
      this.grounded = false;
      for (const b of this.solids) {
        if (
          !b.active ||
          this.x < b.x0 - this.r ||
          this.x > b.x1 + this.r ||
          this.z < b.z0 - this.r ||
          this.z > b.z1 + this.r
        )
          continue;
        if (this.y >= b.y1 && next < b.y1) {
          next = b.y1;
          this.vy = 0;
          this.grounded = true;
        } else if (this.y + FL.scoutSize.height <= b.y0 && next + FL.scoutSize.height > b.y0) {
          next = b.y0 - FL.scoutSize.height;
          this.vy = 0;
        }
      }
      if (next <= 0) {
        this.grounded = true;
        this.vy = 0;
        next = 0;
      }
      // Bridge a single riser with the leading wheel, keeping the roof and furniture solid.
      if (this.roofs && this.vy <= 0 && Math.abs(this.x + 1.5) < 0.91 && this.z < 3.7 && this.z > -4.4) {
        const front = this.z + this.vz * dt - this.r;
        const tread = FL.clamp(Math.ceil((3.38 - front) / 0.3), 0, 24) * 0.175;
        if (Math.abs(next - tread) < 0.19 && Math.abs(this.y - tread) < 0.19) {
          next = tread;
          this.vy = 0;
          this.grounded = true;
        }
      }
      this.y = next;
      this.slide(dt, this.y + FL.scoutSize.height, this.y + 0.0001);
      this.view = { x: this.x, y: this.y + FL.scoutSize.eye, z: this.z, roll: -r * 0.032 };
      this.stride += Math.hypot(this.vx, this.vz) * dt * 7;
      for (const site of match.sites) {
        const dir = FL.vec(this.view, site);
        const forward = FL.facing(this.yaw, this.pitch);
        const range = Math.hypot(this.x - site.x, this.view.y - site.y, this.z - site.z);
        if (
          !(match.online ? match.scanned : match.found) &&
          range < 9 &&
          dir.x * forward.x + dir.z * forward.z + dir.y * forward.y > 0.55 &&
          !FL.pick(this.solids, this.view, dir, range - 0.1)
        ) {
          match.scanned = match.found = true;
          match.notify('Site ' + site.name + ' located  /  Objectives marked');
          match.emit('scan', {});
        }
      }
    }
  }
  class Match {
    constructor(layout, opId, emit = () => {}, practice = false, room = null) {
      this.layout = layout;
      this.emit = emit;
      this.practice = practice;
      this.revision = 0;
      this.items = [];
      this.units = [];
      this.sites = [
        { ...site, ...layout.siteA },
        { ...annex, ...layout.siteB },
      ];
      this.site = this.sites[0];
      this.pings = [null, null];
      this.carrier = 0;
      this.dropped = null;
      this.cameraFeed = null;
      this.cameraIndex = 0;
      this.phase = practice ? 'range' : 'prep';
      this.time = practice ? Infinity : 30;
      this.elapsed = 0;
      this.age = 0;
      this.planted = false;
      this.winner = null;
      this.side = FL.roster[opId].side;
      this.found = !!this.side || practice;
      this.player = null;
      this.focus = null;
      this.doors = [...layout.openings, ...(layout.upperDoors || [])]
        .filter((o) => ['door', 'open'].includes(o.type))
        .map((o) => ({ ...o, ...gate(o) }));
      this.panels = layout.solids.filter((b) => b.breakable && !b.parent);
      for (let id = 0; id < 10; id++) {
        if (room && room.roster[id] === null) continue;
        const human = room ? id === room.host : id === this.side * 5;
        if (practice && !human) continue;
        const side = id < 5 ? 0 : 1;
        const role = room
          ? room.roster[id]
          : human
            ? opId
            : side * 3 + (((id % 5) + (this.side === side ? opId : 0)) % 3);
        const u = new FL.Unit(
          layout,
          id,
          role,
          (layout.entries || spawns)[practice ? 0 : id],
          !room && !human
        );
        if (human) {
          this.player = u;
          this.focus = u;
          u.pitch = -0.032;
        }
        this.units.push(u);
      }
      this.bySlot = Array(10).fill(null);
      for (const u of this.units) this.bySlot[u.id] = u;
      if (this.side) this.carrier = 1;
      this.scouts = [];
      this.fieldScouts = [];
      this.watching = null;
      if (!practice)
        for (const u of this.units)
          if (!u.side) {
            const d = this.makeScout(u, true);
            this.scouts[u.id] = d;
            if (u === this.player) this.scout = d;
          }
      this.ai = new FL.Squad(this);
    }
    makeScout(a, prep = false) {
      const d = new Scout(this.layout);
      d.ownerId = a.id;
      d.x = a.x;
      d.z = a.z - (prep ? 0.93 : 0);
      d.y = prep ? 0 : a.lift;
      d.yaw = a.yaw;
      d.view = { x: d.x, y: d.y + FL.scoutSize.eye, z: d.z, roll: 0 };
      return d;
    }
    rollers() {
      return this.phase === 'prep' ? this.scouts : this.fieldScouts;
    }
    chooseDrone(dir = 1) {
      const list = this.rollers().filter((d) => d && !d.destroyed);
      const i = list.indexOf(this.watching);
      this.watching = list.length ? list[i < 0 ? 0 : (i + dir + list.length) % list.length] : null;
    }
    changeFeed() {
      const d = this.scout || this.cameraFeed;
      if (!d?.destroyed) {
        this.watching = null;
        return;
      }
      if (!this.watching || this.watching.destroyed) this.chooseDrone();
    }
    smashDrone(d, shooter) {
      if (d.destroyed) return;
      d.destroyed = true;
      d.jammed = true;
      d.release();
      shooter.drones++;
      this.emit('burst', { point: { x: d.x, y: d.y + 0.09, z: d.z } });
      this.changeFeed();
    }
    get control() {
      return this.cameraFeed || this.scout || this.player;
    }
    get view() {
      return this.watching || this.cameraFeed || this.scout || this.focus;
    }
    observe(cycle = false) {
      if (this.phase === 'prep' || this.phase === 'end') return;
      const a = this.player;
      a.release();
      this.cameraFeed?.release();
      if (this.cameraFeed && !cycle) {
        this.cameraFeed = null;
        this.watching = null;
        return;
      }
      const placed = this.items.filter(
        (i) => i.active && i.kind === 'camera' && i.owner.side === a.side && i.paused <= this.elapsed
      );
      this.scan = false;
      if (!a.side && !a.hp && !placed.length) return this.notify('No active team cameras');
      if (
        !a.side &&
        a.hp &&
        (!placed.length ||
          a.rover ||
          (cycle && this.cameraFeed?.fixed && this.cameraIndex === placed.length - 1))
      ) {
        if (!this.fieldDrone) {
          this.fieldDrone = this.makeScout(a);
          Object.assign(this.fieldDrone, {
            x: a.x,
            z: a.z,
            yaw: a.yaw,
            pitch: 0,
            view: { x: a.x, y: a.lift + FL.scoutSize.eye, z: a.z, roll: 0 },
          });
        }
        if (!a.rover) this.fieldScouts[a.id] = this.fieldDrone;
        this.cameraFeed = this.fieldDrone;
        this.changeFeed();
        this.notify('Recon drone  /  7 to exit');
      } else {
        const feeds = this.layout.cameras?.slice() || [
          [7.34, 3.45, 0.9],
          [-10.56, -3.57, -2.32],
          [9.93, -7.9, 0.86],
          [2.65, -12.35, 2.64],
        ];
        if (!a.side) feeds.length = 0;
        feeds.unshift(...placed.reverse().map((i) => [i.x, i.z, i.yaw ?? i.owner.yaw, i.y, i]));
        if (!this.cameraFeed?.fixed) this.cameraIndex = 0;
        if (cycle && this.cameraFeed?.fixed) this.cameraIndex = (this.cameraIndex + 1) % feeds.length;
        this.cameraIndex %= feeds.length;
        const [x, z, yaw, height = 3.21, source] = feeds[this.cameraIndex],
          f = new FL.Motion(this.layout);
        Object.assign(f, {
          x,
          z,
          yaw,
          pitch: source?.tilt ?? -0.4,
          source,
          fixed: true,
          view: { x, z, y: height, roll: 0 },
        });
        this.cameraFeed = f;
        this.notify('Camera ' + (this.cameraIndex + 1) + '  /  6 to switch  /  7 to exit');
      }
    }
    updateFeed(dt) {
      const source = this.cameraFeed?.source;
      if (source && (!source.active || source.paused > this.elapsed || source.owner.side !== this.side)) {
        this.cameraFeed = null;
        this.scan = false;
        this.notify('Feed offline');
      }
      if (!this.player.hp && !this.cameraFeed?.fixed) this.cameraFeed = null;
      if (this.cameraFeed?.fixed) this.cameraFeed.jammed = !this.side && this.jammed(this.cameraFeed);
      if (this.cameraFeed && !this.cameraFeed.fixed) this.cameraFeed.tick(dt, this);
    }
    pingAt(a, p) {
      if (!p || this.elapsed < (a.nextPing || 0) || !a.hp) return;
      a.nextPing = this.elapsed + 1;
      this.pings[a.side] = {
        x: clamp(p.x, -28, 28),
        y: clamp(p.y, 0.2, 9),
        z: clamp(p.z, -22, 22),
        until: this.elapsed + 5,
      };
      this.emit('scan', {});
    }
    pingPoint() {
      const f = this.control;
      if (f.jammed) return null;
      return trace(this.layout.solids, f.view, FL.facing(f.yaw, f.pitch), 28).point;
    }
    siteFor(a) {
      if (a.line || a.lift > 0.05) return;
      return this.sites.find(
        (s) =>
          distance(a, s) < 1.6 &&
          !FL.pick(
            this.layout.solids,
            a.origin(),
            FL.vec(a.origin(), s),
            Math.hypot(a.x - s.x, a.z - s.z, a.eye - s.y) - 0.05
          )
      );
    }
    notify(text) {
      this.emit('notice', { text });
    }
    jammed(p) {
      return this.items.some(
        (i) =>
          i.active &&
          i.paused <= this.elapsed &&
          i.kind === 'jammer' &&
          Math.hypot(i.x - p.x, i.z - p.z, i.y - (p.y ?? p.lift ?? 0)) < 3.6
      );
    }
    place(a, kind, p, door = null, panel = null) {
      const item = {
        kind,
        owner: a,
        active: true,
        x: p.x,
        z: p.z,
        y: p.y ?? 0.2,
        door,
        panel,
        fuse: 2.35,
        box: bounds(
          p.x,
          p.y ?? 0.2,
          p.z,
          kind === 'laser' ? 0.17 : 0.44,
          kind === 'laser' ? 0.2 : 0.42,
          kind === 'laser' ? 0.17 : 0.44
        ),
      };
      item.paused = 0;
      FL.buildDevice?.(this, item);
      if (item.block) this.revision++;
      this.items.push(item);
      this.emit('device', { item });
      return item;
    }
    nearestDoor(a) {
      const d = a.direction();
      return this.doors
        .filter(
          (o) =>
            Math.abs(a.lift - (o.floor || 0)) < 0.22 &&
            distance(o, a) < 2.24 &&
            (distance(o, a) < 0.85 || (o.x - a.x) * d.x + (o.z - a.z) * d.z > 0.15) &&
            !this.items.some((i) => i.active && i.door === o)
        )
        .sort((u, v) => distance(a, u) - distance(a, v))[0];
    }
    setLaser(a, door) {
      const off = door.width / 2 - 0.085;
      return this.place(
        a,
        'laser',
        {
          x: door.x - (door.axis === 'x' ? off : 0),
          z: door.z - (door.axis === 'z' ? off : 0),
          y: (door.floor || 0) + 0.44,
        },
        door
      );
    }
    useGadget(a = this.player) {
      if (
        a.hp <= 0 ||
        (this.phase === 'prep' && !a.side) ||
        a.gadgetTime ||
        a.reloadTime ||
        a.use ||
        this.phase === 'end'
      )
        return;
      if (!a.charges) {
        if (!a.bot) this.notify('No charges left');
        return;
      }
      if (a.op.skill) {
        if (a.rover && a === this.player && this.fieldDrone)
          Object.assign(a.rover, { x: this.fieldDrone.x, y: this.fieldDrone.y + 0.13, z: this.fieldDrone.z });
        if (FL.ability(this, a) !== true) return;
        a.charges--;
        a.gadgetTime = 1.25;
        this.emit('equip', { a });
        return;
      }
      const id = a.op.id,
        d = a.direction(),
        o = a.origin();
      const hit = trace(this.layout.solids, o, d, id === 2 ? 34 : 2.46),
        b = hit.box?.parent || hit.box;
      const fail = (text) => {
        if (!a.bot) this.notify(text);
      };
      if (id === 2 && FL.blocked?.(this, a, hit.point)) {
        a.charges--;
        return;
      }
      if (id < 3) {
        if (!b?.breakable)
          return fail(id === 2 ? 'Aim at a soft surface' : 'Move closer and face a breakable panel');
        if (b.metal && id !== 1) return fail('Reinforced  /  Requires Flux');
        if (id === 1) {
          if (this.items.some((i) => i.active && i.panel === b)) return fail('Charge already attached');
          this.place(a, 'charge', along(hit.point, hit.normal, 0.12), null, b);
          if (!a.bot) this.notify(this.jammed(b) ? 'Signal jammed  /  Charge suspended' : 'Charge linked');
        } else {
          damagePanel(this, b, hit.point, d, true);
          this.emit(id === 0 ? 'swing' : 'launch', { a, o, end: hit.point });
          this.emit('burst', { point: hit.point });
          a.stun = 0.28;
        }
      } else if (id === 4) {
        const door = this.nearestDoor(a);
        if (!door) return fail('Face an unused door frame within 2 m');
        this.setLaser(a, door);
      } else {
        const dir = FL.facing(a.yaw),
          p = along(o, dir, 0.62);
        if (FL.pick(this.layout.solids, { ...o, y: a.lift + 0.21 }, dir, 0.96)) {
          p.x = a.x;
          p.z = a.z;
        }
        p.y = a.lift + 0.2;
        if (this.items.some((i) => i.active && distance(i, p) < 0.6))
          return fail('Move away from the other device');
        this.place(a, id === 3 ? 'jammer' : 'armor', p);
      }
      a.charges--;
      a.gadgetTime = id === 0 ? 0.84 : 1.25;
      this.emit('equip', { a });
    }
    armor(a, bag) {
      if (!bag.active || a.armored || distance(a, bag) > 1.75) return false;
      a.armored = true;
      a.maxHp += 35;
      a.hp += 35;
      bag.used = (bag.used || 0) + 1;
      if (bag.used === 5) bag.active = false;
      this.emit('equip', { a });
      return true;
    }
    interaction(a = this.player) {
      if (a.line) return null;
      if (a.hp <= 0 || (this.phase === 'prep' && !a.side) || this.phase === 'end') return null;
      if (a.side === 1) {
        if (this.planted && this.siteFor(a) === this.site)
          return { kind: 'disable', label: 'Disable defuser', duration: 7.5 };
        const bag = this.items.find(
          (i) =>
            i.active &&
            i.kind === 'armor' &&
            Math.abs(i.y - a.lift) < 1.4 &&
            distance(a, i) <= 1.75 &&
            !a.armored &&
            !FL.pick(
              this.layout.solids,
              a.origin(),
              FL.vec(a.origin(), i),
              Math.max(0.1, distance(a, i) - 0.08)
            )
        );
        if (bag) return { kind: 'armor', label: 'Take armor  +35', duration: 0.72, object: bag };
        const b = FL.pick(this.layout.solids, a.origin(), a.direction(), 2.48);
        const wall = b?.parent || b;
        if (wall?.kind === 'drywall' && !wall.metal && a.plates > 0)
          return { kind: 'reinforce', label: 'Reinforce wall', duration: 2.15, object: wall };
      } else if (this.phase === 'action' && !this.planted && this.carrier === a.id && this.inSite(a)) {
        const object = this.siteFor(a);
        return { kind: 'plant', label: 'Plant at ' + object.name, duration: 7.5, object };
      }
      return null;
    }
    inSite(a) {
      return !!this.siteFor(a);
    }
    interact(a, task, dt) {
      if (!task) {
        a.task = null;
        a.use = 0;
        return false;
      }
      if (a.task?.kind !== task.kind || a.task?.object !== task.object) {
        a.use = 0;
        if (a.bot && task.kind === 'plant' && a.side === this.side)
          this.notify('Teammate planting at ' + task.object.name);
        if (a.bot && task.kind === 'disable' && a.side === this.side)
          this.notify('Teammate disabling defuser');
      }
      a.task = task;
      a.use += dt;
      if (a.use >= task.duration) {
        if (task.kind === 'reinforce') {
          if (reinforce(this, task.object)) {
            a.plates--;
            this.emit('equip', { a });
          } else if (!a.bot) this.notify('Clear the panel before reinforcing');
        }
        if (task.kind === 'armor') this.armor(a, task.object);
        if (task.kind === 'plant' && !this.planted) {
          this.planted = true;
          this.site = task.object;
          this.time = 45;
          this.phase = 'linked';
          this.age = 0;
          this.emit('scan', {});
          this.notify('Defuser active at ' + this.site.name + '  /  45 seconds');
        }
        if (task.kind === 'disable' && this.planted) this.end(1, 'Defuser disabled');
        a.use = 0;
        a.task = null;
      }
      return true;
    }
    dropPack(a) {
      // A carrier eliminated while descending leaves the pack on the first solid surface below.
      const below = trace(
        this.layout.solids,
        { x: a.x, y: a.lift + 0.09, z: a.z },
        { x: 0, y: -1, z: 0 },
        10
      );
      return { x: a.x, z: a.z, y: Math.max(0, below.point.y) + 0.18 };
    }
    hurt(v, amount, attacker, method) {
      if (v.hp <= 0 || this.phase === 'end' || this.phase === 'prep') return;
      if (attacker && attacker !== v) attacker.damageDone += Math.min(amount, v.hp);
      v.hp = Math.max(0, v.hp - amount);
      v.alert = attacker;
      v.alertUntil = this.elapsed + 2;
      this.emit('hit', { v, attacker, method });
      if (!v.hp) {
        attacker.kills++;
        if (method === 'Headshot') attacker.headshots++;
        v.release();
        if (v === this.player) this.cameraFeed = null;
        if (!this.planted && v.id === this.carrier) {
          this.dropped = this.dropPack(v);
          this.carrier = -1;
        }
        v.task = null;
        v.use = 0;
        this.emit('kill', { v, attacker, method });
        if (v === this.player) this.spectate();
        this.check();
      }
    }
    spectate(dir = 1) {
      const team = this.units.filter((a) => a.hp > 0 && a.side === this.side);
      this.focus = team[(team.indexOf(this.focus) + dir + team.length) % team.length] || this.player;
    }
    check() {
      if (this.practice || this.phase === 'end') return;
      if (!this.units.some((a) => a.side === 1 && a.hp > 0)) this.end(0, 'Defenders eliminated');
      else if (!this.planted && !this.units.some((a) => !a.side && a.hp > 0))
        this.end(1, 'Attackers eliminated');
    }
    end(side, reason) {
      if (this.phase === 'end') return;
      this.phase = 'end';
      this.winner = side;
      this.reason = reason;
      this.emit('end', { side, reason });
    }
    action() {
      if (this.phase !== 'prep') return;
      this.watching = null;
      this.ai.prepare(30);
      this.scout = null;
      this.player.release();
      this.phase = 'action';
      this.age = 0;
      this.time = 150;
      this.found = true;
      this.emit('scan', {});
      this.notify(this.side ? 'Defend A and B' : 'Plant at A or B, or eliminate all defenders');
    }
    command(code, a = this.player, scout = this.scout) {
      if (this.phase === 'end') return;
      if (
        a === this.player &&
        (this.scout || this.cameraFeed)?.destroyed &&
        ['Digit6', 'KeyE', 'KeyQ', 'Space'].includes(code)
      ) {
        this.chooseDrone(code === 'KeyQ' ? -1 : 1);
        return;
      }
      if (a === this.player && code === 'KeyX' && this.cameraFeed?.fixed && !this.cameraFeed.jammed) {
        this.scan = !this.scan;
        return;
      }
      if (a === this.player && !a.hp && ['KeyQ', 'KeyE', 'Space'].includes(code)) {
        this.cameraFeed = null;
        this.spectate(code === 'KeyQ' ? -1 : 1);
        return;
      }
      if (code === 'KeyZ' && a === this.player) {
        this.pingAt(a, this.pingPoint());
        return;
      }
      if ((code === 'Digit7' || code === 'Digit6') && a === this.player) {
        this.observe(code === 'Digit6');
        return;
      }
      if (this.cameraFeed && a === this.player) {
        if (code === 'KeyG' && a.rover && !this.cameraFeed.jammed) this.useGadget(a);
        if (code === 'Space' && !this.cameraFeed.fixed) this.cameraFeed.jump = true;
        return;
      }
      if (code === 'Enter' && this.phase === 'prep') {
        this.action();
        return;
      }
      if (scout) {
        if (code === 'Space') scout.jump = true;
        return;
      }
      if (!a.hp) {
        if (a === this.player && code === 'Space') this.spectate();
        return;
      }
      if (a.line && code.startsWith('Control')) {
        a.line.inverted = !a.line.inverted;
        return;
      }
      if (code === 'KeyC' && a.line) {
        if (!FL.enterWindow(a) && !a.bot) this.notify('Line up with a second-floor window');
        return;
      }
      if (code === 'KeyC' || code.startsWith('Control')) {
        if (!a.toggle(code === 'KeyC' ? 'crouch' : 'prone')) this.notify('Low clearance');
      }
      if (code === 'KeyB' || code === 'KeyT') {
        FL.toss(this, a, code === 'KeyT');
        return;
      }
      if (['Digit1', 'Digit2', 'Switch'].includes(code)) {
        if (FL.swap(a, code === 'Switch' ? 1 - a.slot : +(code === 'Digit2'))) this.emit('equip', { a });
        return;
      }
      if (code === 'KeyU') FL.activatePower?.(this, a);
      if (code === 'KeyR' && a.reload()) this.emit('reload', { a });
      if (code === 'Space') a.tryVault();
      if (code === 'KeyG') this.useGadget(a);
      if (code === 'Secondary' && a.sensors > 0 && !a.gadgetTime) {
        FL.utility(this, a);
      }
      if (code === 'KeyV' && !a.stun && !a.use && !a.swapDelay) {
        const o = a.origin(),
          d = a.direction(),
          h = trace(this.layout.solids, o, d, 1.65);
        a.stun = 0.44;
        a.reloadTime = 0;
        this.emit('melee', { a });
        let target = null;
        for (const other of this.units) {
          if (other.side === a.side || !other.hp) continue;
          const box = bounds(
            other.x,
            other.line ? other.lift + 0.9 : (other.view.y + other.lift) / 2,
            other.z,
            0.72,
            other.eye + 0.46,
            0.72
          );
          const hit = FL.rayBox(o, d, box);
          if (hit < h.t) {
            target = other;
            h.t = hit;
          }
        }
        if (target) this.hurt(target, 55, a, 'Melee');
        else if (h.box?.breakable) damagePanel(this, h.box, h.point, d, false);
      }
    }
    tickDevices(dt) {
      for (const p of this.pings)
        if (p && p.track != null && p.until > this.elapsed) {
          const t = this.bySlot[p.track];
          if (t?.hp && !t.cloak) {
            p.x = t.x;
            p.z = t.z;
            p.y = t.view.y;
          }
        }
      for (const item of this.items) {
        if (item.motion) {
          if (item.active) FL.tickToss(this, item, dt);
          continue;
        }
        FL.devices?.(this, item, dt);
        if (!item.active || this.elapsed < item.paused) continue;
        if (item.kind === 'sensor' && this.phase !== 'prep' && this.elapsed >= (item.next || 0)) {
          item.next = this.elapsed + 0.4;
          const enemy = this.units.find(
            (a) =>
              a.hp &&
              a.side !== item.owner.side &&
              distance(a, item) < 3.2 &&
              !FL.pick(
                this.layout.solids,
                item,
                FL.vec(item, a.origin()),
                Math.hypot(a.x - item.x, a.view.y - item.y, a.z - item.z)
              )
          );
          if (enemy) {
            this.pingAt(item.owner, enemy);
            item.active = false;
          }
        }
        if (item.kind === 'charge') {
          if (item.panel.gone) {
            item.active = false;
            continue;
          }
          item.jammed = this.jammed(item);
          if (item.jammed) continue;
          item.fuse -= dt;
          if (item.fuse <= 0) {
            item.active = false;
            damagePanel(this, item.panel, item, item.owner.direction(), true, true);
            this.emit('burst', { point: item });
          }
        }
        if (item.kind === 'laser' && this.phase !== 'prep') {
          const o = item.door;
          for (const a of this.units) {
            if (a.side || !a.hp || Math.abs(a.lift - (o.floor || 0)) > 0.6) continue;
            const x = Math.abs(a.x - o.x),
              z = Math.abs(a.z - o.z);
            if ((o.axis === 'x' ? x : z) < o.width / 2 && (o.axis === 'x' ? z : x) < 0.24) {
              item.active = false;
              this.emit('burst', { point: item });
              if (item.effect === 'trip') {
                a.slow = 6;
                FL.markTeam?.(this, item.owner.side, a);
              }
              this.hurt(a, item.effect === 'trip' ? 45 : 78, item.owner, 'Tripwire');
              break;
            }
          }
        }
      }
    }
    moveHuman(a, dt, bob) {
      if (a.hp) {
        a.ads = FL.damp(a.ads, Number(a.keys.has('Aim') && !a.reloadTime && !a.use), 17, dt);
        a.step(dt, bob);
        const task = a.keys.has('KeyF') && !a.reloadTime ? this.interaction(a) : null;
        this.interact(a, task, dt);
        if (a.keys.has('Fire') && !task) FL.shoot(this, a);
        if (a.wave > 0.33 && !a.strideTime && !a.quiet && !a.cloak) {
          this.emit('foot', { a });
          a.strideTime = a.sprinting ? 0.24 : a.mode === 'stand' ? 0.36 : 0.56;
        }
      }
    }
    tick(dt, bob = 65) {
      if (this.phase === 'end') return;
      this.elapsed += dt;
      this.age += dt;
      this.time = Math.max(0, this.time - dt);
      if (!this.time) {
        if (this.phase === 'prep') this.action();
        else return this.end(this.planted ? 0 : 1, this.planted ? 'Site secured' : 'Time expired');
      }
      this.updateFeed(dt);
      if (this.dropped) {
        const runner = this.units.find(
          (u) =>
            !u.side &&
            u.hp &&
            Math.abs(u.lift + 0.18 - this.dropped.y) < 0.85 &&
            distance(u, this.dropped) < 0.95
        );
        if (runner) {
          this.carrier = runner.id;
          this.dropped = null;
          this.emit('scan', {});
        }
      }
      this.changeFeed();
      if (this.scout) this.scout.tick(dt, this);
      const a = this.player;
      for (const u of this.units) if (u.hp) u.tick(dt);
      if (!this.scout && !this.cameraFeed) this.moveHuman(a, dt, bob);
      else if (this.cameraFeed) this.interact(a, null, dt);
      if (this.remoteStep) this.remoteStep(dt, bob);
      if (!this.practice) this.ai.tick(dt);
      this.tickDevices(dt);
      if (!this.focus.hp && this.player.hp === 0) this.spectate();
      if (this.planted && Math.floor(this.time * 2) !== Math.floor((this.time + dt) * 2))
        this.emit('beep', {});
    }
  }
  Object.assign(FL, { Match, Scout });
})();
