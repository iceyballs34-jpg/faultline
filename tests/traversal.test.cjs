'use strict';
const assert = require('node:assert/strict'),
  test = require('node:test');
for (const name of [
  'layout',
  'venues',
  'estates',
  'motion',
  'combat',
  'operators',
  'abilities',
  'intel',
  'picker',
  'squad',
  'match',
  'series',
  'network',
])
  require('../src/' + name + '.js');
function run(a, n, ...keys) {
  a.keys = new Set(keys);
  for (let i = 0; i < n; i++) a.step(1 / 60);
}
function face(l, b, offset = 0.72) {
  const front = b.axis === 'x',
    value = front ? b.z : b.x,
    sign = Math.sign(value);
  return {
    x: b.x + (front ? 0 : sign * offset),
    z: b.z + (front ? sign * offset : 0),
    yaw: front ? (sign > 0 ? 0 : Math.PI) : (sign * Math.PI) / 2,
    lift: 0,
    fall: 0,
  };
}
function cross(m, o, y = 0) {
  const along = o.axis === 'x',
    a = m.player,
    d = m.scout;
  for (const s of y ? [Math.sign(o.line)] : [-1, 1]) {
    const pose = {
      x: along ? o.center : o.line + 0.61 * s,
      z: along ? o.line + 0.61 * s : o.center,
      yaw: along ? (s > 0 ? 0 : Math.PI) : (s * Math.PI) / 2,
    };
    const before = (who) => (who[along ? 'z' : 'x'] - o.line) * s;
    const tag = FL.maps[m.layout.arena] + ': ' + JSON.stringify(o) + ' ' + s;
    Object.assign(d, pose, { y, vy: 0, vx: 0, vz: 0 });
    d.keys = new Set(['KeyW']);
    for (let n = 0; n < 16; n++) d.tick(1 / 60, m);
    assert(before(d) < -0.21, tag + ' drone stuck ' + before(d));
    Object.assign(a, pose, { mode: 'prone', eye: 0.4, vx: 0, vz: 0, lift: y });
    run(a, 61, 'KeyW');
    assert(before(a) > 0.22, tag + ' player fit through');
  }
}
test('all boarded doors and window slots work in both directions and block operators', () => {
  let n = 0;
  for (let i = 0; i < 32; i++) {
    const m = new FL.Match(FL.createLayout(i), 0);
    assert.equal(m.scout.r, 0.09);
    for (const o of m.layout.openings)
      if (['window', 'door'].includes(o.type)) {
        cross(m, o);
        n++;
      }
  }
  assert(n > 50);
});
test('all 80 upstairs windows support rope entry and drone exit', () => {
  for (let i = 24; i < 32; i++) {
    const l = FL.createLayout(i),
      m = new FL.Match(l, 0),
      a = m.player;
    const windows = l.solids.filter((b) => b.style === 'sash');
    assert.equal(windows.length, 10);
    for (const b of windows) {
      const tag = FL.maps[i] + ' ' + b.id;
      a.reset();
      Object.assign(a, face(l, b));
      assert(a.canStand(1.83), tag);
      run(a, 23, 'Space');
      assert(a.line, tag);
      run(a, 96, 'KeyW');
      assert(FL.enterWindow(a), tag);
      assert(a.canStand(1.83));
      run(a, 12);
      assert(Math.abs(a.lift - 4.2) < 0.001, tag);
      assert.equal(a.line, null);
      const dir = b.axis === 'x',
        line = dir ? b.z : b.x;
      const d = m.scout;
      Object.assign(d, { x: a.x, z: a.z, y: 4.2, yaw: a.yaw + Math.PI, vy: 0, vx: 0, vz: 0 });
      d.keys = new Set(['KeyW']);
      for (let n = 0; n < 20; n++) d.tick(1 / 60, m);
      assert((d[dir ? 'z' : 'x'] - line) * Math.sign(line) > 0.24, tag + ' drone');
    }
  }
});
test('side peeks work on both rope orientations and restore standing controls on entry', () => {
  for (let arena = 24; arena < 32; arena++) {
    const l = FL.createLayout(arena),
      m = new FL.Match(l, 0),
      a = m.player;
    m.action();
    for (const b of l.solids.filter((b) => b.style === 'sash')) {
      a.reset();
      Object.assign(a, face(l, b));
      run(a, 24, 'Space');
      run(a, 112, 'KeyW');
      const right = () => Math.cos(a.yaw) * (a.view.x - a.x) - Math.sin(a.yaw) * (a.view.z - a.z);
      run(a, 24, 'KeyQ');
      assert(right() < -0.44);
      run(a, 24, 'KeyE');
      assert(right() > 0.44);
      m.command('ControlLeft');
      run(a, 10);
      assert(a.flip > 0 && a.flip < 1);
      run(a, 26);
      assert.equal(a.flip, 1);
      assert(a.view.y < a.lift + 0.15);
      assert(Math.abs(Math.PI - a.view.roll) < 0.005);
      run(a, 24, 'KeyQ');
      assert(right() > 0.44);
      run(a, 24, 'KeyE');
      assert(right() < -0.44);
      const start = a.yaw,
        oldPitch = a.pitch;
      a.look(8, 12, 50);
      assert(a.yaw > start && a.pitch > oldPitch);
      a.yaw = start;
      m.command('KeyC');
      assert(!a.line);
      assert.equal(a.flip, 0);
      assert.equal(a.view.roll, 0);
      m.command('ControlLeft');
      assert.equal(a.mode, 'prone');
    }
  }
});
test('inverted motion replicates and returns upright on detach and mantle', () => {
  const room = {
    host: 5,
    roster: [0, null, null, null, null, 3, null, null, null, null],
    kits: Array(10).fill(0),
    entries: Array(10).fill(0),
  };
  const h = new FL.OnlineRound(FL.createLayout(24), room, 5),
    c = new FL.OnlineRound(FL.createLayout(24), room, 0);
  h.action();
  c.action();
  const u = h.bySlot[0];
  Object.assign(u, { x: 0, z: h.layout.d + 0.72, yaw: 0 });
  run(u, 24, 'Space');
  run(u, 95, 'KeyW');
  c.sync(JSON.parse(JSON.stringify(h.snapshot())), 1);
  c.player.keys.add('KeyE');
  c.command('ControlLeft');
  h.receive([[0, 1, 0, c.controls()]]);
  run(u, 44, 'KeyE');
  c.sync(JSON.parse(JSON.stringify(h.snapshot())), 2);
  c.tick(1 / 60);
  assert.equal(c.player.line.inverted, true);
  assert.equal(c.player.flip, 1);
  assert(u.view.x < -0.45);
  run(u, 2, 'Space');
  assert(!u.line);
  assert.equal(u.flip, 0);
  run(u, 88);
  assert.equal(u.lift, 0);
  run(u, 24, 'Space');
  h.command('ControlRight', u, null);
  run(u, 36);
  assert.equal(u.flip, 1);
  run(u, 110, 'KeyW', 'ShiftLeft');
  assert(!u.line);
  assert(Math.abs(u.lift - 7.72) < 0.001);
  assert.equal(u.flip, 0);
});
test('both objectives, all spawn slots and both sides of each opening have room', () => {
  let checked = 0;
  for (let i = 0; i < 32; i++) {
    const l = FL.createLayout(i),
      m = new FL.Match(l, 0);
    function clear(x, z, r, h) {
      for (const b of l.solids) {
        if (b.y0 >= h || b.y1 <= 0.01) continue;
        assert(
          Math.hypot(x - FL.clamp(x, b.x0, b.x1), z - FL.clamp(z, b.z0, b.z1)) >= r,
          FL.maps[i] + ' ' + x + ',' + z + ' near ' + b.kind + ' ' + b.id
        );
      }
    }
    for (const a of m.units) clear(a.x, a.z, 0.31, 1.83);
    for (const a of m.scouts) clear(a.x, a.z, 0.11, 0.15);
    for (const s of m.sites) clear(s.x, s.z, 0.69, 1.83);
    for (const o of l.openings)
      for (const sign of [-1, 1]) {
        const n = o.line + sign * 0.71;
        clear(o.axis === 'x' ? o.center : n, o.axis === 'x' ? n : o.center, 0.31, 1.83);
        checked++;
      }
  }
  assert(checked > 1000);
});

