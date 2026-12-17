'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { app } = require('../server/relay.mjs');
const { database } = require('../server/database.mjs');
for (const name of [
  'layout',
  'venues',
  'estates',
  'motion',
  'combat',
  'operators',
  'abilities',
  'picker',
  'squad',
  'match',
  'network',
])
  require('../src/' + name + '.js');
function setup(t) {
  const DB = database(),
    worker = app('<head></head>');
  t.after(() => DB.close());
  return async function api(action, args = {}, status = 200) {
    const req = new Request('https://example.org/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...args, action }),
    });
    const res = await worker.fetch(req, { DB });
    const data = await res.json();
    assert.equal(res.status, status, data.error || action);
    return data;
  };
}
function tick(m, n) {
  for (let i = 0; i < n; i++) m.tick(1 / 60);
}
test('friend codes, mutual acceptance, host-only invitations, removal and invite expiry', async (t) => {
  const api = setup(t),
    a = await api('register'),
    b = await api('register'),
    c = await api('register');
  assert.match(a.tag, /^FAULT-[A-Z2-9]{6}$/);
  const host = await api('create', { op: 4 });
  await api('add', { ...a, other: a.tag }, 400);
  await api('friends', { ...b, secret: 'x'.repeat(36) }, 401);
  const sent = await api('add', { ...a, other: b.tag });
  assert.deepEqual(sent.people, [{ tag: b.tag, status: 'sent' }]);
  assert.equal((await api('friends', b)).people[0].status, 'pending');
  await api('invite', { ...host, ...a, other: b.tag }, 409);
  await api('accept', { ...b, other: a.tag });
  assert.equal((await api('friends', a)).people[0].status, 'friend');
  await api('invite', { ...host, ...a, other: b.tag });
  const inbox = await api('friends', b);
  assert.deepEqual(inbox.invites, [{ sender: a.tag, code: host.code }]);
  assert.equal(JSON.stringify(inbox).includes(host.token), false);
  assert.equal((await api('friends', c)).invites.length, 0);
  const guest = await api('join', { code: inbox.invites[0].code, op: 0 });
  await api('invite', { ...guest, ...b, other: a.tag }, 409);
  await api('start', host);
  assert.equal((await api('friends', b)).invites.length, 0);
  await api('remove', { ...a, other: b.tag });
  assert.equal((await api('friends', b)).people.length, 0);
});
test('room capacity, leave and rejoin, invalid access, roster lock and host shutdown', async (t) => {
  const api = setup(t),
    h = await api('create', { op: 0 }),
    { code } = h;
  const guests = await Promise.all(
    Array.from({ length: 9 }, (_, i) => api('join', { code, op: [1, 2, 6, 7, 3, 4, 5, 9, 10][i] }))
  );
  assert.deepEqual(
    guests.map((x) => x.slot),
    [1, 2, 3, 4, 5, 6, 7, 8, 9]
  );
  await api('join', { code, op: 3 }, 409);
  await api('start', guests[0], 403);
  await api('poll', { code, token: 'x'.repeat(36) }, 410);
  await api('leave', guests[3]);
  const newGuest = await api('join', { code, op: 8 });
  assert.equal(newGuest.slot, 4);
  const r = await api('start', h);
  assert.equal(r.roster.filter((x) => x !== null).length, 10);
  const m = new FL.OnlineRound(FL.createLayout(), r, h.slot);
  assert.equal(m.ai.bots.length, 0);
  await api('join', { code, op: 4 }, 409);
  await api('leave', h);
  await api('poll', newGuest, 410);
});
test('two sessions exchange drone controls, shared destruction, defender devices, pings, scores and final result', async (t) => {
  const api = setup(t),
    h = await api('create', { op: 3 }),
    g = await api('join', { code: h.code, op: 1 });
  const room = await api('start', h),
    m = new FL.OnlineRound(FL.createLayout(), room, h.slot),
    n = new FL.OnlineRound(FL.createLayout(), room, g.slot);
  let seq = 0;
  async function exchange() {
    const response = await api('input', { ...g, seq: ++seq, data: n.controls() });
    if (response.state) n.sync(response.state, response.seq);
    const host = await api('state', { ...h, seq, data: m.snapshot() });
    m.receive(host.inputs);
    assert(!JSON.stringify(host).includes(g.token));
    assert.equal(response.inputs.length, 0);
  }
  assert.equal(m.ai.bots.length, 0);
  assert.equal(m.scout, null);
  const d = m.scouts[g.slot],
    z = d.z;
  n.command('Space');
  n.scout.keys.add('KeyW');
  await exchange();
  tick(m, 16);
  tick(n, 16);
  assert(d.y > 0.1 && d.z !== z);
  m.command('KeyG');
  assert(m.items.length);
  const b = m.panels.find((x) => x.kind === 'drywall');
  FL.damagePanel(m, b, b, { x: 0, y: 0, z: -1 });
  await exchange();
  await exchange();
  const replica = n.panels[m.panels.indexOf(b)];
  assert.deepEqual(
    replica.grid.map((x) => x.active),
    b.grid.map((x) => x.active)
  );
  assert.equal(n.items.length, m.items.length);
  assert(FL.reinforce(m, b, true));
  m.action();
  await exchange();
  await exchange();
  assert(!n.scout && replica.metal);
  FL.damagePanel(m, b, b, { x: 0, y: 0, z: 1 }, true, true);
  n.command('KeyC');
  n.command('Fire');
  n.command('KeyZ');
  await exchange();
  await exchange();
  await exchange();
  assert.equal(m.bySlot[g.slot].mode, 'crouch');
  assert.equal(n.actions.length, 0);
  assert.equal(n.player.ammo, n.player.op.mag - 1);
  assert(n.pings[0]);
  assert(replica.gone);
  m.hurt(m.bySlot[g.slot], Infinity, m.player, 'Headshot');
  m.end(1, 'Test');
  await exchange();
  await exchange();
  assert.equal(n.phase, 'end');
  assert.equal(n.winner, 1);
  assert.equal(n.player.hp, 0);
  assert.equal(n.bySlot[h.slot].kills, 1);
});
test('guest defender has independent controls while host operates the drone, leaving ends a duel without AI', async (t) => {
  const api = setup(t),
    h = await api('create', { op: 2 }),
    g = await api('join', { code: h.code, op: 5 }),
    r = await api('start', h);
  const m = new FL.OnlineRound(FL.createLayout(), r, h.slot),
    n = new FL.OnlineRound(FL.createLayout(), r, g.slot);
  n.command('KeyG');
  n.player.keys.add('KeyD');
  const prev = m.bySlot[g.slot].x;
  await api('input', { ...g, data: n.controls(), seq: 1 });
  const run = async (seq) => m.receive((await api('state', { ...h, seq, data: m.snapshot() })).inputs);
  await run(1);
  tick(m, 24);
  await run(2);
  assert.equal(m.items.length, 1);
  assert.equal(m.items[0].kind, 'armor');
  assert.notEqual(m.bySlot[g.slot].x, prev);
  await api('leave', g);
  await run(3);
  assert.equal(m.bySlot[g.slot].hp, 0);
  assert.equal(m.ai.bots.length, 0);
  assert.equal(m.winner, 0);
});
test('both objectives use a single recoverable defuser and the second site accepts a full plant', () => {
  const m = new FL.Match(FL.createLayout(), 0);
  m.action();
  m.ai.tick = () => {};
  const b = m.sites[1];
  Object.assign(m.player, { x: b.x, z: b.z });
  m.player.step(0);
  m.player.keys.add('KeyF');
  tick(m, 440);
  assert(!m.planted);
  tick(m, 15);
  assert(m.planted);
  assert.equal(m.site.name, 'B');
  assert(m.time > 44);
  const bot = m.units[5];
  Object.assign(bot, { x: b.x, z: b.z });
  bot.step(0);
  assert.equal(m.interaction(bot).duration, 7.5);
  const n = new FL.Match(FL.createLayout(), 0);
  n.action();
  n.ai.tick = () => {};
  n.hurt(n.player, Infinity, n.units[5], 'test');
  assert(n.dropped);
  Object.assign(n.units[2], n.dropped);
  tick(n, 1);
  assert.equal(n.carrier, 2);
  assert(!n.dropped);
});
test('vault clearance, quiet walk and camera return', () => {
  const m = new FL.Match(FL.createLayout(), 3, () => {}, true),
    a = m.player;
  Object.assign(a, { x: 5.86, z: 4.72, yaw: 0 });
  a.step(0);
  assert(!a.tryVault());
  const window = m.panels.find((b) => b.kind === 'boards' && b.x === 5.86);
  FL.damagePanel(m, window, window, { x: 0, z: -1 }, true);
  assert(a.tryVault());
  tick(m, 36);
  assert(a.z < 3.7);
  a.keys.add('AltLeft');
  a.keys.add('KeyW');
  tick(m, 8);
  assert(a.quiet);
  assert(Math.abs(a.vz) < 2);
  m.command('Digit7');
  assert(m.view.fixed);
  const view = m.view;
  m.command('Digit6');
  assert.notEqual(m.view, view);
  m.command('Digit7');
  assert.equal(m.view, a);
});
test('all 25 online team sizes, noncontiguous seats, map and equipment replication', async (t) => {
  const api = setup(t);
  for (let a = 1; a <= 5; a++)
    for (let d = 1; d <= 5; d++) {
      const h = await api('create', { op: 78, arena: 2, kit: 59, entry: 2 }),
        { code } = h;
      await api('start', h, 409);
      await api('join', { code, op: 78 }, 409);
      for (let i = 1; i < a; i++) await api('join', { op: [0, 1, 2, 6, 7][i], code, entry: 2 });
      for (let i = 0; i < d; i++) await api('join', { op: [81, 82, 83, 3, 4][i], code, entry: 1 });
      const peek = await api('peek', { code });
      assert.deepEqual(peek.sizes, [a, d]);
      assert.equal(peek.arena, 2);
      assert.equal(peek.used.length, a + d);
      const r = await api('start', h),
        m = new FL.OnlineRound(FL.createLayout(r.arena), r, h.slot);
      assert.equal(m.units.length, a + d);
      assert.equal(m.units.filter((u) => !u.bot && !u.side).length, a);
      assert.equal(m.units.filter((u) => !u.bot && u.side).length, d);
      assert.equal(m.ai.bots.length, 0);
      assert.equal(m.player.op.weapon, 'Talon LMG');
      assert.equal(m.player.op.utility, 3);
      assert.equal(m.player.op.scope, 2);
      for (const u of m.units) {
        assert(u.canStand(1.83));
        assert(!m.units.some((b) => b !== u && FL.distance(u, b) < 0.61));
      }
      m.action();
      tick(m, 5);
      assert.equal(m.phase, 'action');
      assert.equal(m.items.length, 0);
      const n = new FL.OnlineRound(FL.createLayout(r.arena), r, 5);
      n.sync(JSON.parse(JSON.stringify(m.snapshot())), 1);
      assert.equal(n.units.length, m.units.length);
      assert.equal(n.bySlot[0].op.weapon, 'Talon LMG');
      assert.equal(n.player.op.id, 81);
    }
});
test('roster has 84 distinct specialists and all skills run, including in the online simulation', () => {
  assert.equal(FL.roster.length, 84);
  assert.equal(new Set(FL.roster.map((o) => o.name)).size, 84);
  for (const op of FL.roster) {
    assert.equal(op.side, +(op.id % 6 >= 3));
    assert(op.gadget && op.description);
    const roster = Array(10).fill(null);
    roster[0] = op.side ? 0 : op.id;
    roster[5] = op.side ? op.id : 5;
    const r = { host: op.side ? 5 : 0, roster };
    const m = new FL.OnlineRound(FL.createLayout(), r, r.host);
    m.action();
    const p = m.player;
    const panel = m.panels.find((b) => b.kind === 'drywall' && b.x === -2);
    Object.assign(p, { x: -3, z: panel.z, yaw: -Math.PI / 2, pitch: 0 });
    p.step(0);
    if (op.skill === 'wire') FL.reinforce(m, panel);
    if (['gate', 'shutter', 'beam', 'trip'].includes(op.skill) || op.id === 4) {
      const door = m.doors.find((d) => d.x === 7.8);
      Object.assign(p, { x: door.x - 0.78, z: door.z });
      p.step(0);
    }
    m.command('KeyG');
    assert(p.rover || p.charges < op.charges, op.name + ' should activate ' + op.gadget);
    tick(m, 5);
    assert(Number.isFinite(p.hp) && Number.isFinite(p.x) && Number.isFinite(p.z));
    const n = new FL.OnlineRound(FL.createLayout(), r, op.side ? 0 : 5);
    n.sync(JSON.parse(JSON.stringify(m.snapshot())), 1);
    tick(n, 5);
    assert.equal(n.items.length, m.items.length);
    assert.equal(n.bySlot[p.id].charges, p.charges);
  }
});
test('every map has two reachable sites and clear starting locations', () => {
  for (let arena = 0; arena < 32; arena++) {
    const m = new FL.Match(FL.createLayout(arena), 0);
    for (const u of m.units) {
      assert(u.canStand(1.83));
      for (const s of m.sites) assert(m.ai.nav.path(u, s).length > 0);
    }
  }
});
test('exiting a remote rover returns movement to the operator and stops the rover', async (t) => {
  const api = setup(t),
    h = await api('create', { op: 3 }),
    g = await api('join', { code: h.code, op: 8 });
  const room = await api('start', h),
    m = new FL.OnlineRound(FL.createLayout(), room, h.slot),
    n = new FL.OnlineRound(FL.createLayout(), room, g.slot);
  const a = m.bySlot[g.slot],
    orig = a.z;
  m.action();
  n.action();
  n.command('KeyG');
  m.receive([[g.slot, 1, 0, n.controls()]]);
  assert(a.rover);
  n.cameraFeed.keys.add('KeyW');
  m.receive([[g.slot, 2, 0, n.controls()]]);
  tick(m, 12);
  assert.equal(a.z, orig);
  assert.notEqual(a.rover.z, orig);
  const rv = a.rover.z;
  n.command('Digit7');
  n.player.keys.add('KeyW');
  m.receive([[g.slot, 3, 0, n.controls()]]);
  tick(m, 20);
  assert.equal(a.rover.z, rv);
  assert.notEqual(a.z, orig);
});
