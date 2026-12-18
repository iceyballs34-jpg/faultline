'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
function lib(src, key) {
  return vm.runInThisContext(
    '(function(){' +
      fs.readFileSync(__dirname + '/../vendor/' + src + '.min.js', 'utf8') +
      '\nreturn ' +
      key +
      ';})()'
  );
}
const T = lib('three', 'THREE'),
  C = lib('cannon', 'CANNON');
for (const p of [
  'layout',
  'venues',
  'estates',
  'motion',
  'materials',
  'hall',
  'killhouse',
  'combat',
  'operators',
  'models',
  'armory',
  'emblems',
])
  require('../src/' + p + '.js');
function check(model) {
  let vertices = 0;
  model.traverse((n) => {
    if (!n.isMesh) return;
    const a = n.geometry.attributes;
    vertices += a.position.count;
    for (const prop of ['position', 'normal', 'color', 'uv']) {
      const data = a[prop];
      if (!data) continue;
      assert(data.array.every(Number.isFinite), 'invalid ' + prop);
    }
    assert(n.material);
  });
  return vertices;
}
test('3D operators and equipment have finite vertex data at both detail settings', () => {
  for (const fast of [true, false]) {
    FL.fast = fast;
    const kit = FL.kit(T);
    const checked = new Set();
    assert.equal(new Set(FL.roster.map((o) => o.icon)).size, 84);
    for (const o of FL.roster) {
      assert(check(FL.signature(kit, o)) > 0);
      assert.equal(o.iconSize, 512);
      for (let i = 0; i < 10; i++) {
        const gun = FL.equipped(o, FL.primaryCode(i));
        if (checked.has(gun.weapon)) continue;
        checked.add(gun.weapon);
        assert(check(kit.pulse(gun, true)) > 40);
      }
      const op = FL.equipped(o, o.id % 15);
      assert(check(kit.unit(op)) > 500);
      assert(check(kit.pulse(op, true)) > 40);
      for (const gun of FL.sidearms(o.id)) assert(check(kit.pulse({ ...op, ...gun }, true)) > 40);
    }
    assert.equal(checked.size, 35);
    for (const item of ['camera', 'flashbang', 'probe']) assert(check(kit.device({ kind: item })) > 30);
    assert(check(kit.drone()) > 50);
    assert(check(kit.roller()) > 50);
    assert(check(kit.objective()) > 30);
  }
});
test('all map meshes build and reset using Three geometry and Cannon static shapes', () => {
  globalThis.matchMedia = () => ({ matches: false });
  // Textures normally painted by the canvas are irrelevant to mesh construction.
  const base = new T.MeshLambertMaterial();
  FL.createMaterials = () => ({
    mats: new Proxy({}, { get: () => base }),
    plate: () => 'text',
    label: () => 'text',
  });
  for (let i = 0; i < FL.maps.length; i++) {
    FL.fast = !!(i % 2);
    const l = FL.createLayout(i);
    const world = FL.createKillhouse(T, C, { shadowMap: {} }, l);
    assert(check(world.scene) > 1000);
    world.reset();
  }
});
