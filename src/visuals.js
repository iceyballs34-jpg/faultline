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
    const wheels = Array.from({ length: 5 }, () => kit.roller());
    const wheel = kit.drone(),
      site = kit.objective();
    wheel.scale.setScalar(0.74 * FL.scoutSize.scale);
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
    const ringB = ring.clone(),
      siteB = site.clone(),
      drop = beacon.clone();
    ringB.material = ring.material.clone();
    ringB.material.color.setHex(0x6ddffa);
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
      meleeTime = 0,
      hammerTime = 0;
    const hammer = FL.signature(kit, FL.roster[0]);
    hands.add(hammer);
    const fist = kit.build((b, c) => {
      c(0x394147, 0.06, -0.12, 0.11, 0.144, 0.39, 0.152, 0.33, 0.82);
      b(0x161d26, 0, 0.015, -0.02, 0.169, 0.155, 0.165, 0.18, -0.16);
      b(0x465461, 0, 0.058, -0.035, 0.158, 0.079, 0.094);
      for (let j = 0; j < 4; j++)
        b(0x303943, -0.058 + j * 0.039, 0.008, -0.096, 0.035, 0.115, 0.067, 0.04, -0.19);
      b(0x1e2732, -0.077, -0.014, -0.036, 0.051, 0.066, 0.139, 0.29, 0.24);
    });
    hands.add(fist);
    function clear() {
      for (const mesh of inventory.values())
        if (!mesh.userData.shared)
          mesh.traverse((n) => {
            n.geometry?.dispose();
            if (n.userData.special) n.material?.dispose();
          });
      inventory.clear();
      for (const g of actors.values()) {
        g.userData.sidearm?.traverse((n) => n.geometry?.dispose());
        g.userData.shield.traverse((n) => n.geometry?.dispose());
        g.userData.heat.geometry.dispose();
        g.userData.rope.geometry.dispose();
        g.userData.rope.material.dispose();
        g.userData.heat.material.dispose();
      }
      actors.clear();
      propShadow.clear();
      decals.length = 0;
      for (const t of lines) t.material.dispose();
      lines.length = 0;
      space.clear();
      hammerTime = meleeTime = 0;
      if (view) hands.remove(view);
      view = null;
    }
    function outfit(op) {
      const key = [op.id, op.gun, op.scope].join('-');
      if (!viewCache.has(key)) {
        viewCache.set(key, kit.pulse(op, true));
        cap(viewCache, 8);
      }
      const next = viewCache.get(key);
      if (next === view) return;
      if (view) hands.remove(view);
      view = next;
      hands.add(view);
    }
    function cap(cache, limit) {
      if (cache.size <= limit) return;
      const [key, mesh] = cache.entries().next().value;
      mesh.traverse((n) => n.geometry?.dispose());
      cache.delete(key);
    }
    function actor(op) {
      const key = [op.id, op.gun, op.scope].join('-');
      if (!opCache.has(key)) {
        opCache.set(key, kit.unit(op));
        cap(opCache, 14);
      }
      const source = opCache.get(key);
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
      space.add(...wheels);
      for (const a of m.units) {
        const g = actor(a.op);
        const shield = kit.build((b, c, e) => {
          b(0x2a3542, 0, 0, 0, 0.755, 1.03, 0.107);
          b(0x354851, 0, 0.41, 0, 0.755, 0.25, 0.15);
          e(a.op.color, 0, 0.372, -0.08, 0.45, 0.035, 0.03);
        });
        shield.position.set(0, 1.04, -0.6);
        shield.visible = false;
        g.add(shield);
        g.userData.shield = shield;
        const heat = new T.Mesh(
          new T.SphereGeometry(0.31, 8, 6),
          new T.MeshBasicMaterial({ color: 0xffd74d })
        );
        heat.position.y = 1.21;
        heat.scale.y = 2;
        heat.visible = false;
        g.add(heat);
        g.userData.heat = heat;
        g.userData.rifle = g.userData.held;
        if (a.weapons) {
          const other = kit.pulse(a.weapons[1], false);
          other.position.copy(g.userData.held.position);
          other.rotation.copy(g.userData.held.rotation);
          g.userData.torso.add(other);
          g.userData.sidearm = other;
          other.visible = false;
        }
        const rope = new T.Mesh(
          new T.CylinderGeometry(0.014, 0.014, 1, 8),
          new T.MeshBasicMaterial({ color: 0x242c30 })
        );
        rope.visible = false;
        g.userData.rope = rope;
        space.add(rope);
        actors.set(a, g);
        space.add(g);
        const shade = shadow.clone();
        space.add(shade);
        propShadow.set(a, shade);
      }
      if (!m.practice) {
        space.add(site, ring, beacon, siteB, ringB, drop);
        siteB.position.set(m.sites[1].x, 0, m.sites[1].z);
        ringB.position.set(m.sites[1].x, 0.021, m.sites[1].z);
        site.position.set(m.site.x, 0, m.site.z);
        ring.position.set(m.site.x, 0.021, m.site.z);
        beacon.position.set(m.site.x - 0.45, 0.018, m.site.z + 0.38);
      }
      outfit(m.player.op);
    }
    function event(name, data, m) {
      if (name === 'device') {
        const i = data.item;
        let mesh;
        if (['decoy', 'shell'].includes(i.kind)) {
          mesh = actor(i.owner.op);
          mesh.userData.shared = true;
        } else if (
          ['gas', 'fire', 'smoke', 'swarm', 'blind', 'freeze', 'spikes', 'coil', 'alarm'].includes(i.kind)
        ) {
          const colors = {
            smoke: 0x85909b,
            fire: 0xff622e,
            gas: 0xb7d855,
            swarm: 0xffc344,
            blind: 0x7a4abb,
            freeze: 0x4db6e3,
            spikes: 0xbbc3cc,
            coil: 0x53ffef,
            alarm: 0xffda7b,
          };
          const mist = i.kind === 'smoke';
          mesh = new T.Mesh(
            new T.SphereGeometry(mist ? 2.7 : 2.35, 16, 10),
            new T.MeshBasicMaterial({
              color: colors[i.kind],
              transparent: true,
              opacity: mist ? 0.97 : 0.36,
              side: T.DoubleSide,
              depthWrite: false,
            })
          );
          mesh.userData.special = true;
          mesh.scale.y = mist ? 1 : i.kind === 'gas' ? 0.58 : i.kind === 'fire' ? 0.32 : 0.043;
        } else mesh = kit.device(i);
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
      if (name === 'melee' && data.a === m.focus) meleeTime = 0.42;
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
    let display = null;
    function preview(op, t, gear = false) {
      if (gear) {
        const idx = [op.id, op.gun, op.scope, op.weapon].join('/');
        if (display?.name !== idx) {
          if (display) display.traverse((n) => n.geometry?.dispose());
          studio.clear();
          select = null;
          display = kit.pulse(op, false);
          const bounds = new T.Box3().setFromObject(display);
          display.position.sub(bounds.getCenter(new T.Vector3()));
          display.userData.size = bounds.getSize(new T.Vector3());
          display.name = idx;
          studio.add(display);
        }
        lens.aspect = camera.aspect;
        lens.updateProjectionMatrix();
        const size = display.userData.size,
          narrow = lens.aspect < 0.86;
        const span = Math.max(size.z, size.x);
        const zoom =
          Math.max(
            (size.y + 0.23 * span) / (narrow ? 0.18 : 0.302),
            span / (narrow ? 0.57 : 0.254) / lens.aspect
          ) +
          span * 0.19;
        lens.position.set(0, 0, zoom);
        studio.position.set(narrow ? 0 : lens.aspect * zoom * 0.19, zoom * (narrow ? -0.044 : 0.062), 0);
        studio.rotation.set(0.12, -1.36 + Math.sin(t * 0.69) * 0.31, -0.114, 'YXZ');
        renderer.clear();
        renderer.render(stage, lens);
        return;
      }
      if (display) {
        display.traverse((n) => n.geometry?.dispose());
        display = null;
        studio.rotation.set(0, 0, 0);
      }

      if (
        select?.userData.id !== op.id ||
        select?.userData.gun !== op.gun ||
        select?.userData.scope !== op.scope
      ) {
        studio.clear();
        select = actor(op);
        select.userData.id = op.id;
        select.userData.gun = op.gun;
        select.userData.scope = op.scope;
        studio.add(select);
      }
      lens.aspect = camera.aspect;
      lens.updateProjectionMatrix();
      lens.position.set(0, 1.47, 2.34);
      studio.position.x = lens.aspect * 0.419;
      studio.rotation.y = 2.49 + 0.18 * Math.sin(t * 0.49);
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
    const scanView = FL.scanRenderer(T, renderer);
    function render(m, dt, t) {
      renderer.clear();
      if (!m) {
        renderer.render(world, camera);
        return;
      }
      const focus = m.view;
      if (m.scan && m.cameraFeed?.fixed && !focus.jammed) return scanView(m, focus, camera.aspect);
      const scouts = m.rollers();
      wheels.forEach((mesh, i) => {
        const d = scouts[i];
        mesh.visible = !!d && !d.destroyed && d !== focus;
        if (!mesh.visible) return;
        mesh.position.set(d.x, d.y, d.z);
        mesh.rotation.y = d.yaw;
        for (const wheel of mesh.children.slice(1))
          wheel.rotation.x -= (Math.hypot(d.vx, d.vz) * dt) / (0.074 * FL.scoutSize.scale);
      });
      beacon.visible = m.planted;
      if (m.planted) beacon.position.set(m.site.x - 0.45, 0.018, m.site.z + 0.38);
      drop.visible = !!m.dropped;
      if (m.dropped) drop.position.set(m.dropped.x, m.dropped.y - 0.155, m.dropped.z);
      ring.visible = !m.planted || m.site === m.sites[0];
      ringB.visible = !m.planted || m.site === m.sites[1];
      for (const [a, g] of actors) {
        const u = g.userData,
          walk = a.wave * Math.sin(a.stride);
        g.visible = focus !== a && (!(m.scout || m.cameraFeed) || (!a.cloak && FL.distance(focus, a) > 0.53));
        u.shield.visible = !!a.guard && a.hp > 0;
        u.heat.visible = !!focus.thermal && focus.ads > 0.35 && focus.side !== a.side && a.hp > 0;
        g.rotation.order = 'YXZ';
        g.rotation.y = a.yaw;
        const hang = (u.hang = FL.damp(u.hang || 0, a.line && a.hp ? 1 : 0, 13, dt));
        const fallen = (u.fallen = FL.damp(u.fallen || 0, a.hp ? 0 : 1, 7, dt));
        g.position.set(a.x, a.lift + 0.24 * fallen, a.z);
        g.rotation.x = fallen * 1.51;
        const attached = a.line && a.hp;
        g.rotation.z = attached ? a.flip * Math.PI - 0.72 * a.lean : 0;
        if (attached) {
          // Pivot the complete rig about the hip. Pin the helmet to the actual eye location.
          const headOffset = new T.Vector3(0, 1.66, 0).applyQuaternion(g.quaternion);
          g.position.set(a.view.x, a.view.y, a.view.z).sub(headOffset);
        }
        u.rope.visible = !!a.line && !!a.hp;
        if (u.rope.visible) {
          const from = new T.Vector3(a.x, a.lift + 0.9, a.z),
            to = from.clone();
          to[a.line.axis] = a.line.edge + a.line.sign * 0.16;
          to.y = a.line.top + 0.025;
          u.rope.position.lerpVectors(from, to, 0.5);
          u.rope.scale.y = from.distanceTo(to);
          u.rope.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
        }
        const shade = propShadow.get(a);
        shade.visible = g.visible && !a.line && !a.fall;
        shade.position.set(a.x, a.lift + 0.026, a.z);
        const low = FL.clamp((1.1 - a.eye) / 0.7, 0, 1);
        g.scale.y = Math.max(0.56, a.eye / 1.66);
        g.scale.y *= 1 - 0.16 * fallen;
        u.torso.rotation.x = attached ? 0 : -low * 1.29 + Math.sin(t * 2.7 + a.id) * 0.008;
        u.torso.rotation.z = attached ? 0 : a.view.roll;
        u.head.rotation.x = a.pitch * (attached ? Math.cos(a.flip * Math.PI) : 1) + low * 1.12;
        u.legs[0].rotation.x = walk * 0.53 - low * 1.37 + hang * (0.71 + Math.sin(a.lift * 3) * 0.19);
        u.legs[1].rotation.x = -walk * 0.53 - low * 1.37 + hang * (0.71 - Math.sin(a.lift * 3) * 0.19);
        u.torso.position.y = 0.88 + Math.abs(walk) * 0.045 - low * 0.445;
        u.torso.position.z = low * 0.54;
        for (const leg of u.legs) {
          leg.position.y = 0.895 - low * 0.468;
          leg.position.z = low * 0.54;
        }
        if (u.sidearm) {
          u.rifle.visible = !a.slot;
          u.sidearm.visible = !!a.slot;
          u.held = a.slot ? u.sidearm : u.rifle;
        }
        u.held.rotation.y = FL.damp(u.held.rotation.y, a.ads > 0.1 || a.target?.hp ? -0.33 : -0.79, 17, dt);
        u.held.rotation.x = FL.damp(
          u.held.rotation.x,
          (a.reloadTime ? -0.64 : -0.06 + a.kick * 0.13 + a.pitch * 0.33) + low * 1.13,
          22,
          dt
        );
      }
      for (const [item, g] of inventory) {
        if (item.kind === 'probe' || item.kind === 'flashbang') {
          g.position.set(item.x, item.y, item.z);
          g.rotation.x = t * 12;
        }
        if (item.kind === 'camera' && Number.isFinite(item.yaw)) g.rotation.y = item.yaw;
        g.visible = item !== m.cameraFeed?.source && item.active && !(item.kind === 'smoke' && focus.thermal);
        if (g.userData.special && item.kind === 'fire') g.scale.y = 0.28 + Math.sin(t * 14) * 0.041;
      }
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
      const scout = !!(m.scout || m.cameraFeed);
      wheel.visible = scout && !focus.fixed;
      if (scout) {
        wheel.rotation.z = Math.sin(focus.stride) * 0.018;
        wheel.position.y = -0.025;
      }
      hammerTime = Math.max(0, hammerTime - dt);
      meleeTime = Math.max(0, meleeTime - dt);
      fist.visible = meleeTime > 0 && !scout;
      const punch = Math.sin((meleeTime / 0.42) * Math.PI);
      fist.position.set(0.32 - 0.31 * punch, -0.38 + 0.34 * punch, -0.21 - 0.32 * punch);
      fist.rotation.z = punch * 0.52;
      hammer.visible = hammerTime > 0 && !scout;
      const swing = Math.sin((Math.PI * hammerTime) / 0.36);
      hammer.position.set(0.25 - 0.23 * swing, -0.45 + 0.18 * swing, -0.47);
      hammer.rotation.set(-swing * 1.23, 1.2, -0.37 + 0.83 * swing);
      view.visible = glow.visible = false;
      if (!scout && focus.hp > 0) {
        outfit(focus.op);
        view.visible = !hammer.visible && !fist.visible;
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
          (focus.slot && focus.op.gun < 9 ? -0.505 : -0.586) + 0.127 * a + k * 0.043
        );
        view.rotation.set(
          0.04 * v +
            k * 0.062 -
            0.48 * r -
            sprint -
            Math.sin((Math.PI * (focus.swapDelay || 0)) / 0.26) * 0.64,
          0.116 * v + 0.28 * r + sprint * 2.8,
          -0.043 * v - 0.79 * r + focus.lean * 0.055 * v,
          'YXZ'
        );
        glow.visible = !!focus.flash && view.visible;
        glow.position
          .set(
            0,
            focus.slot ? 0.074 : 0.026,
            focus.slot ? (focus.op.gun < 9 ? -0.145 : -0.54) : view.userData.muzzle - 0.02
          )
          .applyEuler(view.rotation)
          .add(view.position);
        glow.rotation.set(t * 51, t * 32, 0);
        glow.scale.set(1, 1, 1.83);
      }
      renderer.render(hands, pov);
    }
    return {
      start,
      clear,
      event,
      preview,
      tray: FL.tray(T, renderer, kit),
      render,
      setWorld(scene) {
        world = scene;
        world.add(space);
      },
    };
  }
  FL.visuals = visuals;
})();
