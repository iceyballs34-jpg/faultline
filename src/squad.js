'use strict';
(() => {
  const { vec, clamp, distance, pick, damagePanel } = FL;
  const width = 113,
    height = 89,
    count = width * height;
  const cell = (i) => ({ x: (i % width) * 0.5 - 28, z: Math.floor(i / width) * 0.5 - 22 });
  const clear = (a, b, solids) =>
    !pick(solids, a, vec(a, b), Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) - 0.04);

  // A 50 cm navigation lattice is expanded with the bot's collision radius.
  // Each ordered path is discarded when a breach changes connectivity.
  class Navigation {
    constructor(match, drone = false) {
      this.drone = drone;
      this.m = match;
      this.version = -1;
      this.open = new Uint8Array(count);
    }
    rebuild() {
      this.version = this.m.revision;
      this.open.fill(1);
      for (const b of this.m.layout.solids) {
        if (!b.active || b.y0 >= (this.drone ? FL.scoutSize.height : 1.83)) continue;
        const pad = this.drone ? 0.13 : 0.34;
        const left = Math.max(0, Math.ceil((b.x0 + 28 - pad) * 2)),
          right = Math.min(width - 1, Math.floor((b.x1 + 28 + pad) * 2));
        for (
          let j = Math.max(0, Math.ceil((b.z0 + 22 - pad) * 2));
          j <= Math.min(height - 1, Math.floor((b.z1 + 22 + pad) * 2));
          j++
        )
          for (let i = left; i <= right; i++) this.open[j * width + i] = 0;
      }
    }
    nearest(p) {
      let best = -1,
        score = Infinity;
      const cx = Math.round((p.x + 28) * 2),
        cz = Math.round((p.z + 22) * 2);
      for (let j = Math.max(0, cz - 6); j <= Math.min(height - 1, cz + 6); j++)
        for (let i = Math.max(0, cx - 6); i <= Math.min(width - 1, cx + 6); i++) {
          const id = j * width + i;
          if (!this.open[id]) continue;
          const d = distance(cell(id), p);
          if (d < score) {
            best = id;
            score = d;
          }
        }
      return best;
    }
    path(start, goal) {
      if (this.version !== this.m.revision) this.rebuild();
      const source = this.nearest(start),
        target = this.nearest(goal);
      if (source < 0 || target < 0) return [];
      const queue = new Int16Array(count),
        parent = new Int16Array(count).fill(-1);
      let head = 0,
        tail = 1;
      queue[0] = source;
      parent[source] = source;
      while (head < tail && parent[target] < 0) {
        const p = queue[head++];
        for (const step of [width, -width, 1, -1, width + 1, width - 1, -width + 1, -width - 1]) {
          const n = p + step;
          if (!this.open[n] || parent[n] !== -1) continue;
          if (Math.abs(step) > 1 && Math.abs(step) !== width) {
            const v = Math.sign(step) * width;
            if (!this.open[p + v] || !this.open[p + step - v]) continue;
          }
          queue[tail++] = n;
          parent[n] = p;
        }
      }
      if (parent[target] < 0) return [];
      const route = [];
      for (let p = target; p !== source; p = parent[p]) route.push(cell(p));
      route.reverse();
      return route;
    }
  }

  class Squad {
    constructor(m) {
      this.m = m;
      this.nav = new Navigation(m);
      this.micro = new Navigation(m, true);
      this.contact = [null, null];
      this.bots = m.units.filter((a) => a.bot);
      this.prepared = new Set();
      for (const a of this.bots) {
        a.scanAt = 0;
        a.path = [];
        a.target = null;
        a.patrol = 0;
        a.version = -1;
        a.coverAt = 0;
        a.delay = [0, 0.7, 1.3, 2, 3.2][a.id % 5];
        a.pauseUntil = 0;
        a.volley = 0;
        a.prefersLeft = a.id % 2 === 0;
        a.drive = a.id === 1 || a.id === 2;
        a.turnRate = 4.1 + (a.id % 3) * 0.58;
        a.strideTime = 0.5;
      }
      this.patrolPoints = [
        [1.23, -1.8],
        [1.62, 2.72],
        [-0.93, -2.32],
        [6.74, 1.37],
        [3.91, -2.1],
        [0.3, -4.45],
        [-3.1, -1.82],
        [9.4, 2.1],
        [-4.6, 2.7],
        [-7.5, -5.68],
        [9.2, -5.6],
      ];
      this.attackPaths = [
        [
          [-3.45, 3.8],
          [-3.26, -1.84],
        ],
        [
          [2.02, 5.53],
          [2.02, 2.82],
        ],
        [
          [-4.65, 5.15],
          [-3.55, -2.15],
        ],
        [
          [8.99, 4.6],
          [8.96, 2.05],
          [6.27, 1.98],
        ],
        [
          [9.55, 3.42],
          [9.36, -4.64],
          [0.23, -4.64],
        ],
      ];
      if (m.layout.estate) {
        const { w, d } = m.layout;
        this.attackPaths = [
          [
            [-w - 1.4, d + 1.4],
            [-w - 1.4, 0],
            [-w + 1.2, 0],
          ],
          [
            [w + 1.3, d * 0.57],
            [w - 1.2, d * 0.57],
          ],
          [
            [-w - 1.2, 0],
            [-w + 1.2, 0],
          ],
          [
            [w + 1.1, d + 1],
            [w + 1.1, d * 0.57],
            [w - 1.2, d * 0.57],
          ],
          [
            [-w - 2, -d - 1.3],
            [0, -d - 1.3],
          ],
        ];
      }
      this.covers = [];
      for (const b of m.layout.solids.filter(
        (b) => b.kind === 'case' || (b.kind === 'yard' && b.y0 < 0.1) || (b.kind === 'wall' && b.h < 6)
      )) {
        for (const s of [-1, 1]) {
          this.covers.push(
            { x: b.x0 - 0.5, z: b.z + s * b.d * 0.45 },
            { x: b.x1 + 0.5, z: b.z + s * b.d * 0.45 },
            { x: b.x + s * b.w * 0.45, z: b.z0 - 0.5 },
            { x: b.x + s * b.w * 0.45, z: b.z1 + 0.5 }
          );
        }
      }
    }
    prepare(t) {
      const m = this.m;
      const job = (id, when, doIt) => {
        if (t >= when && !this.prepared.has(id)) {
          this.prepared.add(id);
          doIt();
        }
      };
      const specialist = (id) => this.bots.find((a) => a.op.id === id);
      job(1, 2, () => {
        const a = specialist(5);
        if (a) {
          m.place(a, 'armor', { x: 1.24, z: 0.32, y: 0.2 });
          a.charges--;
        }
      });
      job(2, 5, () => {
        const a = specialist(3);
        if (a) {
          m.place(a, 'jammer', { x: 5.4, z: -0.52, y: 0.19 });
          a.charges--;
        }
      });
      job(3, 8, () => {
        const a = specialist(4),
          door = m.doors.find((o) => o.x === 7.8) || m.doors[0];
        if (a && door && !m.items.some((i) => i.door === door)) {
          m.setLaser(a, door);
          a.charges--;
        }
      });
      job(4, 12, () => {
        const b =
            m.panels.find((p) => p.x === 7.8 && p.kind === 'drywall') ||
            m.panels.find((p) => p.kind === 'drywall'),
          a = this.bots.find((a) => a.side && a.plates);
        if (a && FL.reinforce(m, b)) a.plates--;
      });
      job(5, 21, () => {
        const b =
            m.panels.find((p) => p.z === -3.5 && p.kind === 'drywall') ||
            m.panels.find((p) => p.kind === 'drywall' && !p.metal),
          a = this.bots.find((a) => a.side && a.plates);
        if (a && FL.reinforce(m, b)) a.plates--;
      });
    }
    turn(a, yaw, pitch, dt) {
      const delta = Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw));
      a.yaw += clamp(delta * (1 - Math.exp(-16 * dt)), -a.turnRate * dt, a.turnRate * dt);
      a.pitch = FL.damp(a.pitch, pitch, 15, dt);
      return Math.abs(delta) < 0.085 && Math.abs(pitch - a.pitch) < 0.078;
    }
    upperRoute(a, dt) {
      const m = this.m;
      if (!m.layout.estate || a.id !== 3 || a.upperDone || a.id === m.carrier) return false;
      const d = m.layout.d;
      if ((m.planted || m.age > 19) && !a.line && !a.lift) {
        a.upperDone = true;
        return false;
      }
      if (!a.upperStage) {
        if (distance(a, { x: 0, z: d + 0.78 }) > 0.32) {
          this.move(a, { x: 0, z: d + 0.78 }, dt, 3.38);
          return true;
        }
        a.upperStage = 1;
        a.release();
      }
      if (a.upperStage === 1) {
        this.turn(a, 0, 0.02, dt);
        a.keys.add('Space');
        if (a.line) a.keys.add('KeyW');
        if (a.lift >= 4.12 && FL.enterWindow(a)) {
          a.release();
          a.upperStage = 2;
          a.version = -1;
        } else a.step(dt);
        if (!a.line && m.age > 21) {
          a.upperDone = true;
          a.release();
        }
        return true;
      }
      // Hold the stairwell briefly, then follow the opening down to the main floor.
      const path = [
        [0.34, d - 1.54],
        [0.34, -4.98],
        [-1.5, -4.92],
        [-1.5, 4.07],
      ];
      const [x, z] = path[a.upperStage - 2],
        dist = distance(a, { x, z });
      if (dist < 0.19) {
        if (a.upperStage === 4 && !m.planted) {
          a.checkUntil ??= m.elapsed + 2.2;
          if (m.elapsed < a.checkUntil) {
            this.turn(a, Math.PI, -0.38, dt);
            a.release();
            a.step(dt);
            return true;
          }
        }
        a.upperStage++;
        if (a.upperStage >= 6) {
          a.upperDone = true;
          a.patrol = 4;
        }
      }
      const angle = Math.atan2(a.x - x, a.z - z);
      this.turn(a, angle, 0, dt);
      a.stickX = -Math.sin(angle - a.yaw) * 0.76;
      a.stickZ = Math.cos(angle - a.yaw) * 0.76;
      a.step(dt);
      if (m.age > 35 && a.lift < 0.1) {
        a.upperDone = true;
        a.release();
      }
      return true;
    }
    scoutRoute(a, dt) {
      const m = this.m,
        d = m.scouts[a.id];
      if (!d || d.destroyed) return;
      if (!d.route || d.pathAt <= m.elapsed) {
        const focus = m.sites[(a.id + Math.floor(m.age / 11)) % 2];
        d.route = this.micro.path(d, focus);
        d.pathAt = m.elapsed + 2.5;
      }
      while (d.route.length && distance(d, d.route[0]) < 0.19) d.route.shift();
      const goal = d.route[0];
      if (goal) {
        const yaw = Math.atan2(d.x - goal.x, d.z - goal.z);
        this.turn(a, yaw, 0.08, dt);
        d.yaw = a.yaw;
        d.pitch = 0.11;
        d.stickZ = Math.cos(yaw - d.yaw) * 0.63;
        d.stickX = -Math.sin(yaw - d.yaw) * 0.63;
      } else {
        d.stickZ = d.stickX = 0;
        d.yaw += dt * 0.8;
      }
      d.tick(dt, m);
    }
    searchDrone(a, dt) {
      const m = this.m,
        eye = a.origin();
      if (!a.searchAt || m.elapsed > a.searchAt) {
        a.searchAt = m.elapsed + 0.25;
        const last = a.spy;
        a.spy = m
          .rollers()
          .find(
            (d) =>
              d &&
              !d.destroyed &&
              distance(a, d) < 6.5 &&
              (d.x - a.x) * -Math.sin(a.yaw) + (d.z - a.z) * -Math.cos(a.yaw) > 0 &&
              clear(eye, d.view, m.layout.solids)
          );
        if (last !== a.spy) a.spotAt = m.elapsed + 0.7 + Math.random() * 0.65;
      }
      const d = a.spy;
      if (!d || d.destroyed || !clear(eye, d.view, m.layout.solids)) return false;
      const dir = vec(eye, d.view);
      if (this.turn(a, Math.atan2(-dir.x, -dir.z), Math.asin(dir.y), dt) && m.elapsed > a.spotAt)
        FL.shoot(m, a, dir);
      this.move(a, null, dt, 0, false);
      return true;
    }
    spot(a) {
      const m = this.m;
      const origin = a.origin(),
        forward = FL.facing(a.yaw);
      let best = null,
        score = 24;
      for (const e of m.units) {
        if (!e.hp || e.side === a.side) continue;
        if (FL.obscured?.(m, origin, e.view)) continue;
        const range = distance(e, a);
        if (range > score) continue;
        if (
          range > 4 &&
          (e.x - a.x) * forward.x + (e.z - a.z) * forward.z < -0.12 * range &&
          (a.alertUntil || 0) < m.elapsed &&
          e.flash <= 0
        )
          continue;
        const eye = e.origin();
        if (
          clear(origin, eye, m.layout.solids) ||
          clear(
            origin,
            e.line ? { x: e.x, y: e.lift + 0.9, z: e.z } : { ...eye, y: e.lift + (eye.y - e.lift) * 0.73 },
            m.layout.solids
          )
        ) {
          best = e;
          score = range;
        }
      }
      if (best !== a.target) {
        a.target = best;
        a.respond = m.elapsed + 0.37 + Math.random() * 0.37;
        a.volley = 0;
      }
      if (best) {
        a.memory = { x: best.x, z: best.z };
        a.track = m.elapsed + 2.1;
        this.contact[a.side] = { ...a.memory, until: m.elapsed + 2.3 };
      }
    }
    cover(a, enemy) {
      const origin = enemy.origin();
      let best = null,
        score = 4.4;
      for (const p of this.covers) {
        const d = distance(a, p);
        if (d < 0.65 || d > score || !this.nav.open[this.nav.nearest(p)]) continue;
        if (
          !clear(origin, { ...p, y: 1.28 }, this.m.layout.solids) &&
          clear(a.origin(), { ...p, y: 1.5 }, this.m.layout.solids)
        ) {
          best = p;
          score = d;
        }
      }
      return best;
    }
    move(a, p, dt, speed = 2.12, face = true) {
      const m = this.m;
      a.keys.clear();
      a.stickX = 0;
      a.stickZ = 0;
      if (p && distance(a, p) > 0.22) {
        if (
          a.version !== m.revision ||
          !a.dest ||
          distance(a.dest, p) > 0.54 ||
          !a.path.length ||
          a.repath < m.elapsed
        ) {
          a.path = this.nav.path(a, p);
          a.dest = { ...p };
          a.repath = m.elapsed + 2.25;
          a.version = m.revision;
        }
        while (a.path.length && distance(a, a.path[0]) < 0.16) a.path.shift();
        // Look through adjacent cells only when the operator's shoulders fit.
        for (let j = Math.min(3, a.path.length - 1); j > 0; j--) {
          const to = { ...a.path[j], y: 1 },
            from = { x: a.x, z: a.z, y: 1 },
            direction = vec(from, to),
            length = distance(a, to);
          if (
            !m.layout.solids.some(
              (b) => b.active && b.y0 < 1.83 && b.y1 > 0 && FL.rayBox(from, direction, b, 0.33) < length
            )
          ) {
            a.path.splice(0, j);
            break;
          }
        }
        const next = a.path[0] || p;
        let dx = next.x - a.x,
          dz = next.z - a.z;
        for (const ally of m.units) {
          if (ally === a || ally.hp <= 0 || ally.side !== a.side) continue;
          const dist = distance(a, ally);
          if (dist < 0.61 && dist > 0.001) {
            dx += ((a.x - ally.x) * (0.61 - dist) * 0.52) / dist;
            dz += ((a.z - ally.z) * (0.61 - dist) * 0.52) / dist;
          }
        }
        const angle = Math.atan2(-dx, -dz);
        if (face) {
          this.turn(a, angle, 0, dt);
        }
        a.stickZ = (Math.cos(angle - a.yaw) * speed) / 3.6;
        a.stickX = (-Math.sin(angle - a.yaw) * speed) / 3.6;
      }
      const alert = !!a.target && !a.reloadTime;
      if (alert && a.peekUntil > m.elapsed) a.keys.add(a.prefersLeft ? 'KeyQ' : 'KeyE');
      if (alert && (!p || a.reloadTime) && m.elapsed > a.respond + 0.42) a.mode = 'crouch';
      else if (a.mode === 'crouch' && a.canStand(1.83)) a.mode = 'stand';
      a.ads = FL.damp(a.ads, alert ? 1 : 0, 12, dt);
      if (!alert && a.drive && a.stickZ > 0.74 && m.age < 7) a.keys.add('ShiftLeft');
      a.step(dt, 28);
      if (a.wave > 0.29 && !a.strideTime) {
        m.emit('foot', { a });
        a.strideTime = 0.4;
      }
    }
    tick(dt) {
      const m = this.m;
      if (m.phase === 'prep') this.prepare(m.age);
      for (const a of this.bots) {
        if (!a.hp || m.phase === 'end') continue;
        if (a.dazzle > 0.3 && !a.thermal) {
          a.target = null;
          a.step(dt);
          continue;
        }
        if (m.phase === 'prep') {
          if (!a.side) {
            this.scoutRoute(a, dt);
            continue;
          }
          if (this.searchDrone(a, dt)) continue;
          const bag = m.items.find((i) => i.kind === 'armor' && i.active);
          if (bag && !a.armored && m.age > 2.2) {
            this.move(a, bag, dt);
            if (distance(a, bag) < 1.38) m.armor(a, bag);
          } else this.move(a, this.point((a.id + Math.floor(m.age / 7)) % 5), dt, 1.47);
          continue;
        }
        if (!a.side && !m.planted && m.age < a.delay) continue;
        if (m.elapsed >= a.scanAt) {
          this.spot(a);
          a.scanAt = m.elapsed + 0.115 + Math.random() * 0.08;
        }
        if (!a.target?.hp) a.target = null;
        // One runner commits to the objective while allies engage nearby contacts.
        if ((a.upperStage || !a.target) && this.upperRoute(a, dt)) {
          if (
            a.target?.hp &&
            a.lift > 3.6 &&
            m.elapsed >= a.respond &&
            clear(a.origin(), a.target.view, m.layout.solids)
          ) {
            const dir = vec(a.origin(), a.target.view);
            if (this.turn(a, Math.atan2(-dir.x, -dir.z), Math.asin(dir.y), dt)) FL.shoot(m, a, a.direction());
          }
          continue;
        }
        const runner = a.id === m.carrier;
        if (
          !a.side &&
          m.dropped &&
          this.bots
            .filter((b) => b.hp && !b.side)
            .sort((u, v) => distance(u, m.dropped) - distance(v, m.dropped))[0] === a
        ) {
          this.move(a, m.dropped, dt, 3.25);
          continue;
        }
        if (
          runner &&
          !m.planted &&
          m.inSite(a) &&
          !a.reloadTime &&
          !m.units.some((b) => b !== a && b.task?.kind === 'plant')
        ) {
          m.interact(a, m.interaction(a), dt);
          this.move(a, null, dt);
          continue;
        }
        if (runner && !m.planted && a.patrol >= 1 && distance(a, m.site) < 7.5 && a.hp > 32) {
          a.target = null;
          a.track = 0;
        }
        const e = a.target;
        if (!a.ammo || (!e && a.ammo < a.op.mag * 0.26 && a.track < m.elapsed)) a.reload();
        if (!a.powerTime && (e || a.hp < 54) && !a.task && m.age > 2) FL.activatePower?.(m, a);
        if (e) {
          m.interact(a, null, dt);
          const target = e.origin();
          if (e.line) {
            target.x = e.x;
            target.y = e.lift + 0.9;
            target.z = e.z;
          } else target.y = e.lift + (target.y - e.lift) * (0.64 + Math.random() * 0.095);
          // Move the aim point to the visible part of a partially obscured target.
          if (!clear(a.origin(), target, m.layout.solids)) {
            if (e.line) Object.assign(target, e.origin());
            else target.y = e.lift + (e.origin().y - e.lift) * 0.73;
            if (!clear(a.origin(), target, m.layout.solids)) target.y = e.origin().y;
          }
          const dir = vec(a.origin(), target);
          const ready = this.turn(a, Math.atan2(-dir.x, -dir.z), Math.asin(dir.y), dt);
          if (
            ready &&
            m.elapsed >= Math.max(a.respond, a.pauseUntil) &&
            clear(a.origin(), target, m.layout.solids)
          ) {
            if (FL.shoot(m, a, a.direction()) && ++a.volley >= 2 + (a.id % 3)) {
              a.volley = 0;
              a.pauseUntil = m.elapsed + 0.41 + Math.random() * 0.39;
              a.prefersLeft = !a.prefersLeft;
              a.peekUntil = m.elapsed + 1.6;
            }
          }
          if (a.coverAt < m.elapsed) {
            a.coverAt = m.elapsed + 3.3 + Math.random();
            a.shelter = this.cover(a, e);
            a.hideUntil = m.elapsed + 0.55 + Math.random() * 0.75;
            a.peekUntil = a.hideUntil + 1.3;
          }
          let sideGoal = a.reloadTime || a.hideUntil > m.elapsed ? a.shelter : null;
          if (!sideGoal && a.drive && m.age < 5) sideGoal = m.site;
          else if (!sideGoal && a.peekUntil > m.elapsed && a.pauseUntil > m.elapsed) {
            const s = a.prefersLeft ? -0.72 : 0.72;
            sideGoal = { x: a.x + Math.cos(a.yaw) * s, z: a.z - Math.sin(a.yaw) * s };
          }
          this.move(a, sideGoal, dt, a.drive ? 2.55 : 1.75, false);
          continue;
        }
        if (!(runner && a.patrol >= 1) && a.alertUntil > m.elapsed && a.alert?.hp) {
          this.turn(a, Math.atan2(a.x - a.alert.x, a.z - a.alert.z), 0, dt);
          a.memory = { x: a.alert.x, z: a.alert.z };
          a.track = m.elapsed + 1.5;
        }
        const onTask = (m.planted && a.side) || (!m.planted && !a.side);
        const busy = m.units.some(
          (b) => b !== a && b.side === a.side && b.task && ['plant', 'disable'].includes(b.task.kind)
        );
        if (onTask && !busy && m.inSite(a) && !a.reloadTime) {
          if (m.interact(a, m.interaction(a), dt)) {
            this.move(a, null, dt);
            continue;
          }
        }
        m.interact(a, null, dt);
        const bag = m.items.find((i) => i.kind === 'armor' && i.active);
        if (bag && a.side && !a.armored && distance(a, bag) < 1.45) m.armor(a, bag);
        let goal;
        if (m.planted) goal = a.side ? m.site : m.site.name === 'B' ? m.sites[1] : this.point((a.id + 1) % 5);
        else if (a.track > m.elapsed && !(a.drive && m.age < 6)) goal = a.memory;
        else if (!runner && a.id % 3 === 2 && this.contact[a.side]?.until > m.elapsed)
          goal = this.contact[a.side];
        else if (!a.side) {
          const route = this.attackPaths[a.id];
          if (a.id === 1 && a.patrol === 0 && distance(a, { x: 2.06, z: 4 }) < 2.1) {
            const panel = m.panels.find((p) => p.kind === 'boards' && p.x === 2.06);
            if (panel && !panel.gone && !a.cool && m.layout.arena < 3) {
              const cell =
                panel.grid?.find((c) => c.active && Math.abs(c.x - panel.x) < 0.47 && c.y < 2.1) ||
                (!panel.grid && panel);
              if (cell) {
                const dir = vec(a.origin(), cell);
                this.turn(a, Math.atan2(-dir.x, -dir.z), Math.asin(dir.y), dt);
                FL.shoot(m, a, dir);
              }
            }
          }
          if (a.patrol < route.length) {
            const [x, z] = route[a.patrol];
            goal = { x, z };
            if (distance(a, goal) < 0.59 || m.age > 14 + a.patrol * 7) a.patrol++;
          } else goal = m.site;
        } else {
          if (!a.nextPatrol || m.elapsed > a.nextPatrol) {
            a.nextPatrol = m.elapsed + 5 + Math.random() * 3;
            a.patrol = (a.patrol + 1) % 7;
          }
          const patrol = [
            [0, 4, 1],
            [1, 3, 0],
            [7, 10, 3],
            [6, 8, 9],
            [5, 9, 6],
          ][a.id % 5];
          goal = a.id === 9 ? m.sites[1] : this.point(patrol[(a.patrol + 2) % 3]);
        }
        this.move(a, goal, dt, a.side ? 1.6 : runner ? 3.25 : 2.35);
        if (distance(a, goal) < 0.42) a.yaw += dt * 0.86;
      }
    }
    point(i) {
      const [x, z] = this.patrolPoints[i];
      return { x, z };
    }
  }
  Object.assign(FL, { Navigation, Squad });
})();
