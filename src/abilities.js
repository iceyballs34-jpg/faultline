'use strict';
(() => {
  const { distance, vec, pick, trace, along, damagePanel, reinforce, facing } = FL;
  const known = (list, v) => list.split(' ').includes(v);
  const hostile = (a, b) => b.hp > 0 && a.side !== b.side;
  const nearest = (list, p) => list.sort((a, b) => distance(a, p) - distance(b, p))[0];
  const members = (m, a, r = 100) => m.units.filter((b) => a.side === b.side && b.hp && distance(a, b) <= r);
  const heal = (a, n) => (a.hp = Math.min(a.maxHp, a.hp + n));
  const pulse = (m, p) => m.emit('burst', { point: p });
  const visible = (m, p, a) =>
    !pick(
      m.layout.solids,
      p,
      vec(p, a.view),
      Math.hypot(p.x - a.view.x, p.y - a.view.y, p.z - a.view.z) - 0.1
    );
  function mark(m, side, v, t = 6) {
    if (!v) return;
    m.pings[side] = {
      x: v.x,
      y: v.view?.y || v.eye || v.y || 0.3,
      z: v.z,
      until: m.elapsed + t,
      track: v.id,
    };
    m.emit('scan', {});
  }
  function disable(m, a, p, r, t) {
    for (const item of m.items)
      if (item.active && item.owner.side !== a.side && distance(p, item) < r)
        item.paused = Math.max(item.paused || 0, m.elapsed + t);
  }
  function push(m, b, p) {
    const d = vec({ ...p, y: 0 }, { x: b.x, y: 0, z: b.z });
    b.vx = d.x * 8;
    b.vz = d.z * 8;
    b.slide(0.24, 1.83 + b.lift, b.lift + 0.001);
    b.vx = b.vz = 0;
  }
  function make(m, a, kind, p, secs = 240, radius = 2.5, door = null, panel = null) {
    const i = m.place(a, kind, p, door, panel);
    i.expires = m.elapsed + secs;
    i.radius = radius;
    i.power = 6;
    i.next = 0;
    return i;
  }
  function blocked(m, a, p) {
    const i = m.items.find(
      (i) =>
        i.active &&
        i.owner.side !== a.side &&
        i.paused <= m.elapsed &&
        known('catch intercept', i.kind) &&
        distance(i, p) < 5
    );
    if (!i) return false;
    if (i.kind === 'catch') mark(m, i.owner.side, p);
    if (--i.power <= 0) i.active = false;
    pulse(m, i);
    return true;
  }
  function utility(m, a) {
    if (a.sensors <= 0 || a.gadgetTime) return;
    switch (a.flex ? 3 : a.op.utility) {
      case 1:
        if (a.hp === a.maxHp) return m.notify('Health full');
        heal(a, 34);
        break;
      case 2:
        disable(m, a, a, 6, 8);
        m.emit('scan', {});
        break;
      case 3: {
        const h = trace(m.layout.solids, a.origin(), a.direction(), 3);
        if (!damagePanel(m, h.box, h.point, a.direction(), true)) return m.notify('Face nearby soft cover');
        pulse(m, h.point);
        if (a.flex) a.flex--;
        break;
      }
      default:
        make(m, a, 'sensor', { x: a.x, z: a.z, y: a.lift + 0.095 }, 240, 3.2);
    }
    a.sensors--;
    a.gadgetTime = 0.7;
    m.emit('equip', { a });
  }
  function ability(m, a) {
    const skill = a.op.skill,
      o = a.origin(),
      d = a.direction(),
      hit = trace(m.layout.solids, o, d, 16),
      wall = hit.box?.parent || hit.box,
      ground = { x: a.x, z: a.z, y: a.lift + 0.12 };
    const target = along(o, d, Math.max(0.1, Math.min(12, hit.t - 0.22)));
    target.y = trace(m.layout.solids, target, { x: 0, y: -1, z: 0 }, 15).point.y + 0.14;
    const fail = (t) => {
      m.notify(t);
      return false;
    };
    const enemies = m.units.filter((b) => hostile(a, b) && !(b.cloak > 0));
    const enemy = nearest(enemies.slice(), a);
    const devices = m.items.filter((i) => i.active && i.owner.side !== a.side);
    const ping = (v, t) => {
      if (v) mark(m, a.side, v, t);
      else m.notify('No signal detected');
    };
    const area = (kind, secs, r) => make(m, a, kind, target, secs, r);
    const strike = (p, r, n) => {
      for (const b of enemies) if (distance(b, p) < r && visible(m, p, b)) m.hurt(b, n, a, a.op.gadget);
      pulse(m, p);
    };
    const place = (kind) => make(m, a, kind, ground);
    const behind = along(hit.point, d, 0.48);
    behind.y = a.lift + 0.37;
    if (
      known('bolt gas fire smoke fog impact swarm strobe spike pellet fold cluster sonic', skill) &&
      blocked(m, a, target)
    )
      return true;
    switch (skill) {
      case 'flex':
        a.sensors += 2;
        a.flex = (a.flex || 0) + 1;
        break;
      case 'reserve':
        a.sensors += 2;
        a.plates += 2;
        break;
      case 'emp':
        disable(m, a, a, 9, 12);
        m.emit('scan', {});
        break;
      case 'guard':
      case 'shockshield':
      case 'flashguard':
        a.guard = skill === 'guard' ? 12 : 8;
        for (const b of enemies)
          if (distance(a, b) < 7 && visible(m, o, b)) {
            if (skill === 'shockshield') b.slow = 6;
            if (skill === 'flashguard' && (a.x - b.x) * -Math.sin(b.yaw) + (a.z - b.z) * -Math.cos(b.yaw) > 0)
              b.dazzle = 2;
          }
        break;
      case 'heat':
      case 'clear':
        a.thermal = skill === 'heat' ? 14 : 17;
        a.dazzle = 0;
        break;
      case 'cluster':
        if (!wall) return fail('Aim at a wall');
        make(m, a, 'cascade', behind, 2.5, 3.2).power = 3;
        break;
      case 'detect':
        ping(nearest(devices, a), 9);
        break;
      case 'tech':
        ping(nearest(devices, a) || m.bySlot[m.carrier], 8);
        break;
      case 'short':
      case 'ram':
      case 'cut':
      case 'fold':
      case 'pellet':
      case 'fort':
      case 'wire': {
        const range = { short: 6, ram: 2.5, cut: 3, fold: 9, pellet: 16, fort: 5, wire: 3 }[skill];
        if (!wall?.breakable || hit.t > range) return fail('Face a panel within ' + range + ' m');
        if (skill === 'wire') {
          if (!wall.metal) return fail('Face a reinforced panel');
          make(m, a, 'wire', along(hit.point, hit.normal, 0.12), 240, 1, null, wall);
        } else if (skill === 'fort') {
          if (!reinforce(m, wall)) return fail('Aim at clear drywall');
        } else if (skill === 'fold' || skill === 'pellet') {
          const charge = make(m, a, 'charge', along(hit.point, hit.normal, 0.14), 240, 1, null, wall);
          charge.fuse = skill === 'fold' ? 1.4 : 3.5;
        } else {
          if (!damagePanel(m, wall, hit.point, d, true, skill === 'cut')) return fail('Requires soft cover');
          if (skill === 'ram') a.guard = 6;
          pulse(m, hit.point);
        }
        break;
      }
      case 'bolt':
      case 'fire':
      case 'gas':
      case 'spike':
        area(skill === 'gas' ? 'gas' : 'fire', skill === 'bolt' ? 7 : 9, skill === 'gas' ? 3 : 2.25);
        if (skill === 'spike') for (const b of enemies) if (distance(b, target) < 3) b.guard = 0;
        break;
      case 'track':
      case 'scan':
        ping(
          nearest(
            enemies.filter((b) => b.wave > 0.12),
            a
          ),
          skill === 'track' ? 8 : 5
        );
        break;
      case 'pulse':
        ping(enemy && distance(a, enemy) < 13 ? enemy : null, 5);
        break;
      case 'radar':
        ping(enemy || nearest(devices, a), 5);
        a.sensors++;
        break;
      case 'hunt':
        ping(enemy, 10);
        mark(m, 1 - a.side, a, 10);
        break;
      case 'strobe':
        area('strobe', 2.5, 5).power = 3;
        break;
      case 'impact':
        if (!damagePanel(m, wall, hit.point, d, true))
          for (const b of enemies) if (distance(target, b) < 3.4) b.stun = 1.3;
        pulse(m, target);
        break;
      case 'call':
        ping(enemy, 6);
        if (enemy) disable(m, a, enemy, 4, 10);
        break;
      case 'surge':
      case 'ammo':
      case 'speed':
      case 'aid':
        for (const b of members(m, a, skill === 'aid' ? 7 : 100)) {
          if (skill === 'speed') b.boost = 9;
          if (skill === 'ammo') {
            b.reserve = b.op.mag * 5;
            b.focusTime = 8;
          }
          if (skill === 'aid') {
            heal(b, 42);
            b.slow = 0;
          }
          if (skill === 'surge') {
            heal(b, 22);
            b.focusTime = 12;
          }
        }
        break;
      case 'heal':
        heal(members(m, a).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0], 45);
        break;
      case 'sneak':
      case 'hidden':
      case 'cloak':
        a.cloak = skill === 'hidden' ? 12 : skill === 'sneak' ? 16 : 15;
        break;
      case 'winch':
      case 'dash': {
        if (skill === 'dash' && hit.t < 3) damagePanel(m, wall, hit.point, d, true);
        const dir = facing(a.yaw);
        a.vx = dir.x * 10;
        a.vz = dir.z * 10;
        a.slide(skill === 'winch' ? 0.7 : 0.35, 1.83 + a.lift, a.lift + 0.001);
        a.vx = a.vz = 0;
        if (skill === 'dash') for (const b of enemies) if (distance(a, b) < 2.3) b.stun = 1.25;
        break;
      }
      case 'lance':
        for (const i of devices) if (distance(i, hit.point) < 3) i.active = false;
        pulse(m, hit.point);
        break;
      case 'decoy':
      case 'holo':
        make(m, a, 'decoy', skill === 'decoy' ? ground : target, 50);
        break;
      case 'cam':
      case 'needle':
      case 'mirror': {
        if (!wall) return fail('Aim at a surface');
        const p = skill === 'cam' ? along(hit.point, hit.normal, 0.22) : along(hit.point, d, 0.44);
        make(m, a, 'camera', p);
        break;
      }
      case 'shock':
      case 'blast':
      case 'hack': {
        const drone = a.rover;
        if (!drone) {
          a.rover = { ...ground };
          if (a !== m.player) {
            a.rover = new FL.Scout(m.layout);
            Object.assign(a.rover, { x: a.x, z: a.z, yaw: a.yaw });
          }
          if (a === m.player) {
            m.fieldDrone = null;
            m.observe(false);
            m.notify('Drive the rover · G to activate');
          }
          return 'armed';
        }
        const near = nearest(devices, drone);
        if (skill === 'blast') {
          for (const b of m.panels) if (distance(drone, b) < 2.65) damagePanel(m, b, b, d, true);
          strike(drone, 3.2, 49);
        } else {
          if (!near || distance(near, drone) > 4) return fail('Move within 4 m of a device');
          if (skill === 'shock') near.active = false;
          else near.owner = a;
        }
        a.rover = null;
        if (a === m.player) {
          m.cameraFeed = null;
          m.fieldDrone = null;
        }
        break;
      }
      case 'plow':
        for (const b of m.panels) if (distance(a, b) < 3.4) damagePanel(m, b, b, d, true);
        disable(m, a, a, 4, 16);
        pulse(m, ground);
        break;
      case 'smoke':
      case 'fog':
        area('smoke', skill === 'fog' ? 9 : 11, 2.8);
        break;
      case 'swarm':
        area('swarm', 18, 3);
        break;
      case 'sonic':
        for (const b of enemies)
          if (distance(target, b) < 4) {
            b.dazzle = 1.3;
            b.slow = 4;
          }
        pulse(m, target);
        break;
      case 'intercept':
      case 'catch':
        place(skill).power = skill === 'catch' ? 1 : 2;
        break;
      case 'coil':
      case 'freeze':
        make(m, a, skill, ground, skill === 'coil' ? 25 : 12, 3.6);
        break;
      case 'mat':
      case 'poison':
      case 'daze':
      case 'push':
      case 'spikes':
      case 'can':
      case 'alarm':
      case 'delay':
      case 'blind':
      case 'turret':
      case 'station':
        place(skill).radius = skill === 'turret' ? 10 : 2.5;
        break;
      case 'nest':
        place('sensor');
        a.sensors++;
        break;
      case 'swap': {
        const spare = m.items.find((i) => i.active && i.kind === 'shell' && i.owner === a);
        if (spare) {
          a.x = spare.x;
          a.z = spare.z;
          spare.active = false;
        } else place('shell');
        break;
      }
      case 'trip':
      case 'beam':
      case 'shutter':
      case 'gate':
      case 'cover':
      case 'panel':
      case 'patch': {
        const own = m.items.find((i) => i.active && i.owner === a && i.kind === 'shutter');
        if (own && Math.abs(a.lift - (own.door?.floor || 0)) < 0.5 && distance(own, a) < 3) {
          own.active = false;
          break;
        }
        if (known('trip beam shutter gate', skill)) {
          const door = m.nearestDoor(a);
          if (!door) return fail('Face an unused doorway');
          if (known('beam trip', skill)) {
            const wire = m.setLaser(a, door);
            wire.effect = skill;
          } else make(m, a, skill, { x: door.x, y: (door.floor || 0) + 1.12, z: door.z }, 240, 1, door);
        } else {
          const pos = along(o, facing(a.yaw), skill === 'patch' ? Math.min(hit.t - 0.08, 6) : 1.02);
          pos.y = a.lift + (skill === 'cover' ? 0.49 : 0.94);
          const axis = Math.abs(d.x) > Math.abs(d.z) ? 'z' : 'x';
          make(m, a, skill, pos, skill === 'patch' ? 45 : 240, 1, { axis, width: 1.46 });
        }
        break;
      }
      default:
        return false;
    }
    m.notify(a.op.gadget + ' active');
    return true;
  }
  function buildDevice(m, i) {
    const block = known('panel cover gate shutter patch', i.kind);
    if (block) {
      const w = i.door.width,
        x = i.door.axis === 'x';
      const b = FL.bounds(
        i.x,
        i.y,
        i.z,
        x ? w : 0.14,
        i.kind === 'cover' ? 0.98 : known('shutter gate', i.kind) ? 2.24 : 1.88,
        x ? 0.14 : w
      );
      i.health = 220;
      i.block = i.box = Object.assign(b, { active: true, id: m.layout.solids.length, kind: 'barrier' });
      m.layout.solids.push(i.block);
    } else if (known('decoy shell', i.kind)) i.box = FL.bounds(i.x, i.y + 0.74, i.z, 0.52, 1.7, 0.42);
  }
  function destroy(m, i, a, damage) {
    if (i.block) {
      i.health -= damage;
      if (i.health > 0) return;
      i.block.active = false;
      m.revision++;
    }
    i.active = false;
    if (i.kind === 'decoy') mark(m, i.owner.side, a, 7);
    if (i.kind === 'can') make(m, i.owner, 'fire', i, 10, 3);
    pulse(m, i);
  }
  function devices(m, i, dt) {
    const k = i.kind,
      a = i.owner,
      now = m.elapsed;
    if (i.block) i.block.active = i.active;
    if (!i.active) return;
    if (i.expires <= now || i.panel?.gone) {
      i.active = false;
      if (i.block) i.block.active = false;
      return;
    }
    if (i.paused > now) return;
    if (k === 'wire') {
      for (const x of m.items) if (x.active && x.kind === 'charge' && x.panel === i.panel) x.active = false;
    }
    if (
      now < (i.next || 0) ||
      m.phase === 'prep' ||
      !known(
        'station coil freeze cascade strobe delay turret alarm swarm mat poison daze push blind gas fire spikes',
        k
      )
    )
      return;
    i.next = now + 0.25;
    const foes = m.units
      .filter(
        (b) =>
          hostile(a, b) &&
          (!b.cloak || !known('alarm swarm turret', k)) &&
          distance(i, b) < i.radius &&
          visible(m, i, b)
      )
      .sort((a, b) => distance(a, i) - distance(b, i));
    const b = foes[0];
    if (k === 'station') for (const t of members(m, a)) if (distance(i, t) < 2.5) heal(t, 1.5);
    if (k === 'coil' || k === 'freeze') disable(m, a, i, 3.6, 0.55);
    if (k === 'cascade' || k === 'strobe') {
      pulse(m, i);
      i.next = now + 0.55;
      for (const t of foes)
        if (k === 'cascade') m.hurt(t, 23, a, a.op.gadget);
        else if (!t.thermal) t.dazzle = 1.25;
      if (--i.power <= 0) i.active = false;
    }
    if (k === 'delay' && i.trigger && now >= i.trigger) {
      for (const t of foes) m.hurt(t, 67, a, a.op.gadget);
      pulse(m, i);
      i.active = false;
      return;
    }
    if (!b) return;
    if (k === 'turret') {
      m.hurt(b, 15, a, a.op.gadget);
      i.next = now + 0.84;
      if (--i.power <= 0) i.active = false;
    }
    if (k === 'alarm' || k === 'swarm') {
      mark(m, a.side, b, 2);
      i.next = now + 1.25;
    }
    if (k === 'delay' && !i.trigger) {
      i.trigger = now + 1.25;
      mark(m, a.side, b, 2);
    }
    if (known('mat poison daze push', k) && distance(b, i) < 1.2) {
      if (k === 'mat') {
        m.hurt(b, 40, a, a.op.gadget);
        b.stun = 1.6;
        b.slow = 5;
      }
      if (k === 'poison') {
        m.hurt(b, 18, a, a.op.gadget);
        make(m, a, 'gas', i, 5, 1.8);
        b.slow = 3;
      }
      if (k === 'daze') {
        b.dazzle = 2;
        b.slow = 5;
      }
      if (k === 'push') push(m, b, i);
      i.active = false;
      pulse(m, i);
    }
    for (const t of foes) {
      if (k === 'blind' && !t.thermal) t.dazzle = 0.49;
      if (known('spikes freeze alarm', k)) t.slow = 0.65;
      if (known('gas fire spikes', k)) m.hurt(t, k === 'fire' ? 7 : k === 'gas' ? 5 : 3, a, a.op.gadget);
    }
  }
  function obscured(m, eye, p) {
    const dx = p.x - eye.x,
      dz = p.z - eye.z;
    return m.items.some((i) => {
      if (!i.active || i.kind !== 'smoke') return false;
      const f = FL.clamp(((i.x - eye.x) * dx + (i.z - eye.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      return Math.hypot(i.x - eye.x - dx * f, i.z - eye.z - dz * f) < 2.6;
    });
  }
  Object.assign(FL, { markTeam: mark, ability, utility, buildDevice, destroy, devices, obscured, blocked });
})();
