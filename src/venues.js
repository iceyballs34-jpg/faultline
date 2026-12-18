'use strict';
(() => {
  // Room partitions are deterministic. Wider halls and shorter routes alternate across the catalog.
  const places = [
    ['Killhouse', 'Central warehouse with branching passages.'],
    ['Cold Store', 'Cross the freezer aisles to reach the north objective.'],
    ['Switchyard', 'Split lanes lead to the east maintenance bay.'],
    ['Meridian', 'A brass-lined lobby with a west vault.', 0xb98336, 0x273849, 'vault', 0, 12],
    ['Snowline', 'Pale timber dividers around a winter lodge.', 0xb15b41, 0x556a7d, 'timber', 1, 942],
    ['Tideworks', 'Loading sheds on either side of a dry dock.', 0xeb6037, 0x126282, 'freight', 2, 326],
    ['Observatory', 'Satellite control and midnight-blue data rooms.', 0x6974d3, 0x343052, 'data', 3, 16],
    ['Orchard', 'Long planter beds divide a glass atrium.', 0x4b9075, 0x2c554d, 'garden', 4, 57],
    ['Night Train', 'Red luggage bays and an open concourse.', 0xbb3846, 0x404456, 'freight', 5, 183],
    ['Pavilion', 'Slatted tea rooms with a garden perimeter.', 0xba7759, 0x33454b, 'timber', 6, 454],
    ['Helix', 'Clean-room cabinets in a cyan research wing.', 0x0eb2b4, 0x345164, 'data', 1, 176],
    ['Galleria', 'A gold exhibit hall with two cross galleries.', 0xd9943e, 0x404250, 'vault', 2, 254],
    ['Ironworks', 'A foundry with rust-colored loading bays.', 0xb94d21, 0x323a3b, 'freight', 3, 795],
    ['Palm Court', 'A warm sandstone courtyard with split lanes.', 0xdda555, 0x437263, 'garden', 4, 202],
    ['Sundial', 'Oak display cases in a high desert archive.', 0x995d40, 0x785b4a, 'timber', 5, 900],
    ['Undercurrent', 'Subsea signal racks with blue access lanes.', 0x247bbc, 0x183b54, 'data', 6, 234],
    ['Mint', 'Dark steel and bank lockers surround a vault.', 0x31ac89, 0x233839, 'vault', 0, 903],
    ['Ember Hall', 'A copper exhibition floor with timber counters.', 0xc5532e, 0x673e36, 'timber', 2, 488],
    ['Skylink', 'Bright hangar freight lanes with a west bypass.', 0x298fd9, 0x445469, 'freight', 3, 912],
    ['Wintergarden', 'A climate-controlled botanical conservatory.', 0x80af46, 0x2c5549, 'garden', 5, 682],
    ['Redshift', 'Signal hubs behind vermilion cross passages.', 0xd84448, 0x39283b, 'data', 4, 905],
    ['North Quay', 'Lime storage cages in a port customs yard.', 0xa6b73d, 0x364855, 'freight', 1, 33],
    ['Arcade Row', 'Indigo modular cabinets in a split-lane arcade hall.', 0x9056df, 0x373360, 'data', 6, 38],
    ['Citrine', 'Sunlit exhibition cases around a central rotunda.', 0xf0a725, 0x504637, 'vault', 0, 1701],
  ];
  function plan(arena, wall, solids) {
    const [name, note, color, dark, style, pattern, seed] = places[arena];
    let r = seed * 8363 + 23;
    const rand = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const xL = -5.3 - rand() * 2.5,
      xR = 7.15 + rand() * 2.8,
      zN = -4.2 - rand() * 2.25,
      zS = 4 + rand() * 1.45;
    const xs = [-16, xL, Math.abs(xR - 8.5) < 0.86 ? (xR > 8.5 ? 9.36 : 7.64) : xR, 16],
      zs = [-13, zN, zS, 13];
    const siteA = { x: pick([-2.75, 1.45, 3.95]), z: pick([0.35, -0.48, 1.05]) };
    const siteB = pick([
      { x: -11.8, z: 0.6 },
      { x: -9.65, z: -9.28 },
      { x: 1.5, z: -9.75 },
      { x: 12.4, z: -9.6 },
      { x: 12.9, z: 0 },
    ]);
    const keep = [
      [-0.86, 2.32],
      [2.2, -2],
      [5.75, 2.32],
      [0.39, -0.69],
      [4.85, -1.61],
      [-3.8, 10.8],
      [1.95, 11.52],
      [-8.1, 11.5],
      [8.5, 11.62],
      [12, 8.55],
      [siteA.x, siteA.z],
      [siteB.x, siteB.z],
    ];
    function divider(axis, line, a, b, feature) {
      const len = b - a,
        center = (a + b) / 2,
        dir = rand() < 0.5 ? 1 : -1;
      const gaps =
        len < 6.6
          ? [[center, 2.15, 'open']]
          : [
              [center + dir * len * 0.23, 2.18, 'open'],
              [center - dir * len * 0.23, 2.04, feature],
            ];
      if (len > 11) gaps.push([center, 1.72, pick(['door', 'window', 'open', 'soft'])]);
      wall(
        axis,
        line,
        a,
        b,
        pick(['stone', 'slate', 'oxide']),
        gaps.sort((a, b) => a[0] - b[0]),
        3.97
      );
    }
    const omit = [
      [1, 9],
      [3, 8],
      [6, 11],
      [0, 5],
      [2, 4],
      [7, 10],
      [0, 11],
    ][pattern];
    for (let k = 0; k < 12; k++) {
      if (omit.includes(k)) continue;
      const vert = k >= 6,
        i = k % 3,
        j = Math.floor((k % 6) / 3) + 1,
        arr = vert ? zs : xs;
      const kind = pick(['soft', 'soft', 'window', 'door', 'crawl', 'crouch']);
      divider(vert ? 'z' : 'x', vert ? xs[j] : zs[j], arr[i], arr[i + 1], kind);
    }
    // Keep the central chamber clear. Place cover only where the entry lanes stay open.
    keep.push([0, 0], [-2.1, 0], [2.1, 0], [4.7, 0], [0, 7.08]);
    // Reserve space at all doors, spawns, sites and movement lanes.
    const cases = [];
    for (let n = 0; n < 300 && cases.length < 23; n++) {
      const x = rand() * 28.6 - 14.3,
        z = rand() * 21.5 - 10.75;
      let w = 1.28 + rand() * 0.9,
        d = 1.04 + rand() * 0.33;
      if (rand() < 0.45) [w, d] = [d, w];
      if (keep.some(([a, b]) => Math.abs(a - x) < w / 2 + 1.44 && Math.abs(b - z) < d / 2 + 1.44)) continue;
      if (
        solids.some(
          (b) => Math.abs(b.x - x) < (b.w + w) / 2 + 1.08 && Math.abs(b.z - z) < (b.d + d) / 2 + 1.08
        )
      )
        continue;
      if (
        cases.some(
          ([a, b, c, , e]) => Math.abs(a - x) < (w + c) / 2 + 1.21 && Math.abs(b - z) < (d + e) / 2 + 1.21
        )
      )
        continue;
      cases.push([x, z, w, pick([0.91, 1.27, 1.86]), d, 1]);
    }
    return { name, color, dark, style, cases, siteA, siteB };
  }
  function props(batch, b, v) {
    const { box, cylinder, oval } = batch,
      { x, z, w, h, d } = b;
    const { color, dark, style } = v;
    const add = (paint, y, dx, dy, dz, offset = 0) => box('steel', paint, x, y, z + offset, dx, dy, dz);
    add(dark, h * 0.47, w * 0.96, h * 0.94, d * 0.96);
    add(color, h - 0.05, w, 0.1, d);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        box(
          'steel',
          0x303f49,
          x + s * (w * 0.5 - 0.061),
          h * 0.49,
          z + t * (d * 0.5 - 0.047),
          0.125,
          h * 0.93,
          0.103
        );
        for (const y of [0.143, h - 0.136])
          box('flat', 0xb4b2a2, x + s * (w * 0.5 - 0.061), y, z + t * (d * 0.5 - 0.032), 0.105, 0.032, 0.097);
      }
      if (style !== 'garden') {
        box('steel', 0x202c35, x + s * w * 0.479, h * 0.59, z, 0.035, 0.19, d * 0.47);
        box('steel', 0x7a878e, x + s * w * 0.493, h * 0.59, z, 0.028, 0.065, d * 0.43);
      }
    }
    if (style === 'timber' || style === 'freight') {
      for (let k = 0; k < 8; k++) {
        const f = (k - 3.5) * w * 0.117;
        box(
          style === 'timber' ? 'wood' : 'steel',
          k % 3 ? color : dark,
          x + f,
          h * 0.51,
          z,
          w * 0.093,
          h * 0.81,
          d
        );
      }
    } else if (style === 'garden') {
      add(0x978772, h * 0.79, w, 0.22, d);
      for (let k = 0; k < 9; k++)
        oval(
          'flat',
          k % 2 ? 0x467256 : 0x74a754,
          x + Math.sin(k * 15) * w * 0.31,
          h + 0.08,
          z + Math.cos(k * 12) * d * 0.25,
          0.22,
          0.32,
          0.24,
          k,
          0.4 * Math.sin(k)
        );
    } else
      for (const dir of [-1, 1]) {
        const n = Math.floor(h * 4);
        for (let k = 0; k < n; k++) {
          const y = 0.14 + k * 0.23;
          add(style === 'vault' ? 0x928569 : 0x141e29, y, w * 0.91, 0.195, 0.06, dir * d * 0.484);
          box(
            style === 'vault' ? 'steel' : 'light',
            style === 'vault' ? 0xffd899 : k % 2 ? color : 0x9affda,
            x + 0.21 * w,
            y,
            z + dir * (d * 0.484 + 0.037),
            0.18,
            0.036,
            0.024
          );
          if (style === 'vault')
            cylinder('steel', 0x282c33, x - 0.23 * w, y, z + dir * d * 0.5, 0.09, 0.1, 0.09, 0, Math.PI / 2);
        }
      }
    add(0x242b31, 0.072, w, 0.14, d);
  }
  Object.assign(FL, { venues: places, venuePlan: plan, venueProp: props });
})();
