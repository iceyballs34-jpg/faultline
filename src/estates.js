'use strict';
(() => {
  // Footprints, annex anchor, skylight, cladding, tree canopy, sky and grass.
  const homes = [
    [
      'Glass House',
      'Garden villa with a west garage and a skylight over the front lounge.',
      11,
      7,
      -20,
      -4,
      -6,
      3.7,
      0xc27646,
      0x396349,
      0x9fcde9,
      0x66875c,
    ],
    [
      'North Pines',
      'Timber lodge with a detached workshop and a rear roof entry.',
      12.8,
      8,
      20,
      -5,
      7,
      -4.8,
      0x925036,
      0x2e514c,
      0xc0d2dc,
      0x708472,
    ],
    [
      'Sun Court',
      'Warm stone courtyard, terraced gardens and a guest house.',
      10,
      8.7,
      -19,
      5,
      6,
      4.8,
      0xb55632,
      0x678444,
      0xffdac0,
      0xb3a06a,
    ],
    [
      'Slate Ridge',
      'Wide slate residence with a carport facing the front lawn.',
      13.4,
      6.8,
      21,
      4,
      -7,
      -3.9,
      0x476778,
      0x345568,
      0xadcce5,
      0x839781,
    ],
    [
      'Rain Garden',
      'Tea house, bamboo screens and a dark green roof court.',
      10.7,
      7.75,
      19,
      -6,
      -6,
      -4.6,
      0x548b80,
      0x264832,
      0x94b0bb,
      0x4d7358,
    ],
    [
      'Driftwood',
      'Whitewashed retreat with a long approach through parked trucks.',
      12.1,
      9,
      -21,
      -3,
      7.3,
      5,
      0x2f879b,
      0x658869,
      0x8ccde3,
      0xbaa77a,
    ],
    [
      'Amber Hills',
      'Sunset guest lodge with an offset garage and split hedgerows.',
      13,
      8.2,
      -21,
      4,
      7.2,
      -4.3,
      0xa34233,
      0x904b2c,
      0xf4bd91,
      0xa58255,
    ],
    [
      'Frostline',
      'Snow on the grounds of a mountain retreat and remote gatehouse.',
      11.3,
      7.4,
      20,
      3,
      -6,
      3.9,
      0x477094,
      0x375866,
      0xc0dced,
      0xdde4ea,
    ],
  ];
  FL.venues.push(...homes.map(([n, d]) => [n, d + '  •  Two floors  /  Rappel']));
  const entries = [
    [-3.8, 18, -0.37],
    [1.95, 18, 0],
    [-12, 17, -0.52],
    [8.5, 18, 0.45],
    [15, 16, 0.65],
    [0.57, 2.32, 1.11],
    [2.2, -2, Math.PI],
    [5.75, 2.32, -1.3],
    [0.39, -0.69, 1.52],
    [4.85, -1.61, 0.1],
  ];
  function estatePlan(arena, { box, wall, solids, openings, blocks, markings }) {
    const i = arena - 24,
      [title, , w, d, gx, gz, hx, hz, color, green, sky, grass] = homes[i],
      roofs = [];
    solids.outdoor = true;
    const yard = (x, z, a, h, b, kind, y = 0) => box(x, y + h / 2, z, a, h, b, 'yard', kind);
    for (const s of [-1, 1]) {
      wall('x', 22.14 * s, -28.3, 28.3, 'perimeter', [], 2.72);
      wall('z', 28.14 * s, -22.1, 22.1, 'perimeter', [], 2.72);
    }
    function house(x, z, u, v, H, main) {
      const top = main ? 7.72 : H + 0.2,
        x0 = x - u,
        x1 = x + u,
        z0 = z - v,
        z1 = z + v;
      roofs.push({ x0, x1, z0, z1, top });
      const door = i % 3 === 1 ? -1 : 1.7;
      wall(
        'x',
        z1,
        x0,
        x1,
        'stone',
        main
          ? [
              [-w * 0.63, 2.7, 'window'],
              [door, 2.2, 'door'],
              [w * 0.67, 2.5, 'window'],
            ]
          : [[gx, 4.3, 'door']],
        H
      );
      wall(
        'x',
        z0,
        x0,
        x1,
        'slate',
        main
          ? [
              [-w * 0.65, 2.2, i % 2 ? 'open' : 'soft'],
              [0, 2.4, i % 2 ? 'window' : 'open'],
              [w * 0.67, 2.6, 'soft'],
            ]
          : [[gx, 2.1, 'window']],
        H
      );
      for (const s of [-1, 1]) {
        wall(
          'z',
          x + s * u,
          z0,
          z1,
          s === 1 ? 'stone' : 'oxide',
          main
            ? [
                [-d * 0.58, 2.3, s < 0 ? 'door' : 'window'],
                [0, 1.85, s < 0 ? 'open' : 'soft'],
                [d * 0.57, 2.15, s > 0 ? 'open' : 'window'],
              ]
            : [[z, 1.85, s * gx < 0 ? 'open' : 'soft']],
          H
        );
      }
      const slab = (a, b, c, e) => box((a + b) / 2, H + 0.1, (c + e) / 2, b - a, 0.2, e - c, 'roof', 'roof');
      if (main) {
        // Open stairwell in the middle storey. Its top landing faces the north hall.
        const deck = (a, b, c, e) => box((a + b) / 2, 4.1, (c + e) / 2, b - a, 0.2, e - c, 'upper', 'floor');
        deck(x0, -2.53, z0, z1);
        deck(-0.47, x1, z0, z1);
        deck(-2.53, -0.47, z0, -4.18);
        deck(-2.53, -0.47, 1.34, z1);
        for (let j = 0; j < 24; j++) {
          const height = (j + 1) * 0.175;
          box(-1.5, height / 2, 3.23 - 0.3 * j, 1.8, height, 0.3, 'step', 'stair');
        }
        for (const s of [-1, 1]) {
          box(-1.5 + s * 0.98, 4.66, -1.36, 0.085, 0.92, 5.64, 'upper', 'rail');
          box(-1.5 + s * 0.98, 1.11, -0.2, 0.085, 2.22, 6.92, 'upper', 'panel');
        }
        box(-1.5, 4.66, 1.33, 2.05, 0.92, 0.09, 'upper', 'rail');
        function partition(axis, line, a, b, gaps, external) {
          function part(l, h, lo, hi, style) {
            if (h - l < 0.001) return;
            const x = axis === 'x',
              middle = (h + l) * 0.5;
            box(
              x ? middle : line,
              (lo + hi) / 2,
              x ? line : middle,
              x ? h - l : 0.22,
              hi - lo,
              x ? 0.22 : h - l,
              'upper',
              style,
              axis
            );
          }
          let left = a;
          for (const mid of gaps) {
            const low = mid - 1.18,
              high = mid + 1.18;
            part(left, low, 4.2, 7.52, external ? 'side' : 'panel');
            if (external) part(low, high, 4.2, 4.99, 'sash');
            part(low, high, 6.96, 7.52, 'panel');
            left = high;
          }
          part(left, b, 4.2, 7.52, external ? 'side' : 'panel');
        }
        for (const s of [-1, 1]) {
          partition('x', s * d, -w, w, [-w * 0.62, 0, w * 0.62], true);
          partition('z', s * w, -d, d, [-d * 0.55, d * 0.55], true);
          partition('z', s * 3.84, -d, d, [-d * 0.61, d * 0.58], false);
          partition('x', 0, s < 0 ? -w : 3.84, s < 0 ? -3.84 : w, [(s * (w + 3.84)) / 2], false);
        }
        H = 7.52;
        slab(x0, hx - 1.38, z0, z1);
        slab(hx + 1.38, x1, z0, z1);
        slab(hx - 1.38, hx + 1.38, z0, hz - 1.21);
        slab(hx - 1.38, hx + 1.38, hz + 1.21, z1);
      } else slab(x0, x1, z0, z1);
    }
    house(0, 0, w, d, 4, true);
    house(gx, gz, 3.6, 4.2, 3.22, false);
    // Offset cross passages give every footprint two unbarricaded ground routes.
    const left = -3.25 - (i % 3) * 0.31,
      right = 3.48 + (i % 2) * 0.22;
    for (const [k, line] of [
      [0, left],
      [1, right],
    ]) {
      const offset = (((i + k) % 3) - 1) * 0.48;
      wall(
        'z',
        line,
        -d,
        d,
        k ? 'slate' : 'stone',
        [
          [-d * 0.62, 2.28, (i + k) % 2 ? 'open' : 'soft'],
          [offset, 2.15, 'open'],
          [d * 0.61, 2.15, (i + k) % 2 ? 'soft' : 'open'],
        ],
        4
      );
    }
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -w : right,
        x1 = s < 0 ? left : w;
      const split = i % 4 === 1 || i === 6 ? 3.45 : 0;
      wall('x', split, x0, x1, 'stone', [[(x0 + x1) * 0.5 + (i % 2 ? 0.7 : -0.7), 2.18, 'open']], 4);
    }
    const bx = (i & 1 ? 1 : -1) * (w * 0.67);
    const siteA = { x: 1.45, z: -0.68 },
      siteB = { x: bx, z: -d * 0.48 };
    yard(1.68, -4.28, 2.2, 1.02, 1.04, 'island');
    yard(i % 2 ? 1.8 : -1.9, d - 1.9, 1.85, 0.88, 0.98, 'sofa');
    yard(-Math.sign(hx) * w * 0.73, d - 1.75, 2.55, 0.91, 0.96, 'sofa');
    yard(gx - 1.8, gz - 2, 2.2, 1, 0.78, 'island');
    for (const s of [-1, 1]) {
      yard(s * (w - 2.6), d + 3.15, 4.4, 1.4, 0.88, 'hedge');
      yard(s * 6.4, -d - 3.6, 5.4, 1.62, 1.04, 'hedge');
      yard(s * (w - 2.9), -d + 1.85, 1.72, 0.92, 1.16, 'ac', 7.72);
      yard(s * 24.85, 15, 1.25, 5, 1.25, 'tree');
      yard(s * 24.15, -16, 1.35, 5, 1.35, 'tree');
    }
    yard(gx, 14.2, 2.2, 1.86, 4.7, 'truck');
    yard(-gx, -4 + (i % 4) * 3, 2.2, 1.86, 4.7, 'truck');
    yard(-gx, -12, 5, 1.22, 0.98, 'hedge');
    if (i % 2) yard(2, 12.45, 4, 1.21, 0.8, 'hedge');
    else yard(-1, -16.5, 2.2, 1.86, 4.7, 'truck');
    yard(-w + 2, 1.61, 2.33, 0.93, 0.98, 'sofa', 4.2);
    yard(w - 2.23, -1.68, 2.46, 1.09, 0.9, 'island', 4.2);
    yard(1.64, 1.6, 1.31, 1.16, 0.96, 'island', 4.2);
    const cameras = [
      [w - 0.87, -d + 0.94, 2.45, 6.85],
      [-w + 0.87, d - 0.94, -0.7, 6.85],
      [w - 1.1, d - 1, 1],
      [-w + 1.1, -d + 1, -2.26],
      [2.76, -d + 0.7, 2.7],
      [gx + 2.9, gz + 3, 1.1],
    ];
    return {
      estate: true,
      arena,
      title,
      w,
      d,
      gx,
      gz,
      hx,
      hz,
      color,
      green,
      sky,
      grass,
      roofs,
      cameras,
      siteA,
      siteB,
      solids,
      openings,
      blocks,
      markings,
      entries,
      spawn: { x: -3.8, z: 18, yaw: -0.37, pitch: -0.032 },
    };
  }

  function buildGround({ box, cylinder, face }, art, m, scene, T) {
    const { w, d, gx, gz, hx, hz, color, green, sky, grass, arena } = m;
    scene.background = new T.Color(sky);
    scene.fog = new T.FogExp2(sky, 0.0135);
    const rand = FL.randomSequence(8912 + arena),
      rim = 0x27353d,
      snow = arena === 31;
    const stone = (x, z, a, b, c, y = 0) => box('slab', c, x, y - 0.06, z, a, 0.12, b);
    stone(0, 0, 138, 138, grass);
    stone(gx, (gz + 22) * 0.5, 6, 22 - gz, 0x727a7d, 0.006);
    for (let i = 0; i < 10; i++)
      stone(1.3, d + (i + 0.5) * ((22 - d) / 10), 3.33, (22 - d) / 10 - 0.08, 0xbabaa9, 0.008);
    for (const r of m.roofs) {
      const { x0, x1, z0, z1, top } = r,
        x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        a = x1 - x0,
        b = z1 - z0;
      stone(x, z, a, b, 0xb0a69b, 0.015);
      for (const s of [-1, 1]) {
        const u = x + (s * a) / 2,
          v = z + (s * b) / 2;
        box('steel', rim, x, top - 0.17, v, a + 0.58, 0.28, 0.56);
        box('steel', rim, u, top - 0.17, z, 0.56, 0.28, b + 0.58);
        box('light', 0xffc989, x, top - 0.29, v + s * 0.29, a - 0.28, 0.035, 0.026);
        box('light', 0xffc989, u + s * 0.29, top - 0.29, z, 0.026, 0.035, b - 0.28);
        for (const t of [-1, 1]) {
          box('wood', color, u, top * 0.46, z + (t * b) / 2, 0.34, top * 0.92, 0.36);
          for (let j = 0; j < 5; j++)
            box(
              'wood',
              color,
              u - s * (0.28 + j * 0.135),
              top * 0.46,
              z + t * (b / 2 + 0.16),
              0.082,
              top * 0.92,
              0.13
            );
          box('steel', rim, u - s * 1.13, 2.31, z + t * (b / 2 + 0.2), 0.25, 0.73, 0.17);
          box('light', 0xffdda3, u - s * 1.13, 2.31, z + t * (b / 2 + 0.295), 0.12, 0.52, 0.03);
        }
      }
      for (let p = x0 + 2; p < x1; p += 4) {
        box('light', 0xffefd3, p, top - 0.245, z, 1.55, 0.052, 0.26);
        for (let q = z0 + 2; q < z1 - 1; q += 4) box('light', 0xffefd3, p, top - 0.245, q, 0.25, 0.052, 0.25);
      }
    }
    for (const s of [-1, 1]) {
      box('steel', rim, 0, 4.12, s * d, 2 * w + 0.54, 0.21, 0.48);
      box('steel', rim, s * w, 4.12, 0, 0.48, 0.21, 2 * d + 0.5);
      box('light', 0xf2cd94, 0, 4.11, s * (d + 0.25), 2 * w - 0.4, 0.037, 0.026);
      for (const x of [-w * 0.62, 0, w * 0.62]) {
        for (const off of [-1.19, 1.19]) box('steel', rim, x + off, 5.99, s * d, 0.078, 2.08, 0.305);
        box('steel', rim, x, 6.95, s * d, 2.49, 0.09, 0.3);
      }
      for (const x of [-w * 0.67, 1.81, w * 0.67])
        box('light', 0xffedd2, x, 3.97, s * 3.52, 1.7, 0.057, 0.26);
      box('steel', 0xfdad25, hx + s * 1.41, 7.735, hz, 0.07, 0.04, 2.52);
      box('steel', 0xfdad25, hx, 7.735, hz + s * 1.25, 2.89, 0.04, 0.07);
    }
    for (const [k, site] of [
      ['A', m.siteA],
      ['B', m.siteB],
    ]) {
      for (const s of [-1, 1]) {
        box('flat', 0xffbc42, site.x + 1.52 * s, 0.021, site.z, 0.055, 0.012, 3.04);
        box('flat', 0xffbc42, site.x, 0.021, site.z + 1.52 * s, 3.04, 0.012, 0.055);
        face(art.plate(k), 0xffc872, site.x, 3.13, site.z + 0.055 * s, 1.25, 0.94, s < 0 ? Math.PI : 0);
      }
      box('steel', rim, site.x, 3.13, site.z, 1.28, 1, 0.099);
      cylinder('steel', rim, site.x, 3.8, site.z, 0.05, 0.4, 0.05);
    }
    face(art.plate(m.title.toUpperCase()), 0xf9e6ce, 0, 3.31, d + 0.152, 4, 0.56);
    // Variable-height treeline and distant angled peaks beyond the playable fence.
    function pine(x, z, h) {
      cylinder('wood', 0x724739, x, h * 0.27, z, h * 0.067, h * 0.54, h * 0.067);
      for (let j = 0; j < 4; j++) {
        const b = h * (0.49 - j * 0.086);
        cylinder(
          'flat',
          j === 3 && snow ? 0xe0e7f2 : green,
          x,
          h * (0.46 + j * 0.145),
          z,
          b,
          h * 0.226,
          b,
          0.73 * j
        );
        if (!FL.fast)
          cylinder(
            'flat',
            j === 3 && snow ? 0xe0e7f2 : green,
            x,
            h * (0.52 + j * 0.145),
            z,
            b * 0.81,
            h * 0.212,
            b * 0.81,
            0.51 * j
          );
      }
    }
    for (let j = 0; j < 56; j++) {
      const turn = (j * 2 * Math.PI) / 56,
        cos = Math.cos(turn),
        sin = Math.sin(turn);
      const r = Math.min(30 / Math.abs(cos), 24 / Math.abs(sin)) + rand() * 4;
      pine(r * cos, r * sin, 4 + rand() * 8);
      if (j % 2 === 0)
        box(
          'flat',
          snow ? 0xd0d7dd : 0x74878a,
          52 * cos,
          1,
          52 * sin,
          17,
          8 + rand() * 14,
          18,
          turn,
          0.15,
          rand() * 0.58 - 0.25
        );
    }
    for (const p of m.solids) {
      const { x, y, z, w: a, h, d: b, kind, style } = p;
      if (kind === 'step') {
        box('wood', 0xa47853, x, y, z, a, h, b);
        box('steel', rim, x, p.y1 - 0.03, z + b * 0.45, a, 0.055, 0.046);
        continue;
      }
      if (kind === 'upper') {
        const tint = { panel: 0x657786, side: 0xd9c8a9, sash: color, rail: rim, floor: 0xaf9074 }[style];
        if (style === 'rail') {
          for (const off of [0, 0.83]) box('steel', rim, x, p.y0 + 0.05 + off, z, a, 0.072, b);
          const pieces = Math.ceil(Math.max(a, b) * 2.5);
          for (let n = 0; n < pieces; n++)
            box(
              'steel',
              rim,
              p.x0 + (a * (n + 0.5)) / pieces,
              y,
              p.z0 + (b * (n + 0.5)) / pieces,
              0.035,
              h,
              0.035
            );
        } else {
          box(style === 'floor' ? 'wood' : 'slab', tint, x, y, z, a, h, b);
          if (style === 'sash') box('steel', rim, x, p.y1, z, a + 0.073, 0.07, b + 0.073);
          if (style === 'side')
            for (let j = 0; j < 5; j++)
              box('wood', color, x, y - 1.13 + j * 0.16, z, a + 0.022, 0.105, b + 0.022);
        }
        continue;
      }
      if (kind === 'roof') {
        box('slab', snow ? 0xe0e5e7 : 0x848a8d, x, y, z, a, h, b);
        continue;
      }
      if (kind !== 'yard') continue;
      const part = (c, u, v, t, width, height, depth, mat = 'steel') =>
        box(mat, c, x + u, p.y0 + v, z + t, width, height, depth);
      if (style === 'tree') {
        pine(x, z, h);
        continue;
      }
      if (style === 'hedge') {
        part(0x8a7151, 0, 0.25, 0, a, 0.5, b, 'wood');
        part(green, 0, h * 0.58, 0, a, h * 0.68, b, 'flat');
        for (let i = 0; i < 8; i++)
          cylinder(
            'flat',
            snow ? 0xdde5e8 : green,
            x + ((i - 3.5) * a) / 8,
            h * 0.89,
            z,
            a / 6,
            0.22 + rand() * 0.23,
            b * (0.65 + 0.38 * rand()),
            rand() * 0.36
          );
      } else if (style === 'truck') {
        part(rim, 0, 0.51, 0, 2.14, 0.34, 4.66);
        part(color, 0, 0.91, 0, 2.2, 0.58, 4.58);
        part(0x263a49, 0, 1.49, -0.31, 1.97, 0.6, 2.59);
        part(color, 0, 1.8, -0.31, 2.02, 0.14, 2.7);
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) {
            cylinder('flat', 0x171c23, x + s, 0.43, z + t * 1.48, 0.86, 0.34, 0.86, 0, 0, Math.PI / 2);
            cylinder(
              'steel',
              0x8b9294,
              x + s * 1.18,
              0.43,
              z + t * 1.48,
              0.49,
              0.04,
              0.49,
              0,
              0,
              Math.PI / 2
            );
            part(color, s * 0.99, 1.48, t * 1.245 - 0.31, 0.09, 0.64, 0.14);
          }
          part(rim, s * 1.02, 1.49, -0.27, 0.12, 0.59, 0.105);
          part(0xfff6bf, s * 0.77, 0.98, 2.31, 0.52, 0.18, 0.06, 'light');
          part(0xf44b27, s * 0.77, 0.93, -2.305, 0.47, 0.23, 0.065, 'light');
          part(rim, s * 0.7, 1.95, -0.27, 0.09, 0.11, 2.64);
        }
        for (let j = 0; j < 5; j++) part(rim, 0, 0.8 + j * 0.065, 2.3, 0.87, 0.04, 0.04);
      } else if (style === 'sofa') {
        part(rim, 0, 0.21, 0, a, 0.4, b, 'wood');
        for (let j = -1; j <= 1; j++)
          part(color, (j * a) / 3, 0.45, -0.04, a / 3 - 0.023, 0.24, b - 0.14, 'flat');
        part(color, 0, 0.68, 0.34, a, 0.5, 0.23, 'flat');
        for (const s of [-1, 1]) part(0xe5c998, s * a * 0.39, 0.68, 0.12, 0.28, 0.29, 0.24, 'flat');
      } else if (style === 'ac') {
        part(0x7a858c, 0, h * 0.5, 0, a, h, b);
        for (let j = 0; j < 9; j++) part(rim, 0, 0.11 + j * 0.086, b / 2, a * 0.87, 0.047, 0.032);
        for (const s of [-1, 1]) {
          cylinder('steel', rim, x + s * 0.4, p.y1, z, 0.66, 0.04, 0.66);
          for (let j = 0; j < 7; j++) part(0x929ea8, s * 0.4, h + 0.025, (j - 3) * 0.077, 0.58, 0.023, 0.028);
        }
      } else {
        part(color, 0, h * 0.49, 0, a * 0.96, h * 0.98, b * 0.93, 'wood');
        part(0xe1d6c1, 0, h, 0, a, 0.095, b);
        for (const s of [-1, 1])
          for (let j = 0; j < 3; j++) part(rim, s * 0.43, 0.27 + j * 0.265, b * 0.47, 0.35, 0.043, 0.043);
      }
    }
  }

  function edgeFor(a) {
    if (!a.roofs || a.side || a.vault || a.use || a.mode === 'prone' || a.fall) return null;
    let best = null,
      score = Infinity;
    for (const r of a.roofs)
      for (const axis of ['x', 'z'])
        for (const sign of [-1, 1]) {
          const lateral = axis === 'x' ? 'z' : 'x',
            edge = r[axis + (sign < 0 ? '0' : '1')],
            offset = sign * (a[axis] - edge);
          const min = r[lateral + '0'] + 0.54,
            max = r[lateral + '1'] - 0.54;
          if (a[lateral] < min || a[lateral] > max) continue;
          if (
            a.lift === 0
              ? offset < 0.3 || offset > 1.6
              : Math.abs(a.lift - r.top) > 0.05 || offset < -1.2 || offset > 0.2
          )
            continue;
          if (Math.abs(offset) < score) {
            score = Math.abs(offset);
            best = { axis, lateral, edge, min, max, sign, top: r.top };
          }
        }
    return best;
  }
  function stairHeight(a) {
    if (!a.roofs || Math.abs(a.x + 1.5) > 0.94 || a.z > 3.53 || a.z < -4.32) return null;
    const h = FL.clamp(((3.38 - a.z) * 4.2) / 7.2, 0, 4.2);
    return Math.abs(a.lift - h) < 0.45 ? h : null;
  }
  function enterWindow(a) {
    if (!a.line || a.line.top < 7 || a.lift < 3.43 || a.lift > 5.6) return false;
    const { axis, edge, sign } = a.line;
    const target = edge - sign * 0.72;
    for (const b of a.solids) {
      if (!b.active || b.y1 <= 5.01 || b.y0 >= 6.91) continue;
      const x = axis === 'x' ? edge : a.x,
        z = axis === 'z' ? edge : a.z;
      if (x > b.x0 - a.r && x < b.x1 + a.r && z > b.z0 - a.r && z < b.z1 + a.r) return false;
    }
    const old = a[axis],
      lift = a.lift;
    a[axis] = target;
    a.lift = 4.2;
    if (!a.canStand(1.83)) {
      a[axis] = old;
      a.lift = lift;
      return false;
    }
    a.line = null;
    a.latched = true;
    a.view = { x: a.x, z: a.z, y: 5.86, roll: 0 };
    return true;
  }
  function climb(a, dt) {
    const key = (k) => Number(a.keys.has(k)),
      space = key('Space');
    if (!space) {
      a.hold = 0;
      a.latched = false;
    }
    if (a.line && space && !a.latched) {
      a.line = null;
      a.latched = true;
    }
    if (!a.line && space && !a.latched) {
      const near = edgeFor(a);
      a.hold = near ? a.hold + dt : 0;
      if (a.hold >= 0.34) {
        a.line = near;
        a.latched = true;
        a.mode = 'stand';
        a.eye = 1.66;
        a.wave = a.vx = a.vz = a.lean = 0;
        a.lift = Math.max(0.12, a.lift - 0.13);
        a.sprinting = false;
      }
    }
    if (a.line) {
      const { axis, lateral, edge, min, max, sign, top } = a.line;
      const vertical = key('KeyW') - key('KeyS') + a.stickZ,
        side = key('KeyD') - key('KeyA') + a.stickX;
      const step = (key('ShiftLeft') || key('ShiftRight') ? 4.95 : 2.52) * dt;
      a[axis] = edge + sign * 0.72;
      a[lateral] = FL.clamp(a[lateral] + (axis === 'x' ? -1 : 1) * sign * side * step, min, max);
      a.lift = FL.clamp(a.lift + vertical * step, 0, top);
      if (a.lift === top || !a.lift) {
        if (a.lift === top) a[axis] = edge - sign * 0.67;
        a.line = null;
        a.latched = !!space;
      }
      a.view = { x: a.x, z: a.z, y: a.lift + 1.66, roll: side * -0.085 + 0.035 * Math.sin(4 * a.lift) };
      return true;
    }
    const slope = stairHeight(a);
    if (slope !== null) {
      a.lift = slope;
      a.fall = 0;
      return false;
    }
    if (a.lift > 0) {
      let base = 0;
      for (const b of a.solids) {
        if (!b.active || b.y1 > a.lift + 0.001 || b.y1 <= base) continue;
        const dx = a.x - FL.clamp(a.x, b.x0, b.x1),
          dz = a.z - FL.clamp(a.z, b.z0, b.z1);
        if (dx * dx + dz * dz < a.r * a.r) base = b.y1;
      }
      a.fall += 15 * dt;
      a.lift = Math.max(base, a.lift - a.fall * dt);
      if (a.lift === base) a.fall = 0;
    }
    return false;
  }
  Object.assign(FL, { estatePlan, buildGround, edgeFor, climb, enterWindow });
})();