test('stair treads connect both floors for rolling scouts on every house', () => {
  for (let i = 24; i < 32; i++) {
    const m = new FL.Match(FL.createLayout(i), 0),
      d = m.scout;
    Object.assign(d, { x: -1.5, z: 4, yaw: 0, y: 0 });
    d.keys.add('KeyW');
    for (let n = 0; n < 112; n++) d.tick(1 / 60, m);
    assert(d.z < -4.5 && Math.abs(d.y - 4.2) < 0.01, [i, d.z, d.y]);
    d.keys = new Set(['KeyS']);
    for (let n = 0; n < 132; n++) d.tick(1 / 60, m);
    assert(d.z > 3.5 && d.y === 0, [i, d.z, d.y]);
  }
});
test('upper doorways and barriers only interact with their own storey', () => {
  for (let i = 24; i < 32; i++) {
    const m = new FL.Match(FL.createLayout(i), 0),
      a = m.player,
      b = m.units[5];
    const upper = m.doors.filter((o) => o.floor);
    assert.equal(upper.length, 6);
    for (const o of upper) {
      Object.assign(b, { x: o.x, z: o.z, lift: 4.2 });
      assert.equal(m.nearestDoor(b), o);
      b.lift = 0;
      assert.notEqual(m.nearestDoor(b), o);
    }
    const o = upper[0];
    const trap = m.setLaser(b, o);
    m.phase = 'action';
    Object.assign(a, { x: o.x, z: o.z, lift: 0 });
    m.tickDevices(0.1);
    assert(trap.active);
    a.lift = 4.2;
    m.tickDevices(0.1);
    assert(!trap.active);
    for (const [kind, h] of [
      ['cover', 0.98],
      ['shutter', 2.24],
      ['panel', 1.88],
    ]) {
      const item = m.place(b, kind, { x: o.x, y: 4.2 + h * 0.5, z: o.z }, o);
      assert(Math.abs(item.block.y0 - 4.2) < 0.001);
      assert(Math.abs(item.block.h - h) < 0.001);
    }
  }
});
