'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { app } = require('../server/relay.mjs'),
  { database } = require('../server/database.mjs');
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
const tick = (m, n) => {
  for (let k = 0; k < n; k++) m.tick(1 / 60);
};
function network(t) {
  const DB = database(),
    server = app(),
    origin = 'https://iceyballs34-jpg.github.io';
  t.after(() => DB.close());
  return async (action, args = {}, status = 200) => {
    const r = await server.fetch(
      new Request('https://test.local/api/room', {
        method: 'POST',
        headers: {
          Origin: origin,
          'Content-Type': 'text/plain;charset=UTF-8',
          'Sec-Fetch-Site': 'cross-site',
        },
        body: JSON.stringify({ action, ...args }),
      }),
      { DB }
    );
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), origin);
    const out = await r.json();
    assert.equal(r.status, status, out.error);
    return out;
  };
}
test('only Pages loads the online client, the old address redirects, CORS rejects unrelated sites', async (t) => {
  const server = app();
  const r = await server.fetch(new Request('https://test.local/'), {});
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), 'https://iceyballs34-jpg.github.io/faultline/');
  for (const origin of [
    'https://bad.example',
    'https://iceyballs34-jpg.github.io.bad.example',
    'https://iceyballs34-jpg.github.io',
  ]) {
    const res = await server.fetch(
      new Request('https://test.local/api/room', { method: 'OPTIONS', headers: { origin } }),
      {}
    );
    assert.equal(res.status, origin.endsWith('github.io') ? 204 : 403);
  }
  const api = network(t);
  assert.match((await api('register')).tag, /^FAULT-.{6}$/);
  await api('create', { op: 0, arena: 32 }, 400);
  await api('create', { op: 0, kit: 360 }, 400);
});
test('all secondary loadouts have separate reloadable magazines and a shotgun choice', () => {
  const seen = new Set();
  for (const o of FL.roster) {
    const guns = FL.sidearms(o.id);
    assert.equal(new Set(guns).size, 3);
    assert.equal(guns.filter((w) => w.pellets > 1).length, 1);
    const m = new FL.Match(FL.createLayout(), o.id, () => {}, true),
      a = m.player;
    guns.forEach((g, i) => {
      FL.equipKit(a, 59 + 60 * i);
      seen.add(g.weapon);
      assert.equal(a.op.utility, 3);
      assert.equal(a.op.scope, 2);
      a.ammo = 3;
      a.swapDelay = 0;
      m.command('Digit2');
      assert.equal(a.op.weapon, g.weapon);
      assert.equal(a.ammo, g.mag);
      tick(m, 20);
      assert(FL.shoot(m, a));
      assert.equal(a.ammo, g.mag - 1);
      assert(a.reload());
      tick(m, 185);
      assert.equal(a.ammo, g.mag);
      assert.equal(a.reserve, g.mag * 5 - 1);
      m.command('Digit1');
      assert.equal(a.ammo, 3);
    });
  }
  assert.equal(seen.size, 90);
  const personal = FL.roster.map((op) => FL.sidearms(op.id)[0]);
  assert.equal(new Set(personal.map((o) => o.weapon)).size, 84);
  assert(personal.every((g) => g.signature));
  assert.equal(new Set(personal.map((g) => g.model)).size, 14);
});
test('camera reaches a roof, can be scanned after death and shuts down if destroyed', () => {
  const m = new FL.Match(FL.createLayout(), 3);
  m.action();
  const a = m.player;
  a.pitch = 1.48;
  m.command('KeyT');
  tick(m, 62);
  const i = m.items.find((i) => i.kind === 'camera');
  assert(i && i.y > 10);
  assert.equal(a.cams, 0);
  m.command('Digit7');
  assert.equal(m.cameraFeed.source, i);
  m.command('KeyX');
  assert(m.scan);
  const cloud = FL.sweep(m, m.cameraFeed.view, 48, 24);
  assert(cloud.pts.length > 50 && cloud.pts.every(Number.isFinite));
  m.hurt(a, Infinity, m.units[0], 'Headshot');
  assert.notEqual(m.player, m.focus);
  m.command('Digit7');
  assert.equal(m.cameraFeed.source, i);
  i.active = false;
  tick(m, 1);
  assert(!m.cameraFeed);
});
test('flash respects distance and solid walls, then recovers', () => {
  const m = new FL.Match(FL.createLayout(), 3);
  m.action();
  const a = m.player;
  const start = m.items.length;
  m.command('KeyB');
  assert.equal(a.flashes, 1);
  const i = m.items[start];
  assert.equal(i.kind, 'flashbang');
  tick(m, 80);
  assert(!i.active);
  function flash(x, z, yaw) {
    a.dazzle = 0;
    a.x = -3.8;
    a.z = 10.8;
    a.yaw = yaw;
    a.step(0);
    const f = m.place(a, 'flashbang', { x, z, y: a.eye });
    f.fuse = 0.002;
    f.motion = { x: 0, y: 0, z: -0.5 };
    FL.tickToss(m, f, 0.01);
    return a.dazzle;
  }
  const direct = flash(-3.8, 8.8, 0),
    turned = flash(-3.8, 8.8, Math.PI);
  assert(direct > turned && turned > 0);
  assert.equal(flash(-3.8, -11, 0), 0);
  const wall = { ...FL.bounds(-3.8, 1.5, 9.65, 3, 3, 0.25), active: true };
  m.layout.solids.push(wall);
  assert.equal(flash(-3.8, 8.8, 0), 0);
});
test('regulation, overtime, side swaps, asymmetric participants and nine rounds over the Pages relay', async (t) => {
  const api = network(t),
    host = await api('create', { op: 5, kit: 179, arena: 23 }),
    g = await api('join', { op: 0, code: host.code }),
    g2 = await api('join', { op: 1, code: host.code });
  const room = await api('start', host);
  let s = null;
  for (let n = 1; n <= 9; n++) {
    const data = s ? FL.oriented(room, s) : room;
    const h = new FL.OnlineRound(FL.createLayout(room.arena), data, FL.seat(host.slot, s?.flip));
    const c = new FL.OnlineRound(FL.createLayout(room.arena), data, FL.seat(g.slot, s?.flip));
    h.series = s || FL.newSet(h);
    c.series = h.series;
    assert.equal(h.player.side, [1, 1, 1, 0, 0, 0, 1, 0, 1][n - 1]);
    assert.equal(h.player.op.utility, 3);
    assert.equal(h.units.length, 3);
    assert.equal(new Set(h.units.map((u) => u.op.id)).size, 3);
    assert.equal(h.ai.bots.length, 0);
    assert.equal(h.player.side, 1 - c.player.side);
    h.action();
    h.player.kills = 1;
    h.end((n + 1) % 2 ^ Number(h.series.flip), 'Test');
    FL.settle(h);
    FL.settle(h);
    const r = await api('state', { ...host, data: h.snapshot(), seq: n });
    assert.equal(r.stage, n < 9 ? 'live' : 'done');
    const f = await api('input', { ...g, data: { ...c.controls(), next: 5 }, seq: n });
    c.sync(f.state, n);
    assert.equal(c.series.history.length, n);
    assert.equal(c.series.stats[host.slot][0], n);
    assert.equal(c.series.more, n !== 9);
    assert.equal(c.winner, h.winner);
    assert.equal(c.phase, 'end');
    if (n === 9) assert.deepEqual(c.series.wins, [5, 4]);
    s = FL.advance(h.series, { [g.slot]: 5, [g2.slot]: 5 });
  }
});
test('4-0 ends the series, 3-3 requires two more wins', () => {
  for (const winners of [
    [1, 1, 1, 1],
    [0, 0, 0, 1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0, 0],
  ]) {
    let s;
    winners.forEach((team, i) => {
      const m = new FL.Match(FL.createLayout(), 0);
      m.series = s || FL.newSet(m);
      m.winner = team ^ Number(m.series.flip);
      FL.settle(m);
      assert.equal(m.series.more, i !== winners.length - 1);
      s = FL.advance(m.series);
    });
  }
});
test('map geometry differs for all 32 options and player entry points are unblocked', () => {
  const seen = new Set();
  for (let k = 0; k < 32; k++) {
    const m = new FL.Match(FL.createLayout(k), 0);
    seen.add(JSON.stringify(m.layout.openings));
    for (const s of m.sites)
      assert(
        !m.layout.solids.some((b) => b.x0 < s.x && b.x1 > s.x && b.z0 < s.z && b.z1 > s.z && b.y0 < 1.6),
        FL.maps[k]
      );
    for (const slot of [0, 5])
      for (let i = 1; i <= 3; i++) {
        const a = m.units[slot];
        FL.placeSpawn(a, i, m);
        assert(a.canStand(1.83));
      }
  }
  assert.equal(seen.size, 32);
});

