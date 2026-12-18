'use strict';
(() => {
  const xyz = (p) => p && [p.x, p.y, p.z];
  const point = (v) => v && { x: v[0], y: v[1], z: v[2] };
  const fields =
    'x z yaw pitch eye lean wave stride ads fovLift vx vz mode sprinting hp maxHp kills armored charges plates ammo reserve reloadTime gadgetTime use kx ky kick flash bot sensors quiet guard thermal cloak boost focusTime dazzle slow slot flashes cams swapDelay lift line damageDone headshots drones powerTime flip'.split(
      ' '
    );
  const events = new Set([
    'shot',
    'launch',
    'burst',
    'hit',
    'kill',
    'swing',
    'melee',
    'equip',
    'reload',
    'foot',
    'decal',
    'scan',
    'beep',
  ]);
  const commands = new Set([
    'Digit1',
    'Digit2',
    'Switch',
    'KeyB',
    'KeyU',
    'KeyT',
    'Secondary',
    'KeyG',
    'KeyR',
    'KeyC',
    'ControlLeft',
    'ControlRight',
    'KeyV',
    'Space',
    'Fire',
  ]);
  const smooth = ['lift', 'flip', 'x', 'z', 'pitch', 'eye', 'lean', 'wave', 'stride', 'ads', 'fovLift'];
  // Keep dynamic references (scene objects, collision meshes, navigation and audio) out of packets.
  class OnlineRound extends FL.Match {
    constructor(layout, room, slot, emit = () => {}) {
      super(layout, room.roster[room.host], undefined, false, room);
      this.online = true;
      this.guest = slot !== room.host;
      this.local = slot;
      this.host = room.host;
      this.scouts = [];
      this.actions = [];
      this.counter = 0;
      this.changes = [];
      this.history = [];
      this.serial = 0;
      this.ack = Array(10).fill(0);
      this.lastInput = Array(10).fill(0);
      this.lastSeq = 0;
      this.lastEvent = 0;
      this.applied = 0;
      this.recipient = null;
      this.aimTargets = new Map();
      for (const a of this.units) {
        const role = room.roster[a.id];
        if (role === null) continue;
        a.bot = false;
        a.op = FL.roster[role];
        a.pitch = -0.032;
        a.name = a.op.name + ' P' + (a.id + 1);
        a.charges = a.op.charges;
        a.ammo = a.op.mag;
        a.reserve = a.ammo * 5;
        FL.equipKit(a, room.kits?.[a.id] || 0);
        FL.placeSpawn(a, room.entries?.[a.id] || 0, this);
        if (!a.side) {
          const d = this.makeScout(a, true);
          d.x = a.x;
          d.z = a.z - 0.93;
          d.yaw = a.yaw;
          d.view = { x: d.x, y: FL.scoutSize.eye, z: d.z, roll: 0 };
          this.scouts[a.id] = d;
        }
      }
      this.carrier = this.units.find((u) => !u.bot && !u.side)?.id ?? 1;
      this.player = this.focus = this.bySlot[slot];
      this.side = this.player.side;
      this.scout = this.scouts[slot] || null;
      this.found = !!this.side;
      this.scanned = false;

      this.emit = (name, data) => {
        if (!this.guest) {
          if (name === 'panel' || name === 'metal')
            this.changes.push([
              this.panels.indexOf(data.panel),
              name === 'metal' ? -2 : data.whole ? -1 : data.panel.grid.indexOf(data.cell),
            ]);
          if (events.has(name))
            this.record([
              name,
              data.a?.id,
              xyz(data.o),
              xyz(data.end),
              xyz(data.point),
              xyz(data.normal),
              data.box?.id,
              data.attacker?.id,
              data.v?.id,
              data.method,
            ]);
          if (name === 'notice' && this.recipient !== null) {
            this.record(['notice', this.recipient, String(data.text)]);
            return;
          }
        }
        emit(name, data);
      };
    }
    record(event) {
      this.history.push([++this.serial, ...event]);
      if (this.history.length > 24) this.history.shift();
    }
    action() {
      if (this.phase !== 'prep') return;
      super.action();
      this.scouts = [];
      for (const a of this.units) if (!a.bot) a.release();
    }
    command(code, a = this.player, scout = this.scout) {
      if (!this.guest) return super.command(code, a, scout);
      if (
        (this.scout || this.cameraFeed)?.destroyed ||
        code === 'KeyX' ||
        (!a.hp && ['KeyQ', 'KeyE', 'Space'].includes(code))
      )
        return super.command(code, a, scout);
      if (code === 'KeyZ') {
        this.pendingPing = this.pingPoint();
        return;
      }
      if (
        code === 'Space' &&
        this.cameraFeed &&
        !this.cameraFeed.fixed &&
        !a.rover &&
        this.actions.length < 16
      )
        this.actions.push([++this.counter, code]);
      if (
        code === 'KeyG' &&
        ['blast', 'hack', 'shock'].includes(a.op.skill) &&
        !scout &&
        a.hp &&
        a.charges &&
        !a.gadgetTime
      ) {
        if (!a.rover) {
          a.rover = {};
          this.fieldDrone = null;
          this.observe(false);
        }
      } else if (code === 'Digit7' || code === 'Digit6' || this.cameraFeed)
        return super.command(code, a, scout);
      if (!a.hp) {
        if (code === 'Space') this.spectate();
        return;
      }
      if (!commands.has(code) || this.actions.length >= 16) return;
      if (scout && code !== 'Space') return;
      if (scout) scout.jump = true;
      else if (code === 'Space') a.tryVault();
      this.actions.push([++this.counter, code]);
    }
    controls() {
      const field = !!(this.cameraFeed && !this.cameraFeed.fixed && !this.player.rover);
      const d = this.scout || ((field || this.player.rover) && this.cameraFeed) || this.player;
      return {
        round: this.series?.n || 1,
        next: this.nextPicks?.[this.identity],
        keys: [...d.keys],
        yaw: d.yaw,
        pitch: d.pitch,
        sx: d.stickX,
        sz: d.stickZ,
        drone: !!this.scout,
        field,
        drive: !!(this.cameraFeed && this.player.rover),
        actions: this.actions,
        ping: this.pendingPing,
      };
    }
    disconnect(a) {
      if (!a.hp) return;
      a.hp = 0;
      a.release();
      a.task = null;
      a.use = 0;
      delete this.scouts[a.id];
      if (this.carrier === a.id && !this.planted) {
        if (this.phase === 'prep') this.carrier = this.units.find((b) => !b.side && b.hp)?.id ?? -1;
        else {
          this.carrier = -1;
          this.dropped = this.dropPack(a);
        }
      }
      if (!this.units.some((u) => u.side === a.side && u.hp)) this.forfeit = true;
      this.notify(a.name + ' disconnected');
      this.check();
    }
    receive(inputs) {
      if (this.guest || this.phase === 'end') return;
      for (const [slot, seq, age, data] of inputs) {
        const a = this.bySlot[slot],
          scout = this.scouts[slot];
        const field =
          a && !a.side && !scout && !a.rover && data?.field && this.phase !== 'prep'
            ? (this.fieldScouts[slot] ??= this.makeScout(a))
            : null;
        const control = scout || field || (a?.rover && data?.drive ? a.rover : a);
        if (!a || a.bot || a === this.player || !a.hp) continue;
        if (age > 12000) {
          this.disconnect(a);
          continue;
        }
        if (age > 650) {
          control.release();
          continue;
        }
        if (!data || seq <= this.lastInput[slot]) continue;
        this.lastInput[slot] = seq;
        if (data.ping) this.pingAt(a, data.ping);
        if (data.drone !== !!scout) continue;
        a.driving = !!data.drive;
        a.inField = !!field;
        if (control !== a) a.release();
        else a.rover?.release?.();
        control.keys = new Set(data.keys);
        control.stickX = data.sx;
        control.stickZ = data.sz;
        control.yaw = data.yaw;
        control.pitch = data.pitch;
        this.recipient = slot;
        for (const [id, code] of data.actions) {
          if (id <= this.ack[slot] || !commands.has(code)) continue;
          this.ack[slot] = id;
          if (code === 'Fire') {
            if (!scout && !data.drive && !field) FL.shoot(this, a);
          } else super.command(code, a, scout || field || null);
        }
        this.recipient = null;
      }
    }
    remoteStep(dt, bob) {
      for (const a of this.units) {
        if (a.bot || a === this.player || !a.hp) continue;
        this.recipient = a.id;
        if (this.scouts[a.id]) this.scouts[a.id].tick(dt, this);
        else if (a.inField && this.fieldScouts[a.id]) this.fieldScouts[a.id].tick(dt, this);
        else if (a.driving && a.rover?.keys) {
          a.rover.tick(dt, this);
        } else this.moveHuman(a, dt, bob);
        this.recipient = null;
      }
    }
    snapshot() {
      const units = this.bySlot.map(
        (a) =>
          a && [
            fields.map((k) => a[k]),
            [...xyz(a.view), a.view.roll],
            a.task && [a.task.label, a.task.duration],
            !!a.rover,
          ]
      );
      const items = this.items.map((i) => [
        i.kind,
        i.owner.id,
        xyz(i),
        this.doors.indexOf(i.door),
        this.panels.indexOf(i.panel),
        i.active,
        i.fuse,
        i.jammed,
        i.used,
        i.paused,
        i.door?.axis,
        i.door?.width,
        i.yaw,
        i.tilt,
      ]);
      const drones = this.rollers().map(
        (d) => d && [d.x, d.y, d.z, d.vx, d.vy, d.vz, d.jammed, d.grounded, d.yaw, d.pitch, d.destroyed]
      );
      const { phase, time, elapsed, planted, scanned, winner, reason, changes, history, ack } = this;
      return {
        series: this.series,
        phase,
        time,
        elapsed,
        planted,
        scanned,
        winner,
        reason,
        units,
        drones,
        items,
        changes,
        history,
        ack,
        site: this.sites.indexOf(this.site),
        carrier: this.carrier,
        dropped: this.dropped,
        pings: this.pings,
      };
    }
    applyWall([id, index]) {
      const b = this.panels[id];
      if (!b || b.gone) return;
      if (index === -2) {
        FL.reinforce(this, b, true);
        return;
      }
      const d = b.axis === 'x' ? { x: 0, y: 0, z: -1 } : { x: 1, y: 0, z: 0 };
      if (index === -1) {
        FL.damagePanel(this, b, b, d, true, true);
        return;
      }
      const cols = b.kind === 'boards' ? 4 : 6,
        rows = cols === 4 ? 9 : Math.ceil(b.h / 0.38);
      if (index < 0 || index >= cols * rows || b.metal || (b.grid && !b.grid[index]?.active)) return;
      const t = ((index % cols) + 0.5) / cols;
      const p = {
        x: b.axis === 'x' ? b.x0 + b.w * t : b.x,
        y: b.y0 + ((Math.floor(index / cols) + 0.5) * b.h) / rows,
        z: b.axis === 'z' ? b.z0 + b.d * t : b.z,
      };
      FL.damagePanel(this, b.grid?.[index] || b, p, d);
    }
    replay([id, name, i, o, end, p, n, box, attacker, v, method]) {
      if (id <= this.lastEvent) return;
      this.lastEvent = id;
      if (name === 'notice') {
        if (i === this.local) this.notify(String(o).slice(0, 90));
        return;
      }
      if (!events.has(name)) return;
      const a = this.bySlot[i];
      if (name === 'shot' && a) {
        a.kick = 1;
        a.flash = 0.055;
      }
      this.emit(name, {
        a,
        o: point(o),
        end: point(end),
        point: point(p),
        normal: point(n),
        box: this.layout.solids[box],
        attacker: this.bySlot[attacker],
        v: this.bySlot[v],
        method: String(method || '').slice(0, 32),
      });
    }
    reconcile(a, data, lag) {
      // Predict short movement between host frames, then pull drift back through movement collision.
      const x = data.x + data.vx * lag,
        z = data.z + data.vz * lag;
      const delta = Math.hypot(a.x - x, a.z - z);
      if (delta > 1.6) {
        a.x = data.x;
        a.z = data.z;
        a.vx = data.vx;
        a.vz = data.vz;
        a.correction = null;
      } else a.correction = { x: (x - a.x) * 0.42, z: (z - a.z) * 0.42 };
    }
    sync(frame, seq, lag = 0.1) {
      if (!this.guest || !frame || seq <= this.lastSeq || this.phase === 'end') return;
      const first = !this.lastSeq,
        before = this.phase;
      this.lastSeq = seq;
      const f = frame;
      if (f.series) this.series = f.series;
      this.site = this.sites[f.site];
      this.carrier = f.carrier;
      this.dropped = f.dropped;
      this.pings = f.pings;
      this.phase = f.phase;
      this.time = f.time;
      this.elapsed = f.elapsed;
      this.planted = f.planted;
      this.scanned = f.scanned;
      this.found = !!this.side || f.scanned || f.phase !== 'prep';
      if (before === 'prep' && this.phase !== 'prep') {
        this.scout = null;
        this.scouts = [];
        this.player.release();
        this.actions = [];
        this.notify(this.side ? 'Defend A and B' : 'Plant at A or B, or eliminate all defenders');
      }
      this.actions = this.actions.filter(([id]) => id > f.ack[this.local]);
      while (this.applied < f.changes.length) this.applyWall(f.changes[this.applied++]);
      for (let i = 0; i < f.items.length; i++) {
        const [kind, owner, pos, door, panel, active, fuse, jammed, used, paused, axis, width, yaw, tilt] =
          f.items[i];
        const item =
          this.items[i] ||
          this.place(
            this.bySlot[owner],
            kind,
            point(pos),
            this.doors[door] || (axis ? { axis, width } : null),
            this.panels[panel]
          );
        Object.assign(item, point(pos), {
          active,
          fuse,
          jammed,
          used,
          paused,
          yaw,
          tilt,
          owner: this.bySlot[owner],
        });
        if (item.block) item.block.active = active;
      }
      for (const a of this.units) {
        const [values, view, task, rover] = f.units[a.id];
        const target = Object.fromEntries(fields.map((k, j) => [k, values[j]]));
        if (a.slot !== target.slot) FL.swap(a, target.slot, true);
        target.view = { ...point(view), roll: view[3] };
        a.task = task ? { label: String(task[0]), duration: task[1] } : null;
        if (a === this.player) {
          if (!rover && a.rover && !this.actions.some((e) => e[1] === 'KeyG')) {
            a.rover = null;
            this.cameraFeed = this.fieldDrone = null;
          }
          if (target.bot) throw Error('Your seat went offline.');
          if (!FL.profiles[target.mode]) throw Error('Invalid stance');
          for (const key of fields)
            if (
              ![
                'x',
                'z',
                'yaw',
                'pitch',
                'vx',
                'vz',
                'wave',
                'stride',
                'eye',
                'ads',
                'lean',
                'fovLift',
              ].includes(key)
            )
              a[key] = target[key];
          if (!this.scout && !a.vault) {
            if (target.line) {
              a.latched = a.keys.has('Space');
              a.x = target.x;
              a.z = target.z;
              a.correction = null;
            } else this.reconcile(a, target, lag);
          }
        } else {
          if (first) Object.assign(a, target);
          else {
            for (const key of fields) if (!smooth.includes(key) && key !== 'yaw') a[key] = target[key];
            this.aimTargets.set(a, target);
          }
        }
      }
      for (const [slot, row] of f.drones.entries()) {
        if (!row || !this.bySlot[slot]) continue;
        const [x, y, z, vx, vy, vz, jammed, grounded, yaw, pitch, destroyed] = row;
        const d = (this.rollers()[slot] ??= this.makeScout(this.bySlot[slot], this.phase === 'prep'));
        Object.assign(d, { jammed, destroyed });
        if (slot === this.local) {
          if (Math.abs(y - d.y) > 0.65 || jammed) {
            Object.assign(d, { y, vy, grounded });
          }
          this.reconcile(d, { x, z, vx, vz }, lag);
        } else {
          Object.assign(d, {
            x,
            y,
            z,
            vx,
            vy,
            vz,
            yaw,
            pitch,
            grounded,
            view: { x, y: y + FL.scoutSize.eye, z, roll: 0 },
          });
        }
      }
      this.changeFeed();
      if (!this.player.hp && !this.cameraFeed?.fixed) this.cameraFeed = null;
      if (!this.focus.hp) this.spectate();
      for (const event of f.history) this.replay(event);
      if (this.phase === 'end') {
        this.winner = f.winner;
        this.reason = String(f.reason);
        this.emit('end', { side: this.winner, reason: this.reason });
      }
    }
    tick(dt, bob = 65) {
      if (!this.guest) return super.tick(dt, bob);
      if (this.phase === 'end') return;
      this.time = Math.max(0, this.time - dt);
      this.elapsed += dt;
      this.updateFeed(dt);
      const a = this.scout || this.player,
        c = a.correction;
      if (c) {
        const k = 1 - Math.exp(-19 * dt);
        a.x += c.x * k;
        a.z += c.z * k;
        c.x *= 1 - k;
        c.z *= 1 - k;
      }
      if (this.scout) this.scout.tick(dt, this);
      else if (a.hp) {
        a.tick(dt);
        a.ads = FL.damp(a.ads, Number(a.keys.has('Aim') && !a.reloadTime && !a.use), 17, dt);
        a.step(dt, bob);
      }
      for (const [other, t] of this.aimTargets) {
        for (const k of smooth) other[k] = FL.damp(other[k], t[k], 22, dt);
        const diff = t.yaw - other.yaw;
        other.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-24 * dt));
        for (const key of ['x', 'y', 'z', 'roll'])
          other.view[key] = FL.damp(other.view[key], t.view[key], 22, dt);
      }
    }
  }
  FL.OnlineRound = OnlineRound;
})();
