'use strict';
(() => {
  const { clamp, distance, bounds, trace, along, damagePanel, reinforce } = FL;
  const site = { x: 1.45, y: 0.68, z: -0.68 };
  const spawns = [
    [-3.8, 10.8, -0.714],
    [1.95, 11.52, 0],
    [-8.1, 11.5, 0],
    [8.5, 11.62, 0.1],
    [12, 8.55, 0.2],
    [-0.86, 2.32, 1.11],
    [2.2, -2, Math.PI],
    [5.12, 2.32, -1.3],
    [0.39, -0.69, 1.52],
    [4.85, -1.61, 0.1],
  ];
  function gate(o) {
    return { x: o.axis === 'x' ? o.center : o.line, z: o.axis === 'x' ? o.line : o.center };
  }
  class Scout extends FL.Motion {
    constructor(layout) {
      super(layout);
      this.r = 0.16;
      this.vy = 0;
      this.y = 0;
      this.z -= 0.93;
      this.grounded = true;
      this.jammed = false;
      this.yaw = 0.025;
      this.pitch = 0.015;
    }
    tick(dt, match) {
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
        } else if (this.y + 0.27 <= b.y0 && next + 0.27 > b.y0) {
          next = b.y0 - 0.27;
          this.vy = 0;
        }
      }
      if (next <= 0) {
        this.grounded = true;
        this.vy = 0;
        next = 0;
      }
      this.y = next;
      this.slide(dt, this.y + 0.27, this.y);
      this.view = { x: this.x, y: this.y + 0.205, z: this.z, roll: -r * 0.032 };
      this.stride += Math.hypot(this.vx, this.vz) * dt * 7;
      const dir = FL.vec(this.view, site);
      const forward = FL.facing(this.yaw, this.pitch);
      const range = Math.hypot(this.x - site.x, this.view.y - site.y, this.z - site.z);
      if (
        !match.found &&
        range < 9 &&
        dir.x * forward.x + dir.z * forward.z + dir.y * forward.y > 0.55 &&
        !FL.pick(this.solids, this.view, dir, range - 0.1)
      ) {
        match.found = true;
        match.notify('Site A located  /  Unit 01');
        match.emit('scan', {});
      }
    }
  }
  class Match {
    constructor(layout, opId, emit = () => {}, practice = false) {
      this.layout = layout;
      this.emit = emit;
      this.practice = practice;
      this.revision = 0;
      this.items = [];
      this.units = [];
      this.site = { ...site };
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
      this.doors = layout.openings
        .filter((o) => ['door', 'open'].includes(o.type))
        .map((o) => ({ ...o, ...gate(o) }));
      this.panels = layout.solids.filter((b) => b.breakable && !b.parent);
      for (let id = 0; id < 10; id++) {
        const human = id === this.side * 5;
        if (practice && !human) continue;
        const side = id < 5 ? 0 : 1;
        const role = human ? opId : side * 3 + (((id % 5) + (this.side === side ? opId : 0)) % 3);
        const u = new FL.Unit(layout, id, role, spawns[practice ? 0 : id], !human);
        if (human) {
          this.player = u;
          this.focus = u;
          u.pitch = -0.032;
        }
        this.units.push(u);
      }
      if (!practice && !this.side) this.scout = new Scout(layout);
      this.ai = new FL.Squad(this);
    }
    get control() {
      return this.scout || this.player;
    }
    get view() {
      return this.scout || this.focus;
    }
    notify(text) {
      this.emit('notice', { text });
    }
    jammed(p) {
      return this.items.some((i) => i.active && i.kind === 'jammer' && distance(i, p) < 3.6);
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
      this.items.push(item);
      this.emit('device', { item });
      return item;
    }
    nearestDoor(a) {
      const d = a.direction();
      return this.doors
        .filter(
          (o) =>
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
        { x: door.x - (door.axis === 'x' ? off : 0), z: door.z - (door.axis === 'z' ? off : 0), y: 0.44 },
        door
      );
    }
    useGadget(a = this.player) {
      if (a.hp <= 0 || this.scout || a.gadgetTime || a.reloadTime || a.use || this.phase === 'end') return;
      if (!a.charges) {
        if (!a.bot) this.notify('No charges left');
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
        if (FL.pick(this.layout.solids, { ...o, y: 0.21 }, dir, 0.96)) {
          p.x = a.x;
          p.z = a.z;
        }
        p.y = 0.2;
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
      if (a.hp <= 0 || this.scout || this.phase === 'end') return null;
      if (a.side === 1) {
        if (this.planted && distance(a, this.site) < 1.65)
          return { kind: 'disable', label: 'Disable defuser', duration: 4 };
        const bag = this.items.find(
          (i) =>
            i.active &&
            i.kind === 'armor' &&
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
      } else if (this.phase === 'action' && !this.planted && this.inSite(a))
        return { kind: 'plant', label: 'Plant defuser', duration: 3.2 };
      return null;
    }
    inSite(a) {
      return distance(a, this.site) < 1.6 && a.x < 2.8 && a.x > -0.65;
    }
    interact(a, task, dt) {
      if (!task) {
        a.task = null;
        a.use = 0;
        return false;
      }
      if (a.task?.kind !== task.kind || a.task?.object !== task.object) {
        a.use = 0;
        if (a.bot && task.kind === 'plant' && a.side === this.side) this.notify('Teammate planting at A');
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
          this.time = 35;
          this.phase = 'linked';
          this.age = 0;
          this.emit('scan', {});
          this.notify('Defuser active  /  35 seconds');
        }
        if (task.kind === 'disable' && this.planted) this.end(1, 'Defuser disabled');
        a.use = 0;
        a.task = null;
      }
      return true;
    }
    hurt(v, amount, attacker, method) {
      if (v.hp <= 0 || this.phase === 'end' || this.phase === 'prep') return;
      v.hp = Math.max(0, v.hp - amount);
      v.alert = attacker;
      v.alertUntil = this.elapsed + 2;
      this.emit('hit', { v, attacker, method });
      if (!v.hp) {
        attacker.kills++;
        v.release();
        v.task = null;
        v.use = 0;
        this.emit('kill', { v, attacker, method });
        if (v === this.player) this.spectate();
        this.check();
      }
    }
    spectate() {
      const team = this.units.filter((a) => a.hp > 0 && a.side === this.side);
      this.focus = team[(team.indexOf(this.focus) + 1) % team.length] || this.player;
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
      this.ai.prepare(30);
      this.scout = null;
      this.player.release();
      this.phase = 'action';
      this.age = 0;
      this.time = 150;
      this.found = true;
      this.emit('scan', {});
      this.notify(this.side ? 'Defend site A' : 'Plant at A or eliminate all defenders');
    }
    command(code) {
      if (this.phase === 'end') return;
      if (code === 'Enter' && this.phase === 'prep') {
        this.action();
        return;
      }
      if (this.scout) {
        if (code === 'Space') this.scout.jump = true;
        return;
      }
      const a = this.player;
      if (!a.hp) {
        if (code === 'Space') this.spectate();
        return;
      }
      if (code === 'KeyC' || code.startsWith('Control')) {
        if (!a.toggle(code === 'KeyC' ? 'crouch' : 'prone')) this.notify('Low clearance');
      }
      if (code === 'KeyR' && a.reload()) this.emit('reload', { a });
      if (code === 'KeyG') this.useGadget();
      if (code === 'KeyV') {
        const o = a.origin(),
          d = a.direction(),
          b = FL.pick(this.layout.solids, o, d, 2.15);
        if (
          !a.stun &&
          b?.breakable &&
          (this.practice || b.kind === 'boards') &&
          damagePanel(this, b, o, d, true)
        ) {
          a.stun = 0.37;
          this.emit('swing', { a });
        } else if (!a.stun) this.notify('Move closer to a wooden barricade');
      }
    }
    tickDevices(dt) {
      for (const item of this.items) {
        if (!item.active) continue;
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
            if (a.side || !a.hp) continue;
            const x = Math.abs(a.x - o.x),
              z = Math.abs(a.z - o.z);
            if ((o.axis === 'x' ? x : z) < o.width / 2 && (o.axis === 'x' ? z : x) < 0.24) {
              item.active = false;
              this.emit('burst', { point: item });
              this.hurt(a, 78, item.owner, 'Tripwire');
              break;
            }
          }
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
      if (this.scout) this.scout.tick(dt, this);
      const a = this.player;
      for (const u of this.units) if (u.hp) u.tick(dt);
      if (!this.scout && a.hp) {
        a.ads = FL.damp(a.ads, Number(a.keys.has('Aim') && !a.reloadTime && !a.use), 17, dt);
        a.step(dt, bob);
        const task = a.keys.has('KeyF') && !a.reloadTime ? this.interaction(a) : null;
        this.interact(a, task, dt);
        if (a.keys.has('Fire') && !task) FL.shoot(this, a);
        if (a.wave > 0.33 && !a.strideTime) {
          this.emit('foot', { a });
          a.strideTime = a.sprinting ? 0.24 : a.mode === 'stand' ? 0.36 : 0.56;
        }
      }
      if (!this.practice) this.ai.tick(dt);
      this.tickDevices(dt);
      if (!this.focus.hp && this.player.hp === 0) this.spectate();
      if (this.planted && Math.floor(this.time * 2) !== Math.floor((this.time + dt) * 2))
        this.emit('beep', {});
    }
  }
  Object.assign(FL, { Match, Scout });
})();
