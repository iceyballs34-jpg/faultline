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
    [5.75, 0.94, -1.3],
    [0.39, -0.69, 1.52],
    [4.85, -1.61, 0.1],
  ];
  function estatePlan(arena, { box, wall, solids, openings, blocks, markings }) {
    const i = arena - 24,
      [title, , w, d, gx, gz, hx, hz, color, green, sky, grass] = homes[i],
      roofs = [],
      upperDoors = [];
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
          // Open balustrade. The low curb keeps players on the stairs without closing the sightline.
          box(-1.5 + s * 0.98, 0.14, -0.21, 0.085, 0.28, 7.2, 'upper', 'curb');
          for (let n = 0; n < 18; n++) {
            const base = (n + 1) * 0.175;
            box(-1.5 + s * 0.98, base + 0.416, 3.23 - 0.3 * n, 0.05, 0.832, 0.05, 'upper', 'spindle');
          }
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
            if (!external)
              upperDoors.push({ axis, line, center: mid, width: 2.36, type: 'open', floor: 4.2 });
            if (external) {
              part(low, high, 4.2 + FL.ventHeight, 4.99, 'sash');
              part(low, mid - FL.ventHalf, 4.2, 4.2 + FL.ventHeight, 'plinth');
              part(mid + FL.ventHalf, high, 4.2, 4.2 + FL.ventHeight, 'plinth');
            }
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
    const left = -4.02 - (i % 3) * 0.19,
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
      const split = 2.06 + (i % 4) * 0.11;
      wall('x', split, x0, x1, 'stone', [[(x0 + x1) * 0.5 + (i % 2 ? 0.7 : -0.7), 2.18, 'open']], 4);
    }
    const bx = (i & 1 ? 1 : -1) * (w * 0.67);
    const siteA = { x: 1.45, z: -0.68 },
      siteB = { x: bx, z: -d * 0.48 };
    yard(1.23, -d + 1.9, 1.86, 1.02, 1.04, 'island');
    yard(i % 3 === 1 ? 1.78 : -2.55, d - 1.52, 1.68, 0.88, 0.9, 'sofa');
    yard(-Math.sign(hx) * w * 0.73, d - 1.75, 2.55, 0.91, 0.96, 'sofa');
    yard(gx - 1.8, gz - 2, 2.2, 1, 0.78, 'island');
    for (const s of [-1, 1]) {
      yard(s * (w - 2.6), d + 3.15, 4.4, 1.4, 0.88, 'hedge');
      yard(s * 6.4, -d - 3.6, 5.4, 1.62, 1.04, 'hedge');
      yard(s * (w - 2.5), (hz > 0 ? -1 : 1) * (d - 2.46), 1.72, 0.92, 1.16, 'ac', 7.72);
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
      upperDoors,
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

  function buildGround({ box, cylinder, face, oval, cone }, art, m, scene, T) {
    const { w, d, gx, gz, hx, hz, color, green, sky, grass, arena } = m;
    scene.background = new T.Color(sky);
    scene.fog = new T.FogExp2(sky, 0.0135);
    const rand = FL.randomSequence(8912 + arena),
      rim = 0x27353d,
      snow = arena === 31;
    const [plaster, feature, rug] = [
      [0xe5dbc7, 0x54707e, 0x375b6d],
      [0xb6835e, 0x4d635d, 0x884438],
      [0xf3dbb5, 0x98674e, 0x266579],
      [0xb3c0cb, 0x476172, 0xa4643f],
      [0xd7cba7, 0x54695d, 0x406864],
      [0xf1ebdb, 0x608091, 0x418a93],
      [0xe4bd91, 0x7c5449, 0x81443b],
      [0xbfcbd5, 0x506478, 0x3b597c],
    ][arena - 24];
    const entryX = (arena - 24) % 3 === 1 ? -1 : 1.7;
    const stone = (x, z, a, b, c, y = 0) => box('slab', c, x, y - 0.06, z, a, 0.12, b);
    stone(0, 0, 138, 138, grass);
    stone(gx, (gz + 22) * 0.5, 6, 22 - gz, 0x727a7d, 0.006);
    for (let i = 0; i < 10; i++)
      stone(entryX, d + (i + 0.5) * ((22 - d) / 10), 3.33, (22 - d) / 10 - 0.08, 0xbabaa9, 0.008);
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
      // Keep fixtures on the slab, clear of the opening above the lounge.
      const lamp = (u, v, a, b) => {
        if (top > 7 && Math.abs(u - hx) < 1.39 + a / 2 && Math.abs(v - hz) < 1.22 + b / 2) return;
        box('steel', rim, u, top - 0.223, v, a + 0.085, 0.061, b + 0.088);
        box('light', 0xffeed3, u, top - 0.266, v, a, 0.035, b);
      };
      for (let p = x0 + 2; p < x1; p += 4) {
        lamp(p, z, 1.55, 0.26);
        for (let q = z0 + 2; q < z1 - 1; q += 4) if (Math.abs(q - z) > 0.5) lamp(p, q, 0.25, 0.25);
      }
    }
    for (const s of [-1, 1]) {
      box('steel', rim, 0, 4.12, s * d, 2 * w + 0.54, 0.21, 0.48);
      box('steel', rim, s * w, 4.12, 0, 0.48, 0.21, 2 * d + 0.5);
      box('light', 0xf2cd94, 0, 4.11, s * (d + 0.25), 2 * w - 0.4, 0.037, 0.026);
      // Raised window surrounds and stepped reveals leave the slots and rope path open.
      for (const across of [true, false]) {
        const edge = s * (across ? d : w);
        for (const mid of across ? [-w * 0.62, 0, w * 0.62] : [-d * 0.55, d * 0.55]) {
          const trim = (c, u, y, t, a, h, b, mat = 'steel') =>
            box(
              mat,
              c,
              across ? mid + u : edge + s * t,
              y,
              across ? edge + s * t : mid + u,
              across ? a : b,
              h,
              across ? b : a
            );
          for (const j of [-1, 1]) {
            trim(rim, 1.2 * j, 5.99, 0.015, 0.096, 2.13, 0.34);
            trim(color, 1.261 * j, 6.018, 0.159, 0.056, 2.12, 0.075, 'wood');
          }
          trim(rim, 0, 6.99, 0.067, 2.64, 0.125, 0.36);
          trim(rim, 0, 7.076, 0.119, 2.75, 0.065, 0.409);
          trim(0xffd7a5, 0, 7.01, 0.261, 2.39, 0.024, 0.035, 'light');
          trim(rim, 0, 4.985, 0.03, 2.59, 0.084, 0.36);
        }
      }
      // Raised trim and framed landscapes mark the upper landing.
      const frame = (mat, tint, v, y, z, a, h, b, rx = 0) =>
        box(mat, tint, s * (3.84 - v), y, z, a, h, b, 0, rx);
      frame('wood', rim, 0.136, 5.86, 0, 0.065, 1.64, 2.72);
      frame('flat', 0xeadcb6, 0.173, 5.86, 0, 0.012, 1.49, 2.57);
      frame('flat', s > 0 ? rim : rug, 0.182, 5.84, 0, 0.011, 1.26, 2.36);
      oval(
        'light',
        s > 0 ? 0xb3dfed : 0xffbc63,
        s * (3.84 - 0.195),
        6.04,
        0.45,
        0.02,
        s > 0 ? 0.4 : 0.58,
        s > 0 ? 0.4 : 0.58
      );
      for (const t of [-1, 1]) {
        if (s > 0) {
          for (let j = 0; j < 4; j++) {
            const h = 0.262 + Math.abs(Math.sin(j * 15 + t)) * 0.463;
            frame(
              'flat',
              j % 2 ? feature : plaster,
              0.2,
              5.257 + h / 2,
              t * (0.14 + j * 0.284),
              0.012,
              h,
              0.226
            );
          }
        } else
          oval(
            'flat',
            t === s ? feature : color,
            s * (3.84 - 0.205),
            5.53,
            t * 0.49,
            0.021,
            0.58,
            1.35,
            0,
            t * 0.12
          );
        frame('steel', rim, 0.135, 5.83, t * 1.79, 0.098, 0.57, 0.17);
        frame('light', 0xffdfad, 0.189, 5.83, t * 1.79, 0.04, 0.433, 0.074);
        const u = s * (w + 3.84) * 0.5,
          v = t * d * 0.55,
          span = (w - 3.84) * 0.57;
        box('flat', rug, u, 4.209, v, span, 0.014, 2.63);
        for (const j of [-1, 1]) {
          box('flat', 0xd5bb8e, u, 4.219, v + 1.18 * j, span - 0.225, 0.009, 0.043);
          box('flat', 0xd5bb8e, u + j * (span * 0.5 - 0.138), 4.219, v, 0.044, 0.008, 2.36);
        }
        box('flat', 0xd5bb8e, u, 4.22, v, 0.57, 0.01, 0.57, Math.PI * 0.25);
        box('flat', rug, u, 4.229, v, 0.44, 0.01, 0.44, Math.PI * 0.25);
      }
      for (const u of [-w * 0.63, w * 0.67]) {
        box('steel', rim, u, 3.39, s * (d + 0.173), 3.06, 0.09, 0.249);
        box('light', 0xffdfa7, u, 3.351, s * (d + 0.227), 2.64, 0.028, 0.048);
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
    box('wood', color, entryX, 3.4, d + 0.184, 3.75, 0.74, 0.076);
    box('steel', rim, entryX, 3.4, d + 0.231, 3.61, 0.623, 0.037);
    face(art.plate(m.title.toUpperCase()), 0xf9e6ce, entryX, 3.4, d + 0.254, 3.47, 0.475);
    // Numbered stair headers are painted on solid surfaces, outside the stair opening.
    for (const j of [-1, 1]) {
      const center = (j * (w + 3.84)) / 2;
      for (const s of [-1, 1]) {
        box('steel', rim, center, 7.207, s * 0.128, 2.32, 0.334, 0.05);
        face(
          art.plate(j < 0 ? '02   /   WEST' : '02   /   EAST'),
          0xffdfaa,
          center,
          7.207,
          s * 0.157,
          2.05,
          0.246,
          s > 0 ? 0 : Math.PI
        );
      }
    }
    // Variable-height treeline and distant angled peaks beyond the playable fence.
    function pine(x, z, h) {
      cylinder('wood', 0x724739, x, h * 0.27, z, h * 0.067, h * 0.54, h * 0.067);
      for (let j = 0; j < 4; j++) {
        const b = h * (0.49 - j * 0.086);
        cone(
          'flat',
          j === 3 && snow ? 0xe0e7f2 : green,
          x,
          h * (0.46 + j * 0.145),
          z,
          b,
          h * 0.377,
          b,
          0.73 * j
        );
        if (!FL.fast)
          cone(
            'flat',
            j === 3 && snow ? 0xe0e7f2 : green,
            x,
            h * (0.52 + j * 0.145),
            z,
            b * 0.81,
            h * 0.331,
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
        if (style === 'curb' || style === 'spindle') {
          box('steel', rim, x, y, z, a, h, b);
          if (style === 'curb') {
            const rise = 3.15,
              run = 5.4;
            const tilt = Math.atan2(rise, run);
            for (const offset of [0.47, 0.925]) {
              box(
                offset > 0.5 ? 'wood' : 'steel',
                offset > 0.5 ? 0xb88b5a : rim,
                x,
                rise * 0.5 + offset,
                3.38 - run * 0.5,
                offset > 0.5 ? 0.102 : 0.043,
                offset > 0.5 ? 0.082 : 0.035,
                Math.hypot(run, rise),
                0,
                tilt
              );
            }
          }
          continue;
        }
        const tint = {
          plinth: color,
          panel: feature,
          side: plaster,
          sash: color,
          rail: rim,
          floor: 0xaf9074,
        }[style];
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
          if (style === 'sash') {
            box('steel', rim, x, p.y1, z, a + 0.073, 0.07, b + 0.073);
            const across = p.axis === 'x';
            box('steel', rim, x, p.y0 + 0.026, z, across ? 1.06 : 0.26, 0.052, across ? 0.26 : 1.06);
            for (const side of [-1, 1]) {
              const off = side * (FL.ventHalf + 0.035);
              box(
                'light',
                0x71e4db,
                x + (across ? off : 0),
                p.y0 - 0.084,
                z + (across ? 0 : off),
                across ? 0.042 : 0.262,
                0.105,
                across ? 0.262 : 0.042
              );
            }
          }
          if ((style === 'panel' || style === 'side') && h > 3) {
            const across = p.axis === 'x',
              sign = Math.sign(across ? z : x);
            const trim = (material, c, u, v, t, len, r, depth) =>
              box(
                material,
                c,
                across ? x + u : x + sign * t,
                v,
                across ? z + sign * t : z + u,
                across ? len : depth,
                r,
                across ? depth : len
              );
            const span = across ? a : b;
            trim('steel', rim, 0, 4.279, 0, span, 0.157, 0.267);
            trim('wood', 0xd3b68f, 0, 4.378, 0, span, 0.033, 0.269);
            trim('wood', rim, 0, 7.423, 0, span, 0.188, 0.27);
            if (style === 'side') {
              const n = Math.floor((span - 0.24) / 0.142);
              const fins = Math.min(6, n);
              // Outside only. Space the slats away from the reveal.
              if (fins > 0) {
                const stop = span * 0.5 - 0.102;
                trim('wood', rim, stop - fins * 0.071, 5.853, 0.13, fins * 0.142, 3.02, 0.036);
                for (let j = 0; j < fins; j++)
                  trim('wood', color, stop - (j + 0.5) * 0.142, 5.853, 0.177, 0.087, 3.025, 0.089);
              }
              if (span > 2.8) {
                trim('steel', rim, -0.5, 5.91, 0.167, 0.212, 0.68, 0.123);
                trim('light', 0xffddac, -0.5, 5.91, 0.244, 0.128, 0.461, 0.039);
              }
            } else {
              for (const j of [-1, 1])
                trim('wood', 0xbf9673, j * (span / 2 - 0.044), 5.854, 0, 0.076, 3.31, 0.268);
            }
          }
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
          oval(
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
        for (const s of [-1, 1]) {
          part(rim, 0, 0.585, 2.325 * s, 2.13, 0.18, 0.105);
          part(0xe6dec9, 0, 0.587, 2.384 * s, 0.5, 0.143, 0.018, 'flat');
          part(rim, 1.104 * s, 1.13, 0.67, 0.202, 0.091, 0.112);
          part(rim, 1.189 * s, 1.24, 0.69, 0.135, 0.219, 0.319);
          for (const t of [-1, 1]) {
            part(rim, 1.105 * s, 1.031, -0.627 + t * 0.628, 0.048, 0.056, 0.222);
            cylinder('flat', rim, x + 1.21 * s, 0.43, z + t * 1.48, 0.238, 0.047, 0.238, 0, 0, Math.PI / 2);
          }
        }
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
        part(rim, 0, 0.179, 0, a - 0.082, 0.203, b - 0.073, 'wood');
        for (const s of [-1, 1]) {
          for (const t of [-1, 1])
            part(rim, s * (a / 2 - 0.128), 0.076, t * (b / 2 - 0.113), 0.083, 0.152, 0.083, 'wood');
          part(rug, s * (a / 2 - 0.089), 0.415, 0, 0.162, 0.424, b, 'upholstery');
          box(
            'upholstery',
            s < 0 ? 0xebc894 : color,
            x + s * (a * 0.5 - 0.361),
            p.y0 + 0.64,
            z + 0.042,
            0.395,
            0.364,
            0.186,
            0.21 * s,
            -0.221,
            s * 0.16
          );
        }
        const cushion = (a - 0.34) / 3;
        for (let j = -1; j <= 1; j++) {
          part(rug, j * cushion, 0.37, -0.088, cushion - 0.01, 0.231, b - 0.211, 'upholstery');
          box(
            'upholstery',
            rug,
            x + j * cushion,
            p.y0 + 0.609,
            z + b / 2 - 0.144,
            cushion - 0.011,
            0.561,
            0.254,
            0,
            0.105
          );
        }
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
        for (const t of [-1, 1]) {
          for (const s of [-1, 1]) {
            part(color, s * a * 0.238, h * 0.5, t * b * 0.47, a * 0.462, h - 0.177, 0.036, 'wood');
            part(rim, s * a * 0.236, h - 0.185, t * (b * 0.47 + 0.038), a * 0.21, 0.036, 0.047, 'flat');
          }
          part(rim, 0, h * 0.53, t * (b * 0.47 + 0.013), 0.014, h * 0.81, 0.029, 'wood');
        }
        for (let j = 0; j < 3; j++) {
          box(
            'wood',
            [rim, rug, 0xc79564][j],
            x + a * 0.24,
            p.y1 + 0.081 + j * 0.061,
            z,
            0.358,
            0.059,
            0.24,
            0.16 * j
          );
        }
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
          const min = r[lateral + '0'] + 0.34,
            max = r[lateral + '1'] - 0.34;
          if (a[lateral] < min || a[lateral] > max) continue;
          if (
            a.lift === 0
              ? offset < 0.3 || offset > 1.6
              : Math.abs(a.lift - r.top) > 0.05 || offset < -1.2 || offset > 0.2
          )
            continue;
          if (Math.abs(offset) < score) {
            score = Math.abs(offset);
            best = { axis, lateral, edge, min, max, sign, top: r.top, inverted: false };
          }
        }
    return best;
  }
  function stairHeight(a) {
    if (!a.roofs || Math.abs(a.x + 1.5) > 0.94 || a.z > 3.53 || a.z < -4.32) return null;
    const h = FL.clamp(((3.38 - a.z) * 4.2) / 7.2, 0, 4.2);
    return Math.abs(a.lift - h) < 0.45 ? h : null;
  }
  function aligned(a) {
    if (!a.line || a.line.top < 7 || a.lift < 3.43 || a.lift > (a.line.inverted ? 6.58 : 5.6)) return false;
    const { axis, edge } = a.line;
    for (const b of a.solids) {
      if (!b.active || b.y1 <= 5.01 || b.y0 >= 6.91) continue;
      const x = axis === 'x' ? edge : a.x,
        z = axis === 'z' ? edge : a.z;
      if (x > b.x0 - a.r && x < b.x1 + a.r && z > b.z0 - a.r && z < b.z1 + a.r) return false;
    }
    return true;
  }
  function enterWindow(a) {
    if (!aligned(a)) return false;
    const { axis, edge, sign } = a.line,
      target = edge - sign * 0.72;
    const old = a[axis],
      lift = a.lift;
    a[axis] = target;
    a.lift = 4.2;
    if (!a.canStand(1.83)) {
      a[axis] = old;
      a.lift = lift;
      return false;
    }
    releaseRope(a);
    a.latched = true;
    a.view = { x: a.x, z: a.z, y: 5.86, roll: 0 };
    return true;
  }
  function releaseRope(a) {
    a.line = null;
    a.flip = a.lean = a.hold = 0;
    a.view = { x: a.x, y: a.lift + a.eye, z: a.z, roll: 0 };
  }
  function onRope(a, dt, side) {
    // Rotate about the harness. The camera, barrel and hit zones follow the same arc.
    const direction = a.line.inverted ? 1 : 0;
    a.flip = FL.clamp(a.flip + FL.clamp(direction - a.flip, -dt * 2.7, dt * 2.7), 0, 1);
    const turn = a.flip * Math.PI;
    a.lean = FL.damp(a.lean, Number(a.keys.has('KeyE')) - Number(a.keys.has('KeyQ')), 14, dt);
    const angle = turn - 0.72 * a.lean;
    const lateral = -Math.sin(angle) * 0.76;
    const origin = { x: a.x, y: a.lift + 0.9, z: a.z };
    const delta = { x: Math.cos(a.yaw) * lateral, y: 0.76 * Math.cos(angle), z: -Math.sin(a.yaw) * lateral };
    let allowed = 1;
    for (const b of a.solids) if (b.active) allowed = Math.min(allowed, FL.rayBox(origin, delta, b, 0.135));
    a.view = {
      x: a.x + delta.x * allowed,
      y: origin.y + delta.y * allowed,
      z: a.z + delta.z * allowed,
      roll: turn - a.lean * 0.225 - 0.046 * side,
    };
  }
  function climb(a, dt) {
    const key = (k) => Number(a.keys.has(k)),
      space = key('Space');
    if (!space) {
      a.hold = 0;
      a.latched = false;
    }
    if (a.line && space && !a.latched) {
      releaseRope(a);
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
        a.wave = a.vx = a.vz = a.lean = a.flip = a.fovLift = 0;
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
      const screenSide = Math.cos(Math.PI * a.flip) * side;
      a[lateral] = FL.clamp(a[lateral] + (axis === 'x' ? -1 : 1) * sign * screenSide * step, min, max);
      a.lift = FL.clamp(a.lift + vertical * step, 0, top);
      if (a.lift === top || !a.lift) {
        if (a.lift === top) a[axis] = edge - sign * 0.67;
        releaseRope(a);
        a.latched = !!space;
      } else onRope(a, dt, side);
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
  Object.assign(FL, { estatePlan, buildGround, edgeFor, climb, aligned, enterWindow });
})();
