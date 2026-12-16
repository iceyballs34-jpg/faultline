'use strict';
globalThis.FL = globalThis.FL || {};
(() => {
  // Dimensions are in metres. +Z is south. The same boxes drive rendering,
  // player collision, the floor plan, targeting and Cannon's static shapes.
  function createLayout() {
    const solids = [],
      openings = [],
      blocks = [],
      markings = [];
    const box = (x, y, z, w, h, d, kind, style, axis = 'x') => {
      const obj = {
        id: solids.length,
        x,
        y,
        z,
        w,
        h,
        d,
        kind,
        style,
        axis,
        x0: x - w / 2,
        x1: x + w / 2,
        y0: y - h / 2,
        y1: y + h / 2,
        z0: z - d / 2,
        z1: z + d / 2,
        active: true,
        breakable: kind === 'drywall' || kind === 'boards',
      };
      solids.push(obj);
      return obj;
    };
    const H = 3.8;
    function wall(axis, line, start, end, style = 'stone', gaps = [], height = H) {
      function segment(a, b, bottom, top, kind, finish = style, depth = 0.25) {
        const middle = (a + b) / 2,
          len = b - a;
        if (len < 0.001 || top <= bottom) return;
        return axis === 'x'
          ? box(middle, (top + bottom) / 2, line, len, top - bottom, depth, kind, finish, axis)
          : box(line, (top + bottom) / 2, middle, depth, top - bottom, len, kind, finish, axis);
      }
      let cursor = start;
      for (const [center, width, type, top = 2.55] of gaps) {
        const a = center - width / 2,
          b = center + width / 2;
        if (a < cursor || b > end) throw Error('Overlapping wall openings');
        segment(cursor, a, 0, height, 'wall');
        const bottom = type === 'window' ? 0.87 : 0;
        const cap = type === 'soft' ? height : top;
        segment(a, b, cap, height, 'lintel');
        if (bottom) segment(a, b, 0, bottom, 'sill');
        if (type === 'soft') segment(a, b, 0, cap, 'drywall', 'drywall', 0.155);
        if (type === 'door' || type === 'window') segment(a, b, bottom, cap, 'boards', 'oak', 0.095);
        openings.push({ axis, line, center, width, top: cap, bottom, type });
        cursor = b;
      }
      segment(cursor, end, 0, height, 'wall');
    }
    for (const s of [-1, 1]) {
      wall('x', 13.16 * s, -16.3, 16.3, 'perimeter', [], 11);
      wall('z', 16.15 * s, -13.1, 13.1, 'perimeter', [], 11);
    }
    // Unit 01, with a high parapet and a boarded entrance.
    wall('x', 4, -2, 0.86, 'oxide', [], 4.32);
    wall(
      'x',
      4,
      0.86,
      7.8,
      'stone',
      [
        [2.06, 1.94, 'door', 2.78],
        [5.86, 2.4, 'window', 2.42],
      ],
      4.32
    );
    wall(
      'z',
      -2,
      -3.5,
      4,
      'slate',
      [
        [-1.95, 1.9, 'open'],
        [1.52, 2.45, 'soft'],
      ],
      4.32
    );
    wall(
      'z',
      7.8,
      -3.5,
      4,
      'stone',
      [
        [-1.8, 2.1, 'soft'],
        [1.95, 1.82, 'open'],
      ],
      4.32
    );
    wall(
      'x',
      -3.5,
      -2,
      7.8,
      'slate',
      [
        [0.1, 1.8, 'open'],
        [4.8, 2.8, 'soft'],
      ],
      4.32
    );
    wall('z', 2.95, -3.48, 0.65, 'oxide', [[-1.8, 1.65, 'crouch', 1.38]]);
    wall('x', 0.65, 2.95, 5.85, 'stone');
    // West annex and low service cut-through.
    wall('x', 5, -15.98, -6.4, 'slate', [
      [-13.5, 2.3, 'soft'],
      [-8.2, 1.84, 'open'],
    ]);
    wall('z', -6.4, -4, 5, 'stone', [
      [-1.95, 1.86, 'door'],
      [2.6, 1.9, 'crawl', 0.76],
    ]);
    wall('x', -4, -15.98, -6.4, 'stone', [
      [-13.1, 1.85, 'open'],
      [-9, 2.45, 'soft'],
    ]);
    wall('z', -11, -1.9, 5, 'oxide', [[1.5, 1.95, 'open']]);
    // North loading area and maintenance route.
    wall('x', -7, -9.8, 3.3, 'slate', [
      [-7.2, 1.92, 'door'],
      [-3.75, 2.45, 'soft'],
      [1.2, 1.96, 'open'],
    ]);
    wall('z', 3.3, -13, -7, 'stone', [[-10, 2, 'crouch', 1.39]]);
    wall('z', 10.8, -8.8, 2.65, 'slate', [
      [-6.55, 2.1, 'open'],
      [-2.85, 2.65, 'soft'],
      [1, 1.76, 'door'],
    ]);
    wall('x', -8.8, 10.8, 16, 'oxide', [[13.54, 2.04, 'open']]);
    wall('x', 6.55, 9.85, 16, 'stone', [
      [12, 1.66, 'open'],
      [14.6, 1.68, 'crawl', 0.74],
    ]);
    const cases = [
      [-10.5, 8.6, 1.9, 0.97, 1.22, 2],
      [-13.8, 10.45, 2.3, 1.2, 1.6, 1],
      [-6.7, 7.6, 1.7, 0.84, 1.08, 1],
      [5.9, 5.22, 1.76, 0.78, 1.2, 2],
      [7.82, 5.46, 1.6, 0.94, 1.19, 1],
      [6.57, 6.6, 1.1, 0.67, 0.79, 1],
      [10.2, 10.7, 2.36, 1.08, 1.48, 2],
      [12.9, 10.9, 2.1, 1.14, 1.55, 1],
      [14.75, 3, 1.55, 0.88, 1.25, 2],
      [12.7, -4.6, 1.68, 0.96, 1.17, 1],
      [14.4, -6.1, 1.6, 0.79, 1.1, 1],
      [8.74, -10.15, 2.4, 1.25, 1.42, 2],
      [6, -6.5, 1.7, 0.9, 1.22, 1],
      [-7.9, -11.7, 2.2, 0.99, 1.37, 2],
      [-12.1, -8.7, 1.7, 1.05, 2.12, 1],
      [-2.4, -9.25, 1.83, 0.87, 1.26, 1],
      [-14.6, -1.7, 1.54, 0.83, 1.74, 2],
      [-12.9, 3.5, 1.7, 0.86, 1.05, 1],
      [-8.7, 0.8, 1.67, 0.82, 1.19, 1],
      [0.26, 1.33, 1.8, 0.8, 1.2, 1],
      [6.41, -1.66, 1.5, 0.89, 1.34, 2],
      [4.6, 2.7, 1.2, 0.67, 1.08, 1],
    ];
    for (const [x, z, w, h, d, count] of cases) {
      const b = box(
        x,
        (h * count) / 2,
        z,
        w,
        h * count,
        d,
        'case',
        blocks.length % 3 === 0 ? 'grey' : 'army'
      );
      b.count = count;
      blocks.push(b);
    }
    // Painted unit numbers and wayfinding are in world space, independent of the view.
    markings.push(
      [-0.55, 2.29, 4.132, 0, '01', 2.17],
      [-10.04, 2.32, 5.133, 0, '02', 1.42],
      [-9.26, 2.18, -6.867, 0, '03', 1.22],
      [10.668, 2.12, -0.95, -Math.PI / 2, '04', 1.13],
      [15.865, 2.2, -1, -Math.PI / 2, 'E', 1.78],
      [-15.865, 2.2, 8.6, Math.PI / 2, 'W', 2],
      [1, 2.75, -12.87, 0, 'N', 2],
      [-4, 2.35, 12.87, Math.PI, 'S', 2]
    );
    return { solids, openings, blocks, markings, spawn: { x: -3.8, z: 10.8, yaw: -0.714, pitch: -0.032 } };
  }
  function zone(x, z) {
    if (z > 5) return 'South entry';
    if (z < -7) return 'Loading bay';
    if (x < -6.4 && z > -4) return 'West annex';
    if (x < -2) return 'West passage';
    if (x > 7.8) return 'East service';
    if (z < -3.5) return 'North passage';
    return 'Unit 01';
  }
  Object.assign(FL, { createLayout, zone });
})();
