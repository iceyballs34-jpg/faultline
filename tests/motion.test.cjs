'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/layout.js');
require('../src/motion.js');
function setup(x, z, yaw = 0) {
  const layout = FL.createLayout();
  const player = new FL.Motion(layout);
  if (x !== undefined) Object.assign(player, { x, z, yaw });
  const walk = (seconds, ...codes) => {
    player.keys = new Set(codes);
    for (let i = 0; i < Math.round(seconds * 120); i++) player.step(1 / 120);
  };
  return { player, layout, walk };
}
test('all twelve marked surfaces begin solid and can be targeted', () => {
  const { layout } = setup();
  const panels = layout.solids.filter((b) => b.breakable);
  assert.equal(panels.length, 12);
  for (const panel of panels) {
    const dx = panel.axis === 'x' ? 0 : 1,
      dz = 1 - dx;
    for (const s of [1, -1]) {
      const origin = { x: panel.x + s * dx * 0.6, y: panel.y, z: panel.z + s * dz * 0.6 };
      assert.equal(FL.pick(layout.solids, origin, { x: -s * dx, y: 0, z: -s * dz }), panel);
    }
  }
});
test('a straight walk from spawn faces the barricade and breaking opens the doorway', () => {
  const { player: p, walk, layout } = setup();
  walk(2.55, 'KeyW');
  const panel = FL.pick(layout.solids, p.view, { x: -Math.sin(p.yaw), y: 0, z: -Math.cos(p.yaw) });
  assert.equal(panel?.kind, 'boards');
  assert(p.z > 4.3);
  panel.active = false;
  p.yaw = 0;
  walk(0.43, 'KeyW');
  assert(p.z < 3.6);
});
test('solid wall occludes a target', () => {
  const { layout } = setup();
  const hit = FL.pick(layout.solids, { x: -0.6, y: 1.3, z: 5 }, { x: 0, y: 0, z: -1 });
  assert(hit && !hit.breakable);
});
test('sprint requires forward movement and releases on lean or stance change', () => {
  const { player: p, walk } = setup(-4, 4);
  walk(0.1, 'ShiftLeft', 'KeyD');
  assert(!p.sprinting);
  walk(0.2, 'ShiftLeft', 'KeyW');
  assert(p.sprinting);
  walk(0.1, 'ShiftLeft', 'KeyQ', 'KeyW');
  assert(!p.sprinting);
  assert(p.view.roll > 0);
  p.toggle('crouch');
  walk(0.2, 'ShiftLeft', 'KeyW');
  assert(!p.sprinting);
  assert(p.eye < 1.2);
  assert(p.toggle('prone'));
  walk(0.3);
  assert(p.eye < 0.5);
  assert(p.toggle('prone'));
  assert.equal(p.mode, 'stand');
});
test('prone passage blocks rising until both shoulders are clear', () => {
  const { player: p, walk } = setup(-5, 2.6, Math.PI / 2);
  walk(0.6, 'KeyW');
  assert(p.x > -6.01);
  p.toggle('crouch');
  walk(0.4, 'KeyW');
  assert(p.x > -6.01);
  p.toggle('prone');
  walk(0.23);
  walk(0.42, 'KeyW');
  assert(Math.abs(p.x + 6.4) < 0.2);
  assert(!p.toggle('prone'));
  assert(!p.toggle('crouch'));
  walk(0.65, 'KeyW');
  assert(p.x < -6.84);
  assert(p.toggle('prone'));
});
test('crouch passage blocks a standing operator', () => {
  const { player: p, walk } = setup(1.75, -1.8, -Math.PI / 2);
  walk(0.46, 'KeyW');
  assert(p.x < 2.6);
  p.toggle('crouch');
  walk(0.18);
  walk(0.25, 'KeyW');
  assert(!p.toggle('crouch'));
  walk(0.4, 'KeyW');
  assert(p.x > 3.5);
  assert(p.toggle('crouch'));
});
test('leaning into a partition cannot move the eye through it', () => {
  const { player: p, walk } = setup(-2.44, 3.41);
  walk(0.54, 'KeyE');
  assert(p.view.x <= -2.239);
  assert(p.view.roll < 0);
  walk(0.7, 'KeyQ');
  assert(p.view.x < -2.82);
  assert(p.view.roll > 0);
});
test('low frame rate cannot skip the door or the exterior', () => {
  const { player: p, layout } = setup(2.06, 6);
  p.keys = new Set(['ShiftLeft', 'KeyW']);
  p.step(0.8);
  assert(p.z >= 4.35);
  p.keys = new Set(['KeyS']);
  p.step(5);
  assert(p.z < 12.74);
  for (const b of layout.solids) if (b.breakable) b.active = false;
  p.reset();
  assert.equal(p.x, layout.spawn.x);
  assert.equal(p.keys.size, 0);
});
