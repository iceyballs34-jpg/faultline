'use strict';
(() => {
  function createKillhouse(T, C, renderer, layout) {
    const scene = new T.Scene(),
      world = new C.World({ gravity: new C.Vec3(0, -11.5, 0), allowSleep: true });
    world.broadphase = new C.SAPBroadphase(world);
    world.solver.iterations = 6;
    const art = FL.createMaterials(T, renderer);
    const batch = FL.geometryBatch(T, art);
    const { box, face, cylinder } = batch;
    const rng = FL.randomSequence(7351);
    const pi = Math.PI,
      half = pi / 2;
    const steel = 0x394450,
      black = 0x222a30,
      trim = 0x737e83,
      bone = 0xf2efe4,
      orange = 0xff5b1b,
      yellow = 0xffb735;
    const palette = { slate: 0x677786, oxide: 0xf25322, perimeter: 0x86919a, stone: 0xcac8bd };
    if (layout.arena === 1)
      Object.assign(palette, { slate: 0x405d76, oxide: 0x1987a0, stone: 0xb5cedc, perimeter: 0x5f7990 });
    if (layout.arena === 2)
      Object.assign(palette, { slate: 0x515846, oxide: 0xcb941f, stone: 0xd1bba3, perimeter: 0x77634b });
    const v = layout.venue;
    if (v) Object.assign(palette, { slate: v.dark, oxide: v.color, stone: 0xc9c6b9, perimeter: v.dark });
    const wallBatches = new Map(),
      bodies = new Map(),
      debris = [];
    scene.background = new T.Color(0xadc3d1);
    scene.fog = new T.FogExp2(0xabc2d2, 0.023);
    scene.add(new T.HemisphereLight(0xc8deff, 0xb8b0a4, 1.81));
    const sun = new T.DirectionalLight(0xffe6c0, 3.85);
    sun.position.set(7, 17, 9);
    sun.castShadow = true;
    const size = matchMedia('(pointer:coarse)').matches ? 1536 : 3072;
    sun.shadow.mapSize.set(size, size);
    Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 0.1, far: 56 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.017;
    sun.shadow.bias = -0.00019;
    sun.shadow.radius = 2;
    scene.add(sun);
    const fill = new T.DirectionalLight(0xb4daf7, 0.7);
    fill.position.set(-7, 9, -7);
    scene.add(fill);
    const fixture = new T.PointLight(0xffb267, 5, 4.6, 1.8);
    fixture.position.set(2.06, 3.16, 4.67);
    scene.add(fixture);
    const cold = new T.PointLight(0xbde8ff, 7, 6);
    cold.position.set(-8.4, 3.25, 5.5);
    scene.add(cold);
    if (layout.estate) {
      Object.assign(palette, { oxide: layout.color, stone: 0xd4c9b8, slate: 0x475661, perimeter: 0x73786d });
      sun.position.set(13, 30, 17);
      Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 31, bottom: -31, far: 84 });
      sun.shadow.camera.updateProjectionMatrix();
      FL.buildGround(batch, art, layout, scene, T);
    } else FL.buildHall(batch, art, layout);

    const bodyFor = (b) => {
      const body = new C.Body({
        mass: 0,
        position: new C.Vec3(b.x, b.y, b.z),
        shape: new C.Box(new C.Vec3(b.w / 2, b.h / 2, b.d / 2)),
      });
      world.addBody(body);
      return body;
    };
    bodyFor({ x: 0, y: -0.22, z: 0, w: 58, h: 0.44, d: 46 });
    function oriented(axis, line, mid, target) {
      const alongX = axis === 'x',
        turn = alongX ? 0 : -half;
      return {
        cuboid: (m, c, u, v, n, w, h, d, roll = 0) =>
          target.box(
            m,
            c,
            alongX ? mid + u : line - n,
            v,
            alongX ? line + n : mid + u,
            w,
            h,
            d,
            turn,
            0,
            roll
          ),
        decal: (m, c, u, v, n, w, h, flip = 1) =>
          target.face(
            m,
            c,
            alongX ? mid + u : line - n,
            v,
            alongX ? line + n : mid + u,
            w,
            h,
            turn + (flip < 0 ? pi : 0)
          ),
        shade: (n, w, h, flip) =>
          target.face(
            'base',
            bone,
            alongX ? mid : line - n,
            0.008,
            alongX ? line + n : mid,
            w,
            h,
            turn + (flip > 0 ? pi : 0),
            -half
          ),
      };
    }
    function partition(b) {
      const along = b.axis === 'x',
        line = along ? b.z : b.x,
        u = along ? b.x : b.z,
        w = along ? b.w : b.d;
      const target = b.breakable ? FL.geometryBatch(T, art) : batch;
      const { cuboid: add, decal, shade } = oriented(b.axis, line, u, target);
      if (b.kind === 'boards') {
        const height = b.h / 9;
        for (const s of [-1, 1])
          decal(b.h < 2 ? 'cross6' : 'cross4', bone, 0, b.y, 0.051 * s, w * 0.95, b.h, s);
        for (let i = 0; i < 9; i++) {
          const y = b.y0 + (i + 0.5) * height;
          add('wood', [0x9f6138, 0xa46f48, 0xbe8551, 0xb07748][i % 4], 0, y, 0, w, height - 0.012, 0.095);
          for (const sign of [-1, 1]) {
            for (const r of [-1, 1])
              add('steel', black, (w * 0.5 - 0.116) * r, y, 0.049 * sign, 0.035, 0.035, 0.015, 0.18 * i);
          }
        }
      } else if (b.kind === 'drywall') {
        const pieces = Math.ceil(w / 1.02);
        for (let i = 0; i < pieces; i++) {
          const x = ((i + 0.5) * w) / pieces - w / 2;
          add('slab', 0xd3be9c, x, b.y, 0, w / pieces - 0.009, b.h, 0.155);
          for (const s of [-1, 1]) {
            for (let k = 0; k < 9; k++)
              add(
                'steel',
                trim,
                x + (w / pieces) * 0.43,
                ((k + 0.5) * b.h) / 9,
                s * 0.079,
                0.022,
                0.022,
                0.008
              );
          }
        }
        for (const s of [-1, 1]) {
          for (const y of [0.24, b.h - 0.26]) decal('strip', bone, 0, y, s * 0.081, w - 0.08, 0.148, s);
          decal(art.plate('DRYWALL'), 0x403833, 0, 1.67, s * 0.083, 1.31, 0.29, s);
          for (let i = -1; i <= 1; i++)
            add('flat', 0xe27532, i * 0.144, 1.29, s * 0.079, 0.087, 0.29, 0.014, -0.4);
          decal('base', bone, 0, 0.38, s * 0.089, w, 0.76, s);
        }
      } else {
        add('slab', palette[b.style], 0, b.y, 0, w, b.h, 0.25);
        if (b.kind === 'sill' || b.kind === 'sillFoot') {
          if (b.kind === 'sill') {
            add('steel', black, 0, b.y0 + 0.024, 0, 1.1, 0.048, 0.28);
            for (const s of [-1, 1]) {
              add('steel', black, s * (FL.ventHalf + 0.043), b.y0 / 2, 0, 0.086, b.y0, 0.28);
              add('light', 0x65e4db, s * (FL.ventHalf + 0.039), b.y0 / 2, 0, 0.03, 0.098, 0.291);
            }
          }
          return;
        }
        if (b.style === 'perimeter') {
          add('slab', 0x42515d, 0, 0.67, 0, w, 1.34, 0.257);
          add('steel', orange, 0, 1.44, 0, w, 0.099, 0.26);
        }
        if (b.kind === 'wall' && b.style !== 'perimeter') {
          add('steel', black, 0, b.y1, 0, w + 0.045, 0.12, 0.34);
          add('steel', trim, 0, b.y1 - 0.108, 0, w, 0.065, 0.27);
          add('steel', steel, 0, 0.115, 0, w, 0.23, 0.29);
          if (b.style !== 'oxide') {
            add('slab', b.style === 'slate' ? 0x3d505b : 0x65717a, 0, 0.53, 0, w, 1.03, 0.259);
            add('slab', b.style === 'slate' ? orange : 0xf08d42, 0, 1.14, 0, w, 0.083, 0.262);
          } else {
            add('slab', 0xba381c, 0, 0.336, 0, w, 0.62, 0.259);
            add('slab', bone, 0, 0.76, 0, w, 0.052, 0.261);
          }
          const panels = Math.max(1, Math.round(w / 1.72));
          for (let i = 0; i <= panels; i++) {
            const p = -w / 2 + (i * w) / panels;
            const edge = i === 0 || i === panels;
            add('steel', edge ? steel : 0x505457, p, b.y, 0, edge ? 0.082 : 0.012, b.h, 0.28);
            for (let j = 0; j < 5; j++) {
              const x = edge ? p : p - 0.08;
              add('steel', edge ? trim : 0x494b4c, x, 0.36 + j * 0.84, 0, 0.028, 0.028, 0.302);
            }
          }
        }
        for (const sign of [-1, 1]) {
          if (b.y0 < 0.01) {
            decal('base', bone, 0, 0.475, sign * 0.155, w, 0.95, sign);
            shade(sign * 0.516, w, 0.74, sign);
          }
          decal('grime', bone, 0, b.y1 - 0.62, sign * 0.154, w, 1.24, sign);
        }
      }
      if (b.breakable) {
        const group = target.finish();
        group.name = b.kind + ' ' + b.id;
        scene.add(group);
        wallBatches.set(b.id, group);
      }
    }
    function frame(o) {
      const { axis, line, center, width: w, top: t, bottom: a, type } = o;
      const { cuboid: add, decal } = oriented(axis, line, center, batch);
      for (const r of [-1, 1]) {
        add('steel', black, r * (w / 2 + 0.01), (t + a) / 2, 0, 0.14, t - a + 0.147, 0.352);
        add('steel', trim, r * (w / 2 + 0.04), (t + a) / 2, 0, 0.032, t - a, 0.368);
        if (type !== 'soft')
          for (let j = 0; j < 4; j++)
            add('steel', yellow, r * (w / 2 + 0.013), a + 0.25 + j * 0.21, 0, 0.13, 0.084, 0.361);
      }
      if (a) add('steel', steel, 0, a, 0, w, 0.102, 0.385);
      add('steel', black, 0, t, 0, w + 0.22, 0.163, 0.369);
      if (type === 'soft') return;
      for (const sign of [-1, 1]) {
        if (type === 'crouch' || type === 'crawl') {
          decal('strip', bone, 0, t + 0.125, 0.193 * sign, w, 0.147, sign);
          decal(
            art.plate(type === 'crawl' ? 'PRONE' : 'CROUCH'),
            bone,
            0,
            t + 0.45,
            0.162 * sign,
            1.24,
            0.27,
            sign
          );
        } else if (type !== 'window') {
          add('steel', black, 0, t + 0.39, sign * 0.24, 1.13, 0.205, 0.278);
          add('light', type === 'door' ? 0xffc780 : 0xd5f3ff, 0, t + 0.372, sign * 0.386, 0.94, 0.096, 0.024);
          decal('glow', bone, 0, t + 0.38, 0.425 * sign, 2.2, 0.95, sign);
          for (const r of [-1, 1]) add('steel', trim, r * 0.46, t + 0.25, 0.19 * sign, 0.055, 0.26, 0.085);
        }
      }
    }
    function cargo(b) {
      if (v) return FL.venueProp(batch, b, v);
      const w = b.w,
        d = b.d,
        h = b.h / b.count;
      const paint = b.style === 'army' ? 0x596052 : 0x58636e;
      if (FL.fast) {
        for (let i = 0; i < b.count; i++) {
          box('steel', paint, b.x, i * h + h * 0.5, b.z, w, h - 0.008, d);
          for (const dy of [0.09, 0.86])
            box('steel', black, b.x, i * h + h * dy, b.z, w + 0.013, 0.064, d + 0.015);
          for (const s of [-1, 1])
            face(
              'caseID',
              bone,
              b.x + 0.175 * w,
              i * h + 0.5 * h,
              b.z + s * (d / 2 + 0.015),
              0.26 * w,
              0.13,
              s === 1 ? 0 : pi
            );
        }
        return;
      }
      face('ao', bone, b.x, 0.016, b.z, w * 1.85, d * 2.2, 0, -half);
      for (let i = 0; i < b.count; i++) {
        const bottom = i * h,
          mid = bottom + h * 0.5;
        const crate = (c, x, y, z, width, height, depth) =>
          box('steel', c, b.x + x, bottom + y, b.z + z, width, height, depth);
        crate(paint, 0, h * 0.5, 0, w - 0.075, h - 0.088, d - 0.072);
        for (const r of [-1, 1]) {
          crate(black, 0, h * 0.5, r * (d / 2 - 0.033), w - 0.22, h * 0.57, 0.041);
          crate(paint, 0, h * 0.49, r * (d / 2 - 0.021), w - 0.28, h * 0.51, 0.03);
          crate(black, r * (w / 2 - 0.04), h * 0.51, 0, 0.073, h * 0.53, d * 0.56);
          crate(trim, r * (w / 2 - 0.018), h * 0.5, 0, 0.055, h * 0.14, d * 0.35);
          for (const s of [-1, 1]) {
            crate(black, r * w * 0.41, h * 0.51, s * (d / 2 - 0.035), 0.103, h * 0.92, 0.105);
            crate(trim, r * w * 0.317, h * 0.72, s * (d / 2 - 0.008), 0.122, h * 0.29, 0.065);
            crate(steel, r * w * 0.317, h * 0.75, s * (d / 2 - 0.004), 0.089, h * 0.15, 0.08);
          }
          crate(black, 0, h * 0.56, (r * d) / 2, w * 0.265, h * 0.12, 0.064);
          crate(black, 0, h * 0.81, 0, w, 0.049, d);
          face(
            'caseID',
            bone,
            b.x + 0.19 * w,
            mid - 0.134 * h,
            b.z + r * (d * 0.5 + 0.003),
            w * 0.172,
            h * 0.12,
            r === 1 ? 0 : pi
          );
          for (let j = 0; j < 7; j++)
            crate(steel, r * w * 0.49, h * 0.88, (j - 3) * d * 0.128, 0.055, h * 0.12, 0.042);
        }
        for (const y of [0.074, 0.932]) crate(steel, 0, y * h, 0, w, h * 0.126, d);
        for (const r of [-1, 1]) crate(paint, r * w * 0.36, h * 0.989, 0, 0.087, 0.02, d);
      }
    }
    for (const b of layout.solids) {
      bodies.set(b.id, bodyFor(b));
      if (['yard', 'roof', 'step', 'upper'].includes(b.kind)) continue;
      if (b.kind === 'case') cargo(b);
      else partition(b);
    }
    for (const o of layout.openings) frame(o);
    for (const [x, y, z, turn, title, size] of layout.markings) {
      face(
        art.label(title, 414),
        bone,
        x + 0.033 * Math.sin(turn),
        y,
        z + 0.033 * Math.cos(turn),
        size,
        size,
        turn
      );
    }
    if (v) {
      for (const s of [-1, 1]) {
        face(art.plate(v.name.toUpperCase()), 0xfaf5e6, 0, 5.72, -s * 12.7, 7, 1.38, s < 0 ? pi : 0);
        for (let x = -12; x <= 12; x += 6) {
          box('steel', v.color, x, 5.9, s * 10.6, 0.12, 3.5, 0.12);
          box('light', v.color, x, 4.16, s * 10.6, 2.84, 0.06, 0.3);
        }
      }
      for (const [letter, site] of [
        ['A', layout.siteA],
        ['B', layout.siteB],
      ]) {
        for (const sign of [-1, 1]) {
          box('flat', yellow, site.x + sign * 1.53, 0.014, site.z, 0.046, 0.012, 3.08);
          box('flat', yellow, site.x, 0.014, site.z + sign * 1.53, 3.08, 0.012, 0.046);
        }
        box('steel', v.dark, site.x, 4.95, site.z, 2.04, 1.22, 0.105);
        for (const s of [-1, 1])
          face(art.plate(letter), 0xffc269, site.x, 4.95, site.z + 0.064 * s, 1.1, 1.1, s < 0 ? pi : 0);
        for (const s of [-1, 1])
          cylinder('steel', black, site.x + s * 0.68, 7.95, site.z, 0.041, 4.81, 0.041);
      }
    } else if (!layout.estate) {
      face(art.plate('S E C T O R'), bone, -0.54, 3.53, 4.161, 1.56, 0.34);
      face('strip', bone, -0.54, 0.44, 4.166, 2.6, 0.15);
      face(art.plate('SOUTH  /  A'), 0x384351, 2.064, 3.837, 4.181, 1.78, 0.395);
      // Fenced observation deck and amber handrail over the main unit.
      for (let i = 0; i <= 5; i++) {
        const x = -1.92 + i * 1.92;
        box('steel', steel, x, 4.92, 3.97, 0.072, 1.21, 0.075);
        if (i < 5) {
          face('grid', 0x4b5659, x + 0.96, 4.95, 3.975, 1.91, 1.09);
          face('grid', 0x4b5659, x + 0.96, 4.95, 3.974, 1.91, 1.09, pi);
        }
      }
      for (const y of [4.45, 5.54]) {
        box('steel', y < 5 ? black : yellow, 2.88, y, 3.974, 9.76, 0.074, 0.078);
        box('steel', steel, -1.92, y, 0.22, 0.075, 0.074, 7.52);
      }
      for (let z = -3.5; z < 3.4; z += 1.85) {
        box('steel', steel, -1.92, 4.92, z, 0.074, 1.21, 0.074);
        face('grid', 0x424a49, -1.93, 4.95, z + 0.92, 1.84, 1.08, -half);
      }
      for (const x of [-1.87, 3.34]) {
        cylinder('steel', steel, x, 2.11, 4.212, 0.089, 4.22, 0.089);
        for (let i = 0; i < 5; i++) cylinder('steel', trim, x, 0.48 + i * 0.86, 4.212, 0.129, 0.06, 0.129);
      }
      // Conduit and service panel.
      box('steel', steel, 3.93, 1.75, 4.215, 0.5, 0.86, 0.18);
      box('steel', trim, 3.93, 1.75, 4.32, 0.45, 0.81, 0.052);
      box('light', 0xff602c, 3.93, 1.85, 4.354, 0.17, 0.057, 0.02);
      for (let i = 0; i < 4; i++) box('steel', black, 3.93, 1.45 + i * 0.038, 4.351, 0.24, 0.018, 0.021);
      cylinder('steel', steel, 3.93, 3.28, 4.213, 0.057, 2.23, 0.057);
      // Annex battery room. Bake service hardware and the cable trays into the static mesh.
      if (!layout.arena) face(art.plate('WEST  /  B'), 0xb9eaff, -8.22, 3.17, 5.161, 1.72, 0.4);
      if (!layout.arena) face(art.plate('B'), 0xa3eaff, -9.9, 1.87, -3.862, 1.38, 1.38);
      face(art.plate('A'), 0xffc043, 1.83, 1.91, -3.362, 1.39, 1.39);
      for (let i = 0; i < 4; i++) {
        const z = 2.21 + i * 0.645;
        box('steel', black, -15.837, 1.21, z, 0.32, 2.42, 0.591);
        box('steel', steel, -15.66, 1.234, z, 0.052, 2.21, 0.553);
        for (let j = 0; j < 10; j++) {
          const y = 0.36 + j * 0.191;
          box('steel', black, -15.62, y, z, 0.029, 0.151, 0.482);
          box('light', j % 3 ? 0x5fd1ff : orange, -15.597, y, z + 0.174, 0.012, 0.026, 0.064);
          for (let k = 0; k < 3; k++)
            box('steel', trim, -15.598, y - 0.034 + k * 0.035, z - 0.057, 0.011, 0.011, 0.227);
        }
      }
    }
    for (const [x, z, yaw, camY = 3.21] of layout.cameras || [
      [7.34, 3.45, 0.9],
      [-10.56, -3.57, -2.32],
      [9.93, -7.9, 0.86],
      [2.65, -12.35, 2.64],
    ]) {
      cylinder('steel', black, x, camY + 0.57, z, 0.055, 1, 0.055);
      box('steel', trim, x, camY + 0.05, z, 0.274, 0.184, 0.36, yaw, -0.35);
      cylinder(
        'steel',
        black,
        x - 0.185 * Math.sin(yaw),
        camY - 0.03,
        z - 0.185 * Math.cos(yaw),
        0.138,
        0.119,
        0.138,
        yaw,
        half - 0.35
      );
      box(
        'light',
        0xff6839,
        x - 0.24 * Math.sin(yaw),
        camY - 0.06,
        z - 0.24 * Math.cos(yaw),
        0.036,
        0.027,
        0.036
      );
    }
    if (!layout.arena)
      for (let k = 0; k < 3; k++) {
        const y = 3.02 + 0.128 * k;
        cylinder('steel', k === 0 ? 0x2c95bd : steel, -11.14, y, 0.514, 0.061, 8.7, 0.061, 0, half);
        for (let i = 0; i < 5; i++) box('steel', trim, -11.14, y, -3.24 + i * 1.73, 0.135, 0.092, 0.062);
      }
    if (layout.arena === 1) {
      for (const x of [-12, -7, -2, 3, 8, 13]) {
        box('steel', steel, x, 5.95, -9.5, 3.6, 1.05, 1.18);
        box('light', 0x58e8ff, x, 5.42, -9.5, 3.5, 0.045, 1.07);
        for (const s of [-1, 1])
          cylinder('steel', black, x + s * 0.94, 5.94, -8.875, 0.85, 0.16, 0.85, 0, half);
      }
      face(art.plate('COLD  /  B'), 0x88dfff, -2.51, 2.21, -12.88, 3.4, 0.88);
    } else if (layout.arena === 2) {
      for (let z = -10; z < 12; z += 3) {
        for (const x of [9, 9.8, 13.8, 14.6]) box('steel', 0xaf9c78, x, 0.014, z, 0.07, 0.026, 3);
        box('steel', 0x394450, 13, 5.55, z, 5.86, 0.19, 0.26);
      }
      face(art.plate('RELAY  /  B'), yellow, 15.84, 2.25, 0.2, 3, 0.88, -half);
    }
    scene.add(batch.finish());
    // Soft daylight spilling in front of the clerestory.
    const hazeMap = art.mats.glow.map;
    if (!layout.estate)
      for (const [x, y, z, w, h, alpha] of [
        [-6, 8, -11.9, 19, 12, 0.5],
        [7, 8, -11.9, 18, 13, 0.46],
        [14.7, 7.4, 1, 11, 10, 0.45],
        [-14.8, 8.8, -3, 19, 14, 0.38],
        [4, 8.7, 4.5, 14, 12, 0.3],
        [-3.4, 7.1, -1, 12, 9, 0.31],
        [4, 8.4, 11.2, 12, 9, 0.42],
      ]) {
        const sprite = new T.Sprite(
          new T.SpriteMaterial({
            map: hazeMap,
            color: 0xb0daff,
            opacity: alpha,
            depthWrite: false,
            blending: T.AdditiveBlending,
            fog: false,
          })
        );
        sprite.position.set(x, y, z);
        sprite.scale.set(w, h, 1);
        scene.add(sprite);
      }
    const dustGeo = new T.BufferGeometry(),
      xyz = [];
    for (let i = 0; i < 1120; i++) xyz.push(rng() * 31 - 15.5, rng() * 8 + 0.12, rng() * 25 - 12.5);
    dustGeo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    const dust = new T.Points(
      dustGeo,
      new T.PointsMaterial({
        color: 0xffefd0,
        size: 0.016,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    );
    if (!FL.fast && !layout.estate) scene.add(dust);
    const chipGeometry = new T.BoxGeometry();
    const chips = [0x8b5533, 0xbc875c, 0xede1c4, 0xbfa77a].map(
      (color, i) => new T.MeshLambertMaterial({ color, map: (i < 2 ? art.mats.wood : art.mats.slab).map })
    );
    function discard(i) {
      const { mesh, body } = debris[i];
      world.removeBody(body);
      scene.remove(mesh);
      debris.splice(i, 1);
    }
    const originals = layout.solids.length,
      replacements = new Map();
    function gridView({ panel: b, whole, cell, d }) {
      wallBatches.get(b.id).visible = false;
      const old = replacements.get(b);
      if (old) {
        scene.remove(old);
        old.traverse((mesh) => mesh.geometry?.dispose());
        replacements.delete(b);
      }
      const body = bodies.get(b.id);
      if (body.world === world) world.removeBody(body);
      const solids = b.metal ? [b] : (b.grid || []).filter((c) => c.active);
      if (!whole && solids.length) {
        const batch = FL.geometryBatch(T, art);
        const { cuboid: add, decal } = oriented(
          b.axis,
          b.axis === 'x' ? b.z : b.x,
          b.axis === 'x' ? b.x : b.z,
          batch
        );
        const len = b.axis === 'x' ? b.w : b.d;
        if (b.metal) {
          add('steel', 0x444f59, 0, b.y, 0, len, b.h, 0.19);
          for (let n = 0.14; n < b.h; n += 0.29) add('steel', 0x758290, 0, n, 0, len - 0.04, 0.23, 0.221);
          for (const v of [-0.4, 0, 0.4]) add('steel', 0x252d37, v * len, b.y, 0, 0.071, b.h, 0.241);
          for (const sign of [-1, 1]) {
            decal('strip', 0xffbe53, 0, 0.27, sign * 0.125, len, 0.11, sign);
            decal(art.plate('FORTIFIED'), 0xf3d598, 0, 1.57, sign * 0.125, 1.28, 0.29, sign);
          }
          world.addBody(body);
        } else
          for (const c of solids) {
            const wood = b.kind === 'boards',
              u = b.axis === 'x' ? c.x - b.x : c.z - b.z,
              w = b.axis === 'x' ? c.w : c.d;
            add(
              wood ? 'wood' : 'slab',
              wood ? (c.row % 2 ? 0xc88b59 : 0x995f36) : 0xd3be9c,
              u,
              c.y,
              0,
              w - 0.004,
              c.h - 0.009,
              wood ? 0.095 : 0.155
            );
            if (wood && Math.abs(Math.abs(u / len) - Math.abs(c.row - 4) * 0.095) < 0.101)
              add('slab', 0xf7eac5, u, c.y, 0, w * 0.44, c.h - 0.01, 0.104);
          }
        const mesh = batch.finish();
        replacements.set(b, mesh);
        scene.add(mesh);
      }
      if (whole || cell) debrisFor(cell || b, d, !!cell);
      renderer.shadowMap.needsUpdate = true;
    }
    function debrisFor(b, dir, small = false) {
      const xAxis = b.axis === 'x',
        wood = b.kind === 'boards';
      const depth = wood ? 0.064 : 0.105,
        length = xAxis ? b.w : b.d;
      const rows = small ? 2 : wood ? 9 : 7,
        cols = small ? 2 : wood ? 2 : 4;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          if (debris.length >= (FL.fast ? 14 : 44)) discard(0);
          const len = (length / cols) * (0.64 + rng() * 0.31),
            height = (b.h / rows) * 0.82;
          const w = xAxis ? len : depth,
            d = xAxis ? depth : len;
          const u = length * ((i + 0.5) / cols - 0.5);
          const mesh = new T.Mesh(chipGeometry, chips[(wood ? 0 : 2) + (rng() > 0.5 ? 1 : 0)]);
          mesh.scale.set(w, height, d);
          mesh.receiveShadow = true;
          const body = new C.Body({
            mass: 0.55,
            shape: new C.Box(new C.Vec3(w * 0.5, height * 0.5, d * 0.5)),
            position: new C.Vec3(
              b.x + (xAxis ? u : 0),
              b.y0 + ((j + 0.5) * b.h) / rows,
              b.z + (xAxis ? 0 : u)
            ),
            collisionFilterGroup: 2,
            collisionFilterMask: 1,
            angularDamping: 0.43,
            linearDamping: 0.18,
          });
          const v = 1.4 + rng() * 2.35;
          body.velocity.set(dir.x * v + rng() * 2.2 - 1.1, 0.3 + rng() * 2.5, dir.z * v + rng() * 2.2 - 1.1);
          body.angularVelocity.set(rng() * 8 - 4, rng() * 9 - 4.5, rng() * 8 - 4);
          mesh.position.copy(body.position);
          scene.add(mesh);
          world.addBody(body);
          debris.push({ mesh, body, age: 0 });
        }
      return true;
    }
    function update(dt, t) {
      dust.position.set(0.21 * Math.sin(t * 0.46), 0.1 * Math.sin(t * 0.3), 0.19 * Math.cos(t * 0.24));
      if (!debris.length || !dt) return;
      world.step(1 / 60, dt, 6);
      for (let i = debris.length - 1; i >= 0; i--) {
        const piece = debris[i],
          { mesh, body } = piece;
        piece.age += dt;
        if (piece.age > 5.5) {
          discard(i);
          continue;
        }
        mesh.position.copy(body.position);
        mesh.quaternion.copy(body.quaternion);
        if (piece.age > 4.7) mesh.position.y -= (piece.age - 4.7) * 1.6;
      }
    }
    function reset() {
      for (const mesh of replacements.values()) {
        scene.remove(mesh);
        mesh.traverse((n) => n.geometry?.dispose());
      }
      replacements.clear();
      layout.solids.length = originals;
      for (const b of layout.solids)
        if (b.breakable) {
          b.active = true;
          delete b.grid;
          delete b.metal;
          delete b.gone;
          wallBatches.get(b.id).visible = true;
          const body = bodies.get(b.id);
          if (body.world !== world) world.addBody(body);
        }
      while (debris.length) discard(debris.length - 1);
      renderer.shadowMap.needsUpdate = true;
    }
    return { scene, gridView, update, reset };
  }
  FL.createKillhouse = createKillhouse;
})();
