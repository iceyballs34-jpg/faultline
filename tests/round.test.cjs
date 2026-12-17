'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['layout', 'motion', 'combat', 'squad', 'match']) require('../src/' + name + '.js');
const round = (op = 0) => new FL.Match(FL.createLayout(), op);
function tick(m, t) {
  for (let i = 0; i < Math.round(t * 60); i++) m.tick(1 / 60);
}
function warp(a, x, z, yaw = 0) {
  Object.assign(a, { x, z, yaw, pitch: 0 });
  a.step(0);
}
function wall(m) {
  return m.panels.find((b) => b.x === -2 && b.kind === 'drywall');
}
function isolate(m) {
  m.ai.tick = () => {};
  m.ai.prepare = () => {};
  m.action();
  return m;
}
test('every operator is selectable in a complete 5v5', () => {
  for (let op = 0; op < 6; op++) {
    const m = round(op);
    assert.equal(m.player.op.id, op);
    assert.equal(m.units.length, 10);
    assert.equal(m.units.filter((a) => a.bot).length, 9);
    assert.equal(m.units.filter((a) => a.side).length, 5);
    assert.equal(!!m.scout, op < 3);
  }
});
test('drone can jump, discover site, and loses control inside a jammer', () => {
  const m = round(),
    d = m.scout;
  m.command('Space');
  tick(m, 0.19);
  assert(d.y > 0.4);
  tick(m, 0.8);
  assert.equal(d.y, 0);
  d.x = 1.85;
  d.z = 1.3;
  d.yaw = 0.21;
  tick(m, 0.08);
  assert(m.found);
  const jammer = m.place(m.units[5], 'jammer', d);
  const z = d.z;
  d.keys.add('KeyW');
  tick(m, 0.3);
  assert(d.jammed);
  assert.equal(d.z, z);
  jammer.active = false;
  tick(m, 0.1);
  assert(!d.jammed);
});
test('prep runs for thirty seconds, bots prepare first, then control returns', () => {
  const m = round();
  tick(m, 29.95);
  assert.equal(m.phase, 'prep');
  assert(m.items.some((i) => i.kind === 'armor'));
  assert(m.panels.some((p) => p.metal));
  tick(m, 0.1);
  assert.equal(m.phase, 'action');
  assert(m.time > 149.8 && m.time <= 150);
  assert.equal(m.control, m.player);
});
test('head hit ends a target with bonus armor while a body hit costs ordinary health', () => {
  const m = isolate(round()),
    p = m.player,
    v = m.units[5];
  warp(p, -3.75, 10);
  warp(v, -3.75, 7);
  v.hp = 135;
  p.ads = 1;
  p.pitch = Math.atan2(-0.5, 3);
  FL.shoot(m, p);
  assert.equal(v.hp, 135 - p.op.damage);
  assert(p.ky > 0);
  p.cool = p.kx = p.ky = p.pitch = 0;
  FL.shoot(m, p);
  assert.equal(v.hp, 0);
  assert.equal(p.kills, 1);
  assert.equal(p.ammo, p.op.mag - 2);
  p.reload();
  tick(m, p.op.reload + 0.1);
  assert.equal(p.ammo, p.op.mag);
  assert.equal(p.reserve, p.op.mag * 5 - 2);
});
test('one shot removes only one cell and exposes a ray through it', () => {
  const m = isolate(round()),
    b = wall(m),
    origin = { x: -3.2, y: 1.66, z: 1.68 },
    dir = { x: 1, y: 0, z: 0 };
  const h = FL.trace(m.layout.solids, origin, dir);
  assert.equal(h.box, b);
  FL.damagePanel(m, b, h.point, dir);
  assert.equal(b.grid.filter((c) => !c.active).length, 1);
  assert(FL.trace(m.layout.solids, origin, dir).t > 1.4);
  assert.equal(FL.trace(m.layout.solids, { ...origin, y: 0.45 }, dir).box.parent, b);
});
test('hammer destroys nearby cover, launcher clears distant cover, both fail on metal', () => {
  for (const op of [0, 2]) {
    const m = isolate(round(op)),
      b = wall(m);
    warp(m.player, op ? -5.8 : -3, 1.5, -Math.PI / 2);
    m.command('KeyG');
    assert(b.gone);
    assert.equal(m.player.charges, m.player.op.charges - 1);
    const n = isolate(round(op)),
      other = wall(n);
    warp(n.player, -3, 1.5, -Math.PI / 2);
    assert(FL.reinforce(n, other));
    n.command('KeyG');
    FL.shoot(n, n.player);
    assert(other.active && other.metal);
  }
});
test('thermal charge pauses under jamming and then removes reinforcement', () => {
  const m = isolate(round(1)),
    b = wall(m);
  warp(m.player, -3, 1.5, -Math.PI / 2);
  assert(FL.reinforce(m, b));
  const field = m.place(m.units[5], 'jammer', { x: -2, z: 1.6 });
  m.command('KeyG');
  tick(m, 3);
  assert(b.active);
  assert(m.items.some((i) => i.jammed));
  field.active = false;
  tick(m, 2.6);
  assert(b.gone);
});
test('reinforcement is a cancellable hold with finite stock', () => {
  const m = isolate(round(3)),
    a = m.player,
    b = wall(m);
  warp(a, -3, 1.5, -Math.PI / 2);
  a.keys.add('KeyF');
  tick(m, 1);
  a.keys.clear();
  tick(m, 0.1);
  assert(!b.metal && a.use === 0);
  a.keys.add('KeyF');
  tick(m, 2.3);
  assert(b.metal && a.plates === 1);
});
test('tripwire triggers once, armor is single-use for each teammate', () => {
  const m = isolate(round(4)),
    a = m.player;
  warp(a, 2.06, 3.35, Math.PI);
  m.command('KeyG');
  const laser = m.items.find((i) => i.kind === 'laser');
  assert(laser);
  const b = m.panels.find((o) => o.x === 2.06);
  FL.damagePanel(m, b, b, a.direction(), true);
  const victim = m.units[0];
  warp(victim, 2.06, 4);
  tick(m, 0.12);
  assert.equal(victim.hp, 22);
  assert(!laser.active);
  const n = isolate(round(5));
  n.command('KeyG');
  n.player.keys.add('KeyF');
  tick(n, 1.8);
  assert.equal(n.player.hp, 135);
  const friend = n.units[6];
  warp(friend, n.player.x, n.player.z);
  assert(n.armor(friend, n.items[0]));
  assert(!n.armor(friend, n.items[0]));
});
test('plant, post-plant overtime and defusal are independent win paths', () => {
  for (const disable of [true, false]) {
    const m = isolate(round());
    warp(m.player, m.site.x, m.site.z);
    m.player.keys.add('KeyF');
    tick(m, 7.35);
    assert(!m.planted);
    tick(m, 0.31);
    assert(m.planted && m.time > 44);
    if (disable) {
      const bot = m.units[5];
      warp(bot, m.site.x, m.site.z);
      for (let i = 0; i < 76; i++) m.interact(bot, m.interaction(bot), 0.1);
      assert.equal(m.winner, 1);
    } else {
      for (const u of m.units.filter((a) => !a.side)) m.hurt(u, Infinity, m.units[5], 'test');
      assert.equal(m.winner, null);
      tick(m, 45.2);
      assert.equal(m.winner, 0);
    }
  }
});
test('clock and elimination conditions end unplanted rounds', () => {
  const m = isolate(round(3));
  m.time = 0.04;
  tick(m, 0.2);
  assert.equal(m.winner, 1);
  const n = isolate(round());
  for (const a of n.units.filter((a) => a.side)) n.hurt(a, Infinity, n.player, 'test');
  assert.equal(n.winner, 0);
});
test('navigation routes from every outdoor spawn to A before any breach', () => {
  const m = round();
  for (const u of m.units.filter((a) => !a.side)) {
    const path = m.ai.nav.path(u, m.site);
    assert(path.length);
    assert(FL.distance(m.site, path.at(-1)) < 0.5);
  }
});
test('both teams move and engage after preparation', () => {
  const m = round();
  m.action();
  tick(m, 12);
  assert(m.units.some((u) => u.side && u.bot && u.ammo < u.op.mag));
  assert(m.units.some((u) => !u.side && u.bot && u.z < 7));
});