test('attackers can attach, traverse, mantle and descend either building on every estate', () => {
  for (let i = 24; i < 32; i++) {
    const l = FL.createLayout(i),
      m = new FL.Match(l, 0),
      a = m.player;
    const run = (ticks, ...keys) => {
      a.keys = new Set(keys);
      while (ticks--) a.step(1 / 60);
    };
    for (const r of l.roofs) {
      Object.assign(a, { x: r.x0 + 2, z: r.z1 + 0.78, yaw: 0 });
      run(24, 'Space');
      assert(a.line);
      run(9, 'KeyD');
      assert(a.x > r.x0 + 2.31);
      run(Math.ceil(((r.top - 0.12) * 60) / 4.95) + 1, 'KeyW', 'ShiftLeft');
      run(12);
      assert.equal(a.line, null);
      assert(Math.abs(a.lift - r.top) < 0.001);
      assert(a.z < r.z1);
      assert(a.canStand(1.83));
      a.z = r.z1 - 0.51;
      run(23, 'Space');
      assert(a.line);
      run(13, 'KeyS');
      assert(a.lift > 0 && a.lift < r.top);
      run(2, 'Space');
      assert(!a.line);
      run(75);
      assert.equal(a.lift, 0);
    }
    a.x = l.hx;
    a.z = l.hz;
    a.lift = l.roofs[0].top;
    run(76);
    assert(Math.abs(a.lift - 4.2) < 1e-5, FL.maps[i]);
    const def = m.units[5];
    def.x = a.x;
    def.z = l.d + 0.7;
    assert.equal(FL.edgeFor(def), null);
  }
});
test('the relay preserves rope movement and rooftop state for a guest', async (t) => {
  const api = network(t),
    host = await api('create', { op: 3, arena: 31 }),
    g = await api('join', { op: 0, code: host.code });
  const r = await api('start', host);
  const h = new FL.OnlineRound(FL.createLayout(31), r, host.slot),
    c = new FL.OnlineRound(FL.createLayout(31), r, g.slot);
  h.action();
  c.action();
  const u = h.bySlot[g.slot];
  u.x = 0;
  u.z = h.layout.d + 0.76;
  for (const [n, keys] of [
    [1, ['Space']],
    [2, ['KeyW', 'ShiftLeft']],
  ]) {
    c.player.keys = new Set(keys);
    await api('input', { ...g, data: c.controls(), seq: n * 2 });
    const f = await api('state', { ...host, data: h.snapshot(), seq: n * 2 });
    h.receive(f.inputs);
    tick(h, n === 1 ? 25 : 94);
    await api('state', { ...host, data: h.snapshot(), seq: n * 2 + 1 });
    const update = await api('input', { ...g, data: c.controls(), seq: n * 2 + 1 });
    c.sync(update.state, n * 2 + 1);
    assert.equal(!!u.line, n === 1);
    assert.equal(!!c.player.line, !!u.line);
    assert(Math.abs(c.player.lift - u.lift) < 0.001);
  }
  assert(Math.abs(u.lift - h.layout.roofs[0].top) < 1e-6);
});
test('roof plates stop shots and cameras, while the skylight is open', () => {
  const m = new FL.Match(FL.createLayout(24), 0),
    l = m.layout;
  const d = { x: 0, y: -1, z: 0 };
  assert.equal(FL.trace(l.solids, { x: 0, y: 9, z: 0 }, d).box.kind, 'roof');
  assert.equal(FL.trace(l.solids, { x: l.hx, y: 9, z: l.hz }, d).box.style, 'floor');
  const up = { x: 0, y: 1, z: 0 };
  assert.equal(FL.trace(l.solids, { x: 0, y: 1, z: 0 }, up).box.kind, 'upper');
  assert.equal(FL.trace(l.solids, { x: 0, y: 9, z: 0 }, up, 13).t, 13);
});
