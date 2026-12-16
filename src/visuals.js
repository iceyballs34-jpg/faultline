'use strict';
(() => {
  function visuals(T, renderer, world, camera) {
    const kit = FL.kit(T),
      stage = new T.Scene(),
      hands = new T.Scene(),
      space = new T.Group(),
      decals = [],
      lines = [],
      inventory = new Map(),
      actors = new Map();
    world.add(space);
    const lens = new T.PerspectiveCamera(38, 1, 0.03, 12),
      pov = new T.PerspectiveCamera(65, 1, 0.01, 3);
    renderer.autoClear = false;
    const studio = new T.Group();
    stage.add(studio);
    stage.background = new T.Color(0x14212d);
    const opCache = new Map(),
      viewCache = new Map();
    const wheel = kit.drone(),
      site = kit.objective();
    hands.add(wheel);
    const beacon = kit.build((b, c, e) => {
      b(0x182530, 0, 0.089, 0, 0.48, 0.18, 0.36);
      e(0x52fccc, 0, 0.18, 0, 0.311, 0.017, 0.186);
    });
    for (const room of [stage, hands]) {
      room.add(new T.HemisphereLight(0xf1f7ff, 0x74809c, 1.95));
      for (const [color, x, y, z, p] of [
        [0xc0e9ff, 4, 3, 2, 2.93],
        [0xffdcb3, -3, 2, 1, 1.9],
        [0x78afff, 1, 2, -3, 4.5],
      ]) {
        const key = new T.DirectionalLight(color, p);
        key.position.set(x, y, z);
        room.add(key);
      }
    }
    const ring = new T.Mesh(
      new T.RingGeometry(1.55, 1.59, 56),
      new T.MeshBasicMaterial({ color: 0xffad39, side: T.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    const glow = new T.Mesh(new T.OctahedronGeometry(0.073), new T.MeshBasicMaterial({ color: 0xffbd55 }));
    hands.add(glow);
    const stamp = new T.CircleGeometry(0.042, 10),
      stampMat = new T.MeshBasicMaterial({ color: 0x191719, polygonOffset: true, polygonOffsetFactor: -3 });
    const trailGeo = new T.BoxGeometry(1, 1, 1);
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.384, 14),
      new T.MeshBasicMaterial({ color: 0x020305, transparent: true, opacity: 0.45, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    const propShadow = new Map();
    let view = null,
      select = null,
      hammerTime = 0;
    const hammer = kit.build((b, c, e) => {
      c(0x394555, 0, 0, 0, 0.051, 0.64, 0.051);
      b(0x222d39, 0, 0.29, 0, 0.29, 0.148, 0.146);
      for (const s of [-1, 1]) {
        b(0x657a8e, 0.14 * s, 0.29, 0, 0.065, 0.18, 0.16);
        e(0xff7621, 0.089 * s, 0.29, 0, 0.024, 0.155, 0.152);
      }
    });
    hands.add(hammer);
    function clear() {
      for (const mesh of inventory.values()) mesh.traverse((n) => n.geometry?.dispose());
      inventory.clear();
      actors.clear();
      propShadow.clear();
      decals.length = 0;
      for (const t of lines) t.material.dispose();
      lines.length = 0;
      space.clear();
      hammerTime = 0;
      if (view) hands.remove(view);
      view = null;
    }
    function outfit(op) {
      if (!viewCache.has(op.id)) viewCache.set(op.id, kit.pulse(op, true));
      const next = viewCache.get(op.id);
      if (next === view) return;
      if (view) hands.remove(view);
      view = next;
      hands.add(view);
    }
    function actor(op) {
      if (!opCache.has(op.id)) opCache.set(op.id, kit.unit(op));
      const source = opCache.get(op.id);
      // Clone meshes while keeping role-specific geometry shared.
      const g = new T.Group(),
        torso = source.children[0].clone(),
        legs = source.children.slice(1).map((x) => x.clone());
      g.add(torso, ...legs);
      g.userData = { legs, torso, head: torso.children[1], held: torso.children[2] };
      return g;
    }
    function start(m) {
      clear();
      for (const a of m.units) {
        const g = actor(a.op);
        actors.set(a, g);
        space.add(g);
        const shade = shadow.clone();
        space.add(shade);
        propShadow.set(a, shade);
      }
      if (!m.practice) {
        space.add(site, ring, beacon);
        site.position.set(m.site.x, 0, m.site.z);
        ring.position.set(m.site.x, 0.021, m.site.z);
        beacon.position.set(m.site.x - 0.45, 0.018, m.site.z + 0.38);
      }
      outfit(m.player.op);
    }
    function event(name, data, m) {
      if (name === 'device') {
        const i = data.item,
          mesh = kit.device(i);
        mesh.position.set(i.x, i.y, i.z);
        if (i.door?.axis === 'z' || i.panel?.axis === 'z') mesh.rotation.y = -Math.PI / 2;
        space.add(mesh);
        inventory.set(i, mesh);
      }
      if (name === 'decal') {
        const mark = new T.Mesh(stamp, stampMat),
          p = data.point,
          n = data.normal;
        mark.position.set(p.x + n.x * 0.012, p.y + n.y * 0.012, p.z + n.z * 0.012);
        mark.lookAt(p.x + n.x, p.y + n.y, p.z + n.z);
        mark.userData.box = data.box;
        space.add(mark);
        decals.push(mark);
        if (decals.length > 96) space.remove(decals.shift());
      }
      if (name === 'swing' && data.a === m.focus) hammerTime = 0.36;
      if (name === 'shot' || name === 'launch' || name === 'burst') {
        const burst = name === 'burst',
          bright = name !== 'shot';
        const line = new T.Mesh(
          trailGeo,
          new T.MeshBasicMaterial({
            color: bright ? 0xffa232 : data.a.side ? 0x8ce3ff : 0xffc88b,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
          })
        );
        if (burst) {
          line.position.copy(data.point);
          line.rotation.set(0.54, 0.82, 0.19);
        } else {
          const from = new T.Vector3().copy(data.o),
            end = new T.Vector3().copy(data.end);
          from.y -= 0.19;
          from.x += Math.cos(data.a.yaw) * 0.18;
          from.z -= Math.sin(data.a.yaw) * 0.18;
          const width = bright ? 0.042 : 0.009;
          line.scale.set(width, width, from.distanceTo(end) * 0.84);
          line.position.lerpVectors(from, end, 0.57);
          line.lookAt(end);
        }
        line.userData = { life: burst ? 0.24 : 0.065, burst };
        space.add(line);
        lines.push(line);
      }
    }
    function preview(op, t) {
      if (select?.userData.id !== op.id) {
        studio.clear();
        select = actor(op);
        select.userData.id = op.id;
        studio.add(select);
      }
      lens.aspect = camera.aspect;
      lens.updateProjectionMatrix();
      lens.position.set(0, 1.325, 1.91);
      studio.position.x = lens.aspect * 0.29;
      studio.rotation.y = 2.68 + 0.13 * Math.sin(t * 0.49);
      studio.position.y = 0.007 * Math.sin(t * 2);
      select.userData.head.rotation.y = 0.08 * Math.sin(t * 0.73);
      if (camera.aspect < 0.86) {
        studio.position.x = 0.055;
        studio.position.y = -0.005;
        lens.position.set(0, 1.11, 2.35);
      }
      renderer.clear();
      renderer.render(stage, lens);
    }
    function render(m, dt, t) {
      renderer.clear();
      if (!m) {
        renderer.render(world, camera);
        return;
      }
      const focus = m.view;
      beacon.visible = m.planted;
      for (const [a, g] of actors) {
        const u = g.userData,
          walk = a.wave * Math.sin(a.stride);
        g.visible = focus !== a && (!m.scout || FL.distance(focus, a) > 0.53);
        g.rotation.y = a.yaw;
        g.position.set(a.x, 0, a.z);
        const shade = propShadow.get(a);
        shade.visible = g.visible;
        shade.position.set(a.x, 0.024, a.z);
        g.scale.y = a.eye / 1.66;
        if (!a.hp) g.scale.y = 0.102;
        u.torso.rotation.z = a.view.roll;
        u.head.rotation.x = a.pitch;
        u.legs[0].rotation.x = walk * 0.53;
        u.legs[1].rotation.x = -walk * 0.53;
        u.torso.position.y = 0.88 + Math.abs(walk) * 0.045;
        u.held.rotation.y = a.target?.hp ? -0.33 : -0.79;
        u.held.rotation.x = a.reloadTime ? -0.64 : -0.06 + a.kick * 0.13;
      }
      for (const [item, g] of inventory) g.visible = item.active;
      for (const decal of decals) if (decal.userData.box && !decal.userData.box.active) decal.visible = false;
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i],
          meta = line.userData;
        meta.life -= dt;
        if (meta.life <= 0) {
          space.remove(line);
          line.material.dispose();
          lines.splice(i, 1);
          continue;
        }
        line.material.opacity = Math.min(0.84, meta.life * 9);
        if (meta.burst) line.scale.setScalar(1.65 - meta.life * 5);
      }
      renderer.render(world, camera);
      renderer.clearDepth();
      pov.aspect = camera.aspect;
      pov.updateProjectionMatrix();
      const scout = !!m.scout;
      wheel.visible = scout;
      if (scout) {
        wheel.rotation.z = Math.sin(focus.stride) * 0.018;
        wheel.position.y = -0.025;
      }
      hammerTime = Math.max(0, hammerTime - dt);
      hammer.visible = hammerTime > 0;
      const swing = Math.sin((Math.PI * hammerTime) / 0.36);
      hammer.position.set(0.25 - 0.23 * swing, -0.45 + 0.18 * swing, -0.47);
      hammer.rotation.set(-swing * 1.23, 1.2, -0.37 + 0.83 * swing);
      view.visible = glow.visible = false;
      if (!scout && focus.hp > 0) {
        outfit(focus.op);
        view.visible = !hammer.visible;
        const a = focus.ads,
          k = focus.kick,
          v = 1 - a;
        const bounce = focus.wave * v;
        const r = focus.reloadTime ? Math.sin((Math.PI * focus.reloadTime) / focus.op.reload) : 0;
        const sprint = focus.sprinting ? 0.13 : 0;
        const lateral = Math.min(0.158, pov.aspect * 0.12);
        view.position.set(
          lateral * v + Math.cos(focus.stride) * 0.012 * bounce + r * 0.06,
          -0.161 -
            0.119 * v -
            0.095 * r -
            sprint * 0.5 +
            Math.sin(focus.stride * 2) * 0.008 * bounce -
            Math.min(0.23, focus.use * 0.6),
          -0.586 + 0.127 * a + k * 0.043
        );
        view.rotation.set(
          0.04 * v + k * 0.062 - 0.48 * r - sprint,
          0.116 * v + 0.28 * r + sprint * 2.8,
          -0.043 * v - 0.79 * r + focus.lean * 0.055 * v,
          'YXZ'
        );
        glow.visible = !!focus.flash && view.visible;
        glow.position.set(0, 0.026, -0.48).applyEuler(view.rotation).add(view.position);
        glow.rotation.set(t * 51, t * 32, 0);
        glow.scale.set(1, 1, 1.83);
      }
      renderer.render(hands, pov);
    }
    return { start, clear, event, preview, render };
  }
  FL.visuals = visuals;
})();
