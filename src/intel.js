'use strict';
(() => {
  const { trace, facing, along, bounds } = FL;
  function toss(m, a, cam) {
    if (a.gadgetTime || a.use || a.reloadTime || a.stun || !a.hp || (!cam && m.phase === 'prep')) return;
    const k = cam ? 'cams' : 'flashes';
    if (!a[k]) return m.notify(cam ? 'Camera already deployed' : 'No flashes left');
    a[k]--;
    a.gadgetTime = 0.76;
    const o = a.origin(),
      d = a.direction(),
      v = cam ? 18 : 12;
    const i = m.place(a, cam ? 'probe' : 'flashbang', o);
    i.motion = { x: v * d.x, y: v * d.y + 1.93, z: v * d.z };
    i.fuse = cam ? 4 : 1.25;
    i.yaw = a.yaw;
    m.emit('equip', { a });
  }
  function tickToss(m, i, dt) {
    const v = i.motion,
      owner = i.owner;
    let t = dt;
    while (t > 1e-7 && i.active) {
      const step = Math.min(t, 1 / 90);
      t -= step;
      v.y -= 14 * step;
      const speed = Math.hypot(v.x, v.y, v.z) || 0.001,
        d = { x: v.x / speed, y: v.y / speed, z: v.z / speed };
      const h = trace(m.layout.solids, i, d, speed * step + 0.072);
      const contact = h.t < speed * step + 0.07199;
      if (contact) {
        const p = along(h.point, h.normal, 0.087);
        Object.assign(i, p);
        if (i.kind === 'probe') {
          i.active = false;
          if (FL.blocked(m, owner, p)) return;
          const c = m.place(
            owner,
            'camera',
            along(h.point, h.normal, 0.17),
            null,
            h.box?.breakable ? h.box.parent || h.box : null
          );
          c.yaw = h.normal.y ? i.yaw : Math.atan2(-h.normal.x, -h.normal.z);
          c.tilt = h.normal.y === -1 ? -1.15 : h.normal.y ? 0.28 : -0.22;
          if (owner === m.player) m.notify('Camera mounted  /  5 to view  /  X to scan');
          return;
        }
        const n = h.normal,
          proj = 1.54 * (v.x * n.x + v.y * n.y + v.z * n.z);
        for (const a of ['x', 'y', 'z']) v[a] = (v[a] - proj * n[a]) * 0.79;
      } else Object.assign(i, along(i, d, speed * step));
      i.box = bounds(i.x, i.y, i.z, 0.15, 0.15, 0.15);
      i.fuse -= step;
      if (i.fuse > 0) continue;
      i.active = false;
      if (i.kind === 'probe' || FL.blocked(m, owner, i)) return;
      m.emit('burst', { point: i });
      for (const a of m.units) {
        if (!a.hp || a.thermal) continue;
        const eye = a.origin(),
          dist = Math.hypot(eye.x - i.x, eye.y - i.y, eye.z - i.z);
        if (dist > 9) continue;
        const ray = FL.vec(eye, i),
          aim = a.direction();
        if (FL.pick(m.layout.solids, eye, ray, dist - 0.08)) continue;
        const facing = Math.max(0, aim.x * ray.x + aim.y * ray.y + aim.z * ray.z);
        a.dazzle = Math.max(a.dazzle, (1 - dist / 9) * (0.5 + 3.1 * facing));
      }
    }
  }
  // A panoramic depth sweep samples only the first visible surface along each ray.
  function sweep(m, origin, columns = 136, rows = 48) {
    const pts = [],
      colors = [];
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const dir = facing((i * Math.PI * 2) / columns, Math.PI * ((j + 0.5) / rows - 0.5));
        const hit = trace(m.layout.solids, origin, dir, 16);
        if (hit.t >= 16 || hit.t < 0.18) continue;
        const p = hit.point,
          light = 0.47 + 0.53 * (1 - hit.t / 16);
        const color = hit.box?.breakable ? [1, 0.57, 0.18] : hit.box ? [0.2, 0.96, 0.94] : [0.23, 0.5, 0.79];
        pts.push(p.x, p.y, p.z);
        colors.push(...color.map((n) => n * light));
      }
    }
    return { pts, colors };
  }
  function scanRenderer(T, renderer) {
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(48, 1, 0.1, 80);
    scene.background = new T.Color(0x04101b);
    const mat = new T.PointsMaterial({ size: 0.095, vertexColors: true, transparent: true, opacity: 0.83 });
    const source = new T.Mesh(new T.OctahedronGeometry(0.21), new T.MeshBasicMaterial({ color: 0xfffaba }));
    const contacts = Array.from(
      { length: 10 },
      () => new T.Mesh(new T.CylinderGeometry(0.19, 0.24, 1.42, 8), new T.MeshBasicMaterial())
    );
    scene.add(source, ...contacts);
    let last, points, revision;
    return (m, f, aspect) => {
      const o = f.view;
      if (last !== f || revision !== m.revision) {
        last = f;
        revision = m.revision;
        if (points) {
          scene.remove(points);
          points.geometry.dispose();
        }
        const { pts, colors } = sweep(m, o);
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
        points = new T.Points(geo, mat);
        scene.add(points);
        source.position.set(o.x, o.y, o.z);
      }
      for (const pin of contacts) pin.visible = false;
      for (const u of m.units) {
        if (!u.hp || u.cloak) continue;
        const pos = u.origin(),
          r = Math.hypot(o.x - pos.x, o.y - pos.y, o.z - pos.z);
        if (r > 16 || FL.pick(m.layout.solids, o, FL.vec(o, pos), r - 0.08) || FL.obscured(m, o, pos))
          continue;
        const pin = contacts[u.id];
        pin.visible = true;
        pin.position.set(u.x, u.eye * 0.5, u.z);
        pin.scale.y = u.eye / 1.5;
        pin.material.color.setHex(u.side === m.side ? 0x6cceff : 0xff4e3a);
      }
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
      const h = FL.clamp(0.45 - f.pitch * 0.36, 0.23, 1.41),
        radius = 17 / Math.min(1, aspect);
      cam.position.set(
        o.x + Math.sin(f.yaw) * Math.cos(h) * radius,
        o.y + Math.sin(h) * radius,
        o.z + Math.cos(f.yaw) * Math.cos(h) * radius
      );
      cam.lookAt(o.x, o.y * 0.64, o.z);
      renderer.render(scene, cam);
    };
  }
  Object.assign(FL, { toss, tickToss, scanRenderer, sweep });
})();
