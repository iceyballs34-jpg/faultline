'use strict';
(() => {
  function buildHall(batch, art, layout) {
    const { box, face, cylinder } = batch,
      { plate } = art;
    const pi = Math.PI,
      half = pi / 2;
    const dark = 0x33404a,
      steel = 0x69737a,
      bone = 0xe6e7de,
      safety = 0xf6a831,
      red = 0xd44920;
    const rnd = FL.randomSequence(6242);
    // Concrete expansion joints, patched screed, worn lane markings.
    box('slab', 0x939495, 0, -0.13, 0, 32.6, 0.25, 26.7);
    for (let x = -14; x < 16; x += 4) {
      for (let z = -12; z < 13; z += 4) {
        const grey = [0xa5a6a4, 0xa6a5a1, 0xa1a1a0, 0xaaa9a5][Math.floor(rnd() * 4)];
        box('slab', grey, x, -0.044, z, 3.986, 0.088, 3.98);
      }
    }
    const line = (x, z, w, d, c = safety) => box('slab', c, x, 0.002, z, w, 0.004, d);
    for (const x of [-5.35, -3.12, 8.96, 10.11]) line(x, 1.9, 0.095, 21.9);
    for (const z of [5.9, 8.24, -5.54]) {
      line(-10.69, z, 10.6, 0.105);
      line(2.91, z, 11.98, 0.105);
      line(13.07, z, 5.86, 0.105);
    }
    for (let i = 0; i < 22; i++) line(-0.55 + i * 0.25, 4.92, 0.115, 0.38);
    for (const x of [-14.35, -11.2, 12.95]) {
      line(x, 11.4, 0.085, 3.18);
      line(x, -11.3, 0.085, 3.4);
    }
    for (const [x, z, turn] of [
      [-4.26, 7, 0],
      [-4.26, -2, 0],
      [2.08, 7.1, 0],
      [9.5, 3, pi],
      [-9.14, -5.25, half],
      [-0.7, -5.25, half],
    ]) {
      face('arrow', 0xf7d6a2, x, 0.009, z, 1.08, 1.47, turn, -half);
    }
    if (FL.fast) {
      box('light', 0xc8dbef, 0, 10.8, 0, 33, 0.12, 27);
      for (let x = -12; x <= 12; x += 6) {
        box('steel', steel, x, 9.57, 0, 0.21, 0.42, 26);
        for (const sign of [-1, 1]) {
          box('light', 0xc8def1, x, 7.9, sign * 12.9, 5.8, 2.1, 0.08);
          box('steel', dark, x, 5.2, sign * 12.8, 5.98, 0.18, 0.43);
        }
      }
      for (let z = -12; z < 13; z += 4) {
        box('steel', dark, 0, 9.1, z, 32, 0.37, 0.25);
        for (const sign of [-1, 1]) {
          box('light', 0xcfdeec, sign * 15.91, 7.8, z, 0.09, 2.1, 3.8);
          box('steel', steel, sign * 15.5, 5.3, z, 0.8, 0.26, 4.05);
          box('light', 0xffebc9, sign * 6, 8.89, z, 2.54, 0.05, 0.2);
        }
      }
      return;
    }
    for (const x of [-6.13, 10.78]) {
      for (let z = 7.85; z < 13; z += 1.32) {
        box('steel', dark, x, 0.002, z, 0.34, 0.01, 1.31);
        for (let i = -6; i < 7; i++) box('steel', steel, x, 0.01, z + i * 0.095, 0.31, 0.018, 0.032);
      }
    }
    // Small chips and streaks accumulate around partitions.
    for (let i = 0; i < 820; i++) {
      const x = rnd() * 32 - 16,
        z = rnd() * 26 - 13;
      const r = 0.008 + rnd() ** 3 * 0.052;
      box(
        'flat',
        rnd() > 0.45 ? 0x737574 : 0xb5b0a4,
        x,
        0.006,
        z,
        r,
        0.009 + rnd() * 0.01,
        r * 1.5,
        rnd() * pi
      );
    }
    // Clerestory panes, deep ribs and an elevated service gallery.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const x = -14 + i * 4;
        box('steel', dark, x - 2, 5.3, sign * 12.76, 0.23, 10.6, 0.37);
        box('steel', steel, x - 2, 5.3, sign * 12.54, 0.39, 10.6, 0.08);
        box('steel', dark, x, 8.08, sign * 12.79, 3.82, 3.5, 0.16);
        for (let j = 0; j < 5; j++)
          for (let k = 0; k < 3; k++) {
            const pane = [0xd9f1fc, 0xc4ddea, 0xabc4d3, 0x99b6c7][Math.floor(rnd() * 4)];
            box('light', pane, x - 1.48 + j * 0.74, 7 + k * 1.1, sign * 12.68, 0.68, 1.03, 0.055);
          }
        for (let n = 0; n < 10; n++)
          box('steel', 0x737f87, x - 1.9 + n * 0.4, 5.26, sign * 12.93, 0.035, 1.87, 0.085);
      }
      for (let i = 0; i < 7; i++) {
        const z = -12 + i * 4;
        box('steel', dark, sign * 15.8, 5.32, z, 0.26, 10.7, 0.36);
        box('steel', steel, sign * 15.59, 5.32, z, 0.14, 10.7, 0.48);
        box('steel', dark, sign * 15.82, 8.01, z, 0.16, 3.62, 3.82);
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 5; j++) {
            const c = [0xe6f5ff, 0x9cb7c9, 0xc2d7e2][Math.floor(rnd() * 3)];
            box('light', c, sign * 15.71, 6.9 + 1.1 * k, z - 1.48 + 0.74 * j, 0.05, 1.01, 0.68);
          }
      }
      for (const y of [4.5, 6.17, 9.92]) {
        box('steel', dark, 0, y, sign * 12.47, 32, 0.3, 0.38);
        box('steel', dark, sign * 15.53, y, 0, 0.42, 0.3, 26);
      }
      box('steel', dark, sign * 15, 4.57, 0, 2.06, 0.16, 25.6);
      for (let z = -12; z <= 12; z += 2) {
        box('steel', safety, sign * 14, 5.13, z, 0.061, 1.06, 0.061);
        box('steel', steel, sign * 15.01, 4.37, z, 2.1, 0.23, 0.12);
      }
      for (const y of [5, 5.63]) box('steel', safety, sign * 14, y, 0, 0.063, 0.06, 24);
      for (const [y, c] of [
        [3.67, red],
        [3.94, 0x5a6c79],
      ]) {
        cylinder('steel', c, sign * 15.44, y, 0, 0.16, 25, 0.16, 0, half);
        for (let z = -12; z < 13; z += 2)
          cylinder('steel', dark, sign * 15.44, y, z, 0.19, 0.09, 0.19, 0, half);
      }
      // Loading shutters in the end walls.
      for (const x of [-10, 10]) {
        const z = sign * 12.82;
        box('steel', 0x263443, x, 2.05, z, 5.05, 4.1, 0.18);
        for (let i = 0; i < 20; i++)
          box('steel', 0x69767e, x, 0.095 + i * 0.188, z - sign * 0.1, 4.56, 0.172, 0.09);
        box('steel', 0x374752, x, 3.98, z - sign * 0.166, 5.14, 0.45, 0.43);
        for (const a of [-1, 1]) {
          box('steel', safety, x + 2.37 * a, 1.02, z - sign * 0.132, 0.144, 2, 0.21);
          for (let k = 0; k < 4; k++)
            box('steel', dark, x + 2.37 * a, 0.3 + k * 0.45, z - sign * 0.143, 0.15, 0.177, 0.227);
        }
        box('light', 0xffd8ac, x, 4.23, z - sign * 0.362, 1.6, 0.07, 0.081);
      }
    }
    // Segmented roof with translucent strips. Only the frame casts shadows.
    box('light', 0xc2d9e7, 0, 10.86, 0, 32.6, 0.1, 26.5);
    for (let i = -4; i <= 4; i++) {
      const x = i * 4;
      if (i !== 0 && i !== 1 && i !== -2) box('steel', 0x53606b, x, 10.62, 0, 2.45, 0.1, 26);
      for (const k of [-1, 1]) box('steel', dark, x + k * 1.28, 10.52, 0, 0.125, 0.24, 26);
      box('steel', steel, x, 10.42, 0, 0.075, 0.15, 26);
    }
    for (let z = -12; z <= 12; z += 4) {
      for (const y of [10.28, 9.02]) {
        box('steel', dark, 0, y, z, 32, 0.21, 0.17);
        box('steel', steel, 0, y - 0.119, z, 32, 0.045, 0.28);
      }
      for (let k = 0; k < 20; k++)
        box('steel', dark, -15.2 + k * 1.6, 9.65, z, 2.03, 0.115, 0.116, 0, 0, (k % 2 ? -1 : 1) * 0.669);
      for (let x = -12; x < 16; x += 8) {
        cylinder('steel', dark, x, 8.5, z, 0.043, 1.1, 0.043);
        box('steel', dark, x, 7.96, z, 2.55, 0.15, 0.54);
        box('light', 0xfff9d7, x, 7.872, z, 2.39, 0.05, 0.405);
      }
    }
    // Bridge crane and painted trolley.
    for (const z of [-6, -4.3]) {
      box('steel', safety, 0, 7.84, z, 31.9, 0.56, 0.27);
      for (const y of [7.56, 8.15]) box('steel', 0xc87c24, 0, y, z, 32, 0.08, 0.47);
    }
    box('steel', 0xdb731e, 6, 7.39, -5.18, 2.68, 0.73, 2.13);
    face(plate('MAX  12 T'), bone, 6, 7.4, -4.1, 1.96, 0.44);
    for (let x of [5.82, 6.18]) cylinder('steel', dark, x, 6.4, -5, 0.043, 1.75, 0.043);
    box('steel', safety, 6, 5.56, -5, 0.64, 0.47, 0.48);
    face('strip', bone, 6, 5.6, -4.75, 0.61, 0.22);
    // Sagging utility cables.
    for (const [ax, az, bx, bz, h, sag] of [
      [-15, 6, 8, 4, 6.9, 1.95],
      [-15, 6, 8, 4, 6.93, 1.68],
      [-11, -5, 10, -8, 7.4, 1.6],
      [2, -12, 14, -8, 7.6, 2],
    ]) {
      const dx = bx - ax,
        dz = bz - az,
        yaw = -Math.atan2(dz, dx);
      for (let i = 0; i < 28; i++) {
        const f = (t) => h - 4 * t * (1 - t) * sag;
        const u = (i + 0.5) / 28,
          v = f(i / 28),
          end = f((i + 1) / 28);
        const span = Math.hypot(dx, dz) / 28;
        box(
          'flat',
          0x161d22,
          ax + dx * u,
          (v + end) / 2,
          az + dz * u,
          Math.hypot(span, end - v) + 0.01,
          0.031,
          0.031,
          yaw,
          0,
          Math.atan2(end - v, span)
        );
      }
    }
  }
  FL.buildHall = buildHall;
})();
