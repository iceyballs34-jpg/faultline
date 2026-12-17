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
    constructor(match) {
      this.m = match;
      this.version = -1;
      this.open = new Uint8Array(count);
    }
    rebuild() {
      this.version = this.m.revision;
      this.open.fill(1);
      for (const b of this.m.layout.solids) {
        if (!b.active || b.y0 >= 1.83) continue;
        const left = Math.max(0, Math.ceil((b.x0 + 28 - 0.34) * 2)),
          right = Math.min(width - 1, Math.floor((b.x1 + 28 + 0.34) * 2));
        for (
          let j = Math.max(0, Math.ceil((b.z0 + 22 - 0.34) * 2));
          j <= Math.min(height - 1, Math.floor((b.z1 + 22 + 0.34) * 2));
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
      this.bots = m.units.filter((a) => a.bot);
      this.prepared = new Set();
      for (const a of this.bots) {
        a.scanAt = 0;
        a.path = [];
        a.target = null;
        a.patrol = 0;
        a.version = -1;
        a.coverAt = 0;
        a.delay = [0, 3.7, 2, 4.5, 7.5][a.id % 5];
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
      this.covers = [];
      for (const b of m.layout.solids.filter((b) => b.kind === 'case' || (b.kind === 'wall' && b.h < 6))) {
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
          clear(origin, { ...eye, y: eye.y * 0.73 }, m.layout.solids)
        ) {
          best = e;
          score = range;
        }
      }
      if (best !== a.target) {
        a.target = best;
        a.respond = m.elapsed + 0.44 + Math.random() * 0.38;
      }
      if (best) {
        a.memory = { x: best.x, z: best.z };
        a.track = m.elapsed + 2.1;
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
          a.yaw = angle;
          a.pitch = 0;
        }
        a.stickZ = (Math.cos(angle - a.yaw) * speed) / 3.6;
        a.stickX = (-Math.sin(angle - a.yaw) * speed) / 3.6;
      }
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
          if (!a.side) continue;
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
        if (!a.ammo) a.reload();
        if (e) {
          m.interact(a, null, dt);
          const target = e.origin();
          target.y = e.lift + (target.y - e.lift) * (0.64 + Math.random() * 0.095);
          // Move the aim point to the visible part of a partially obscured target.
          if (!clear(a.origin(), target, m.layout.solids)) {
            target.y = e.lift + (e.origin().y - e.lift) * 0.73;
            if (!clear(a.origin(), target, m.layout.solids)) target.y = e.origin().y;
          }
          const dir = vec(a.origin(), target);
          a.yaw = Math.atan2(-dir.x, -dir.z);
          a.pitch = Math.asin(dir.y);
          if (m.elapsed >= a.respond && clear(a.origin(), target, m.layout.solids)) FL.shoot(m, a, dir);
          if (a.coverAt < m.elapsed) {
            a.coverAt = m.elapsed + 3.3 + Math.random();
            a.shelter = this.cover(a, e);
            a.hideUntil = m.elapsed + 1.7;
          }
          this.move(a, a.hideUntil > m.elapsed ? a.shelter : null, dt, 1.8, false);
          continue;
        }
        if (!(runner && a.patrol >= 1) && a.alertUntil > m.elapsed && a.alert?.hp) {
          a.yaw = Math.atan2(a.x - a.alert.x, a.z - a.alert.z);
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
        else if (a.track > m.elapsed) goal = a.memory;
        else if (!a.side) {
          const route = this.attackPaths[a.id];
          if (a.id === 1 && a.patrol === 0 && distance(a, { x: 2.06, z: 4 }) < 2.1) {
            const panel = m.panels.find((p) => p.kind === 'boards' && p.x === 2.06);
            if (panel && !panel.gone) damagePanel(m, panel, panel, { x: 0, z: -1 }, true);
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
