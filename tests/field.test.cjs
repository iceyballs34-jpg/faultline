'use strict';
const assert = require('node:assert/strict'),
  test = require('node:test');
const { EventEmitter } = require('node:events');
for (const module of [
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
  'direct',
])
  require('../src/' + module + '.js');
function run(a, n, ...keys) {
  a.keys = new Set(keys);
  for (let i = 0; i < n; i++) a.step(1 / 60);
}
test('V strikes a single cell even in free roam, only G swings the hammer', () => {
  for (const practice of [true, false])
    for (const op of [0, 1, 2, 5, 21]) {
      const log = [],
        m = new FL.Match(FL.createLayout(0), op, (event) => log.push(event), practice);
      m.action();
      const a = m.player;
      Object.assign(a, { x: 2.06, z: 5.2, yaw: 0, pitch: 0 });
      a.step(0);
      const b = m.panels.find((p) => p.x === 2.06);
      const charges = a.charges;
      m.command('KeyV');
      assert.equal(log.filter((n) => n === 'melee').length, 1);
      assert(!log.includes('swing'));
      assert(!b.gone);
      assert.equal(b.grid.filter((c) => !c.active).length, 1);
      assert.equal(a.charges, charges);
      if (op === 0) {
        a.tick(0.56);
        a.pitch = -0.32;
        m.command('KeyG');
        assert(b.gone);
        assert(log.includes('swing'));
      }
    }
});
test('melee is occluded, close range and records dealt damage', () => {
  const m = new FL.Match(FL.createLayout(), 0);
  m.action();
  const a = m.player,
    b = m.units[5];
  Object.assign(a, { x: 2.06, z: 4.68, yaw: 0, pitch: 0 });
  a.step(0);
  Object.assign(b, { x: 2.06, z: 3.43 });
  b.step(0);
  m.command('KeyV');
  assert.equal(b.hp, 100);
  a.tick(0.6);
  a.z = 7;
  b.z = 6;
  a.step(0);
  b.step(0);
  m.command('KeyV');
  assert.equal(b.hp, 45);
  assert.equal(a.damageDone, 55);
});
test('upper rooms can be reached by stairs up and down, and through a rappel window', () => {
  for (let i = 24; i < 32; i++) {
    const l = FL.createLayout(i),
      m = new FL.Match(l, 0);
    m.action();
    const a = m.player;
    Object.assign(a, { x: -1.5, z: 4.32, yaw: 0 });
    run(a, 159, 'KeyW');
    assert(a.z < -4.3 && Math.abs(a.lift - 4.2) < 0.01, [i, a.z, a.lift]);
    run(a, 170, 'KeyS');
    assert(a.z > 3.55 && a.lift === 0, [i, a.z, a.lift]);
    Object.assign(a, { x: 0, z: l.d + 0.73, yaw: 0, vx: 0, vz: 0 });
    run(a, 26, 'Space');
    run(a, 94, 'KeyW');
    assert(a.line);
    m.command('KeyC');
    assert(!a.line && a.z < l.d && a.lift === 4.2);
  }
});
test('all 84 operators have ten distinct primaries, three sidearms and an extra skill', () => {
  const weapons = new Set(),
    powers = new Set();
  for (const op of FL.roster) {
    const names = new Set();
    for (let i = 0; i < 10; i++) {
      const code = FL.primaryCode(i) + 55 + 60 * FL.sidearms(op.id).findIndex((w) => w.pellets > 1);
      const a = new FL.Unit(FL.createLayout(), 0, op.id, [0, 0, 0], false);
      FL.equipKit(a, code);
      assert.equal(a.op.scope, 2);
      assert.equal(a.op.utility, 3);
      assert(a.weapons[1].pellets > 1);
      names.add(a.op.weapon);
      weapons.add(a.op.weapon);
      powers.add(a.op.power);
    }
    assert.equal(names.size, 10, op.name);
  }
  assert.equal(weapons.size, 35);
  assert.equal(powers.size, 12);
});
test('an intact barricade permits the new drone while blocking a prone player', () => {
  const m = new FL.Match(FL.createLayout(), 0);
  m.ai.tick = () => {};
  const a = m.player,
    d = m.scout;
  Object.assign(a, { x: 2.06, z: 5.04, yaw: 0, mode: 'prone' });
  Object.assign(d, { x: a.x, z: a.z, yaw: 0 });
  d.keys.add('KeyW');
  for (let i = 0; i < 22; i++) d.tick(1 / 60, m);
  run(a, 98, 'KeyW');
  assert(a.z > 4.25);
  assert(d.z < 3.8, d.z);
});
test('defender can shoot a drone, spectators cycle surviving feeds independently, then resume action', () => {
  const m = new FL.Match(FL.createLayout(), 0),
    a = m.units[5],
    d = m.scout;
  Object.assign(a, { x: -3, z: 11, yaw: 0, pitch: 0, ads: 1, bot: false });
  a.step(0);
  Object.assign(d, { x: -3, z: 9.7 });
  d.tick(0, m);
  FL.shoot(m, a, FL.vec(a.origin(), d.view));
  assert(d.destroyed);
  assert.equal(a.drones, 1);
  const first = m.view;
  assert.notEqual(first, d);
  m.command('KeyE');
  assert.notEqual(first, m.view);
  assert.notEqual(m.control, m.view);
  m.action();
  assert.equal(m.view, m.player);
  m.command('Digit7');
  assert(m.cameraFeed);
  m.command('Digit7');
  assert(!m.cameraFeed);
});
test('online observers receive scout movement, losses and operator stats', () => {
  const r = { host: 5, roster: [0, 1, 2, null, null, 3, 4, null, null, null] },
    h = new FL.OnlineRound(FL.createLayout(), r, 5),
    g = new FL.OnlineRound(FL.createLayout(), r, 0);
  h.scouts[1].x = 8;
  h.smashDrone(h.scouts[0], h.player);
  g.sync(JSON.parse(JSON.stringify(h.snapshot())), 1);
  assert.equal(g.view.x, 8);
  assert.equal(g.view.ownerId, 1);
  g.command('Digit6');
  assert.equal(g.view.ownerId, 2);
  h.action();
  h.hurt(h.units[0], Infinity, h.player, 'Headshot');
  g.sync(JSON.parse(JSON.stringify(h.snapshot())), 2);
  assert.equal(g.bySlot[5].kills, 1);
  assert.equal(g.bySlot[5].headshots, 1);
  assert.equal(g.bySlot[5].damageDone, 100);
  assert.equal(g.view, g.bySlot[1]);
});
test('direct lobby authenticates seats by connection and runs the game without bots', () => {
  const code = 'D0ABCDEF',
    p = { action: 'create', op: 0, arena: 27, kit: 358 };
  const room = FL.directRoom(code, p);
  room.query(null, p);
  const guests = Array.from({ length: 9 }, () => ({}));
  for (const [i, op] of [1, 2, 6, 7, 3, 4, 5, 9, 10].entries()) room.query(guests[i], { action: 'join', op });
  assert.throws(() => room.query({}, { action: 'join', op: 8 }));
  assert.throws(() => room.query(guests[0], { action: 'start' }));
  const setup = room.query(null, { action: 'start' });
  const m = new FL.OnlineRound(FL.createLayout(27), setup, 0);
  assert.equal(m.units.length, 10);
  assert.equal(m.ai.bots.length, 0);
  room.query(null, { action: 'state', seq: 1, data: m.snapshot() });
  for (const [i, g] of guests.entries()) {
    const res = room.query(g, { action: 'input', seq: 1, data: { keys: ['KeyW'], actions: [[1, 'KeyU']] } });
    assert.equal(res.state.units.length, 10);
  }
  const f = room.query(null, { action: 'state', seq: 2, data: m.snapshot() });
  assert.equal(f.inputs.length, 9);
});
test('direct transport exchanges room requests with isolated clients over paired JSON channels', async (t) => {
  const peers = new Map();
  class Channel extends EventEmitter {
    send(p) {
      queueMicrotask(() => this.link.emit('data', JSON.parse(JSON.stringify(p))));
    }
    close() {
      this.open = false;
    }
  }
  globalThis.Peer = class extends EventEmitter {
    constructor(id) {
      super();
      this.id = id || crypto.randomUUID();
      peers.set(this.id, this);
      queueMicrotask(() => this.emit('open', this.id));
    }
    connect(id, opts) {
      const local = new Channel(),
        other = new Channel();
      local.link = other;
      other.link = local;
      other.label = opts.label;
      queueMicrotask(() => {
        local.open = other.open = true;
        peers.get(id).emit('connection', other);
        local.emit('open');
      });
      return local;
    }
    destroy() {
      peers.delete(this.id);
    }
  };
  t.after(() => delete globalThis.Peer);
  const host = FL.directTransport(),
    client = FL.directTransport();
  const { code } = await host({ action: 'create', op: 3, kit: 332, arena: 25 });
  assert.match(code, /^D0[A-Z2-9]{6}$/);
  assert.equal((await client({ action: 'peek', code })).arena, 25);
  assert.equal((await client({ action: 'join', code, op: 0, kit: 28 })).slot, 0);
  const room = await host({ action: 'start', code });
  assert.equal(room.stage, 'live');
  const h = new FL.OnlineRound(FL.createLayout(25), room, 5);
  const c = new FL.OnlineRound(FL.createLayout(25), room, 0);
  await host({ action: 'state', code, data: h.snapshot(), seq: 1 });
  const state = await client({ action: 'input', code, data: c.controls(), seq: 1 });
  c.sync(state.state, state.seq);
  assert.equal(state.state.phase, 'prep');
  await client({ action: 'leave', code });
  await host({ action: 'leave', code });
});

test('AI takes the second floor through a window and returns by the staircase on all eight estates', () => {
  for (let i = 24; i < 32; i++) {
    const m = new FL.Match(FL.createLayout(i), 0);
    m.action();
    const a = m.units[3];
    let climbed = false,
      entered = false;
    for (let k = 0; k < 1500 && !a.upperDone; k++) {
      m.elapsed += 1 / 60;
      m.age += 1 / 60;
      m.ai.upperRoute(a, 1 / 60);
      if (a.line) climbed = true;
      if (!a.line && a.lift >= 4.19) entered = true;
    }
    assert(climbed && entered && a.upperDone && a.lift === 0, FL.maps[i]);
  }
});
test('the extra action is separate from primary charges and has a cooldown', () => {
  const m = new FL.Match(FL.createLayout(), 0);
  m.action();
  const a = m.player;
  const charge = a.charges;
  m.command('KeyU');
  assert.equal(a.boost, 6);
  assert.equal(a.charges, charge);
  a.tick(0.5);
  m.command('KeyU');
  assert.equal(a.boost, 5.5);
  assert.equal(a.powerTime, 41.5);
});
test('a guest can deploy an action-phase camera drone and the host can destroy it', () => {
  const room = { host: 5, roster: [0, 1, null, null, null, 3, null, null, null, null] };
  const h = new FL.OnlineRound(FL.createLayout(), room, 5),
    c = new FL.OnlineRound(FL.createLayout(), room, 0);
  h.action();
  c.action();
  c.command('Digit7');
  c.cameraFeed.keys.add('KeyW');
  h.receive([[0, 1, 0, c.controls()]]);
  for (let j = 0; j < 20; j++) h.tick(1 / 60);
  assert(h.fieldScouts[0].z < h.bySlot[0].z);
  h.fieldScouts[1] = h.makeScout(h.bySlot[1]);
  h.smashDrone(h.fieldScouts[0], h.player);
  c.sync(JSON.parse(JSON.stringify(h.snapshot())), 2);
  assert.equal(c.view.ownerId, 1);
  c.command('Digit7');
  assert.equal(c.view, c.player);
});
