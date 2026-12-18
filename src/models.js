'use strict';
(() => {
  function kit(T) {
    const ink = 0x19232d,
      black = 0x0c121a,
      rim = 0x536575,
      light = 0x9ca9ae,
      grey = 0x344453;
    const mats = {
      mats: {
        shell: FL.fast
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.22, roughness: 0.51 }),
        glow: new T.MeshBasicMaterial({ vertexColors: true }),
      },
    };
    mats.mats.fabric = FL.fast
      ? mats.mats.shell
      : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02 });
    mats.mats.alloy = FL.fast
      ? mats.mats.shell
      : new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.56 });
    mats.mats.optic = new T.MeshPhongMaterial({ vertexColors: true, shininess: 102, specular: 0xb3dcf1 });
    function build(fn) {
      const geo = FL.geometryBatch(T, mats);
      fn(
        (...a) => geo.box('shell', ...a),
        (...a) => geo.cylinder('shell', ...a),
        (...a) => geo.box('glow', ...a),
        (...a) => geo.oval('fabric', ...a),
        (...a) => geo.oval('optic', ...a),
        (...a) => geo.box('alloy', ...a),
        (...a) => geo.box('fabric', ...a)
      );
      return geo.finish();
    }
    const add = (g, mesh, x = 0, y = 0, z = 0) => {
      g.add(mesh);
      mesh.position.set(x, y, z);
      return mesh;
    };
    function compact(op, held) {
      const accent = op.color,
        pump = op.gun === 9,
        twin = op.gun === 10,
        long = pump || twin;
      const top = op.signature
        ? [
            0x536879, 0x917861, 0x355954, 0x73583a, 0x766049, 0x3d546a, 0x5d5666, 0x794d47, 0x607570,
            0x4b4948, 0x425945, 0x765958, 0x535672, 0x635749,
          ][op.finish]
        : [0x536579, 0x997351, 0x4c695c, 0x868d99, 0x505861, 0x8c6146][op.gun - 5];
      return build((b, c, e, oval, lens, metal, pad) => {
        const mid = long ? -0.081 : 0.054;
        b(ink, 0, 0.024, 0.09, 0.081, 0.091, 0.216);
        metal(top, 0, 0.075, mid, 0.086, 0.067, long ? 0.36 : 0.314);
        b(black, 0, -0.085, 0.139, 0.066, 0.192, 0.094, 0, -0.2);
        b(top, 0, -0.182, 0.16, 0.078, 0.022, 0.109);
        b(ink, 0, -0.057, 0.043, 0.04, 0.013, 0.084);
        b(black, 0, -0.023, 0.008, 0.039, 0.078, 0.015);
        metal(0x596471, 0, -0.024, 0.064, 0.016, 0.044, 0.014, 0, 0.312);
        metal(0x596471, 0, -0.042, 0.059, 0.016, 0.012, 0.017);
        metal(ink, 0, 0.106, 0.163, 0.08, 0.012, 0.042);
        metal(0x657483, 0, 0.107, 0.024, 0.068, 0.008, 0.195);
        metal(rim, 0, 0.014, -0.038, 0.067, 0.037, 0.086);
        for (const sign of [-1, 1]) {
          metal(0x374755, sign * 0.038, -0.081, 0.148, 0.012, 0.147, 0.076, 0, -0.2);
          for (const y of [-0.134, -0.032])
            metal(0x93a3a8, sign * 0.046, y, 0.151 - 0.22 * (y + 0.08), 0.006, 0.013, 0.013);
        }
        for (let i = 0; i < 6; i++) b(black, 0, 0.072, 0.178 - i * 0.012, 0.09, 0.052, 0.005, 0, -0.22);
        b(accent, 0, 0.036, 0.204, 0.069, 0.018, 0.016);
        for (let s of [-1, 1]) {
          b(black, s * 0.028, 0.117, 0.162, 0.026, 0.042, 0.034);
          e(0xcff8ab, s * 0.028, 0.125, 0.181, 0.008, 0.01, 0.007);
        }
        if (op.signature) {
          for (const s of [-1, 1]) {
            metal(top, s * 0.034, -0.102, 0.141, 0.014, 0.121, 0.062, 0, -0.2);
            for (let j = 0; j < 1 + (op.finish % 4); j++)
              b(accent, s * 0.047, 0.066, 0.026 + 0.015 * j, 0.005, 0.052, 0.007, 0, -0.43);
            for (let j = 0; j < 3; j++)
              c(0x8c9798, s * 0.046, 0.053, 0.139 + j * 0.015, 0.011, 0.007, 0.011, 0, 0, Math.PI / 2);
          }
          b(top, 0, -0.013, 0.177, 0.078, 0.044, 0.086);
          b(accent, 0, -0.181, 0.157, 0.078, 0.01, 0.098);
          if (!long) {
            const span = [0.04, 0.069, 0.026, 0.064, 0.104, 0.08, 0.153, 0.031, 0.066, 0.105][op.model];
            c(ink, 0, 0.068, -0.098 - span / 2, 0.056, span, 0.056, 0, Math.PI / 2);
            c(top, 0, 0.068, -0.092 - span, 0.069, 0.025, 0.069, 0, Math.PI / 2);
            if (op.gun === 8) {
              c(top, 0, 0.064, -0.119 - span / 2, 0.064, span + 0.035, 0.064, 0, Math.PI / 2);
              b(ink, 0, 0.034, 0.043, 0.134, 0.011, 0.067);
              for (const s of [-1, 1]) {
                metal(ink, s * 0.061, 0.005, 0.043, 0.009, 0.01, 0.064);
                metal(ink, s * 0.061, 0.058, 0.043, 0.009, 0.01, 0.064);
                metal(0x7c8c98, 0.045 * s, 0.083, -0.074, 0.012, 0.026, 0.102);
                for (let k = 0; k < 3; k++)
                  metal(black, 0.051 * s, 0.085, -0.047 - k * 0.026, 0.005, 0.015, 0.013);
              }
              c(black, 0, 0.061, -0.224, 0.036, 0.012, 0.036, 0, Math.PI / 2);
            } else if (op.gun === 7) {
              b(top, 0, 0.063, -0.06, 0.094, 0.101, 0.16);
              b(ink, 0, -0.214, 0.169, 0.077, 0.131, 0.081, 0, -0.17);
              b(top, 0, -0.27, 0.18, 0.079, 0.036, 0.087);
              for (let j = 0; j < 4; j++) b(black, 0, 0.073, -0.041 - j * 0.02, 0.098, 0.029, 0.01, 0, -0.25);
            } else {
              metal(top, 0, 0.034, -0.076, 0.079, 0.062, 0.092);
              b(ink, 0, 0.003, -0.065, 0.068, 0.035, 0.079);
              lens(0x2d617e, 0, 0.003, -0.105, 0.038, 0.026, 0.009);
            }
          } else
            for (const s of [-1, 1]) {
              metal(top, 0.058 * s, 0.052, -0.109, 0.022, 0.107, 0.138);
              b(accent, 0.065 * s, 0.054, -0.129, 0.016, 0.026, 0.065);
            }
        }
        if (long) {
          for (const s of twin ? [-1, 1] : [0])
            c(ink, s * 0.034, 0.079, -0.34, 0.067, 0.388, 0.067, 0, Math.PI / 2);
          if (pump) {
            c(rim, 0, 0.011, -0.331, 0.052, 0.351, 0.052, 0, Math.PI / 2);
            for (let n = 0; n < 9; n++)
              b(n % 2 ? grey : ink, 0, -0.006, -0.237 - n * 0.02, 0.109, 0.094, 0.019);
          } else b(top, 0, 0.004, -0.246, 0.102, 0.087, 0.236);
          for (let i = 0; i < 4; i++) c(accent, -0.055, 0.029, 0.07 - i * 0.042, 0.038, 0.103, 0.038);
        } else {
          c(black, 0, 0.068, -0.104, 0.046, 0.035, 0.046, 0, Math.PI / 2);
          if (op.gun === 8) {
            c(rim, 0, 0.024, 0.043, 0.133, 0.104, 0.133, 0, Math.PI / 2);
            c(grey, 0, 0.061, -0.136, 0.053, 0.171, 0.053, 0, Math.PI / 2);
          }
          if (op.gun === 7) b(ink, 0, -0.212, 0.17, 0.06, 0.156, 0.076, 0, -0.15);
          if (op.gun === 6) b(grey, 0, 0.024, -0.046, 0.087, 0.048, 0.13);
        }
        b(black, 0, 0.12, long ? -0.506 : -0.08, 0.019, 0.045, 0.036);
        e(accent, 0, 0.133, long ? -0.49 : -0.061, 0.012, 0.022, 0.008);
        for (const s of [-1, 1]) {
          metal(0x687580, s * 0.042, 0.034, 0.084, 0.009, 0.012, 0.078);
          c(light, s * 0.046, 0.011, 0.174, 0.012, 0.005, 0.012, 0, 0, Math.PI / 2);
          for (let j = 0; j < 7; j++)
            b(rim, s * 0.034, -0.04 - 0.017 * j, 0.144 + 0.003 * j, 0.009, 0.006, 0.066, 0, -0.1);
          if (!long) metal(ink, s * 0.032, 0.1, 0.06, 0.016, 0.014, 0.117);
        }
        if (held) {
          oval(ink, -0.088, -0.107, long ? -0.206 : 0.087, 0.135, 0.135, 0.17);
          c(grey, 0.108, -0.247, 0.286, 0.131, 0.401, 0.118, 0.33, 0.77);
          b(ink, 0.042, -0.099, 0.161, 0.126, 0.136, 0.159, 0, -0.29);
          c(ink, -0.163, -0.202, long ? -0.026 : 0.191, 0.12, 0.46, 0.131, -0.42, -1.05);
          b(black, -0.071, -0.082, long ? -0.228 : 0.088, 0.124, 0.135, 0.166, 0.1, -0.28);
          for (let j = 0; j < 4; j++)
            b(grey, -0.042, -0.042, long ? -0.301 + j * 0.032 : 0.036 + j * 0.026, 0.099, 0.08, 0.024);
        }
      });
    }
    // Shared material library keeps weapon previews, world meshes and first-person rigs consistent.
    const burnish = new T.MeshStandardMaterial({ color: 0x49535a, metalness: 0.68, roughness: 0.35 });
    const rubber = new T.MeshStandardMaterial({ color: 0x151a1f, metalness: 0.14, roughness: 0.74 });
    if (!FL.fast) {
      const pixels = new Uint8Array(128 * 128 * 4);
      let seed = 523;
      for (let i = 0; i < pixels.length; i += 4) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const patina = 218 + ((seed >>> 27) % 31) + Math.sin(i / 512) * 5;
        pixels.set([patina, patina, patina, 255], i);
      }
      const grain = new T.DataTexture(pixels, 128, 128);
      grain.wrapS = grain.wrapT = T.RepeatWrapping;
      grain.magFilter = T.LinearFilter;
      grain.needsUpdate = true;
      const mat = mats.mats.shell;
      mat.map = grain;
      mat.bumpMap = grain;
      mat.bumpScale = 0.00042;
      mat.roughnessMap = grain;
      const thread = new Uint8Array(64 * 64 * 4);
      for (let i = 0; i < 4096; i++) {
        const x = i % 64,
          y = i >> 6,
          k = 175 + ((x + 2 * y) % 5) * 12 + Math.floor(18 * Math.sin(0.3 * x + 0.6 * y));
        thread.set([k, k, k, 255], i * 4);
      }
      const twill = new T.DataTexture(thread, 64, 64);
      twill.wrapS = twill.wrapT = T.RepeatWrapping;
      twill.repeat.set(3, 3);
      twill.magFilter = T.LinearFilter;
      twill.minFilter = T.LinearMipmapLinearFilter;
      twill.generateMipmaps = true;
      twill.needsUpdate = true;
      Object.assign(mats.mats.fabric, { map: twill, bumpMap: twill, bumpScale: 0.00036 });
      Object.assign(mats.mats.alloy, { roughnessMap: grain, bumpMap: grain, bumpScale: 0.00018 });
    }
    function pulse(op, held) {
      if (op.gun >= 5 && op.gun <= 10) return compact(op, held);
      const group = op.family ?? (op.side ? 1 : 0),
        v = op.variant ?? op.id % 5;
      const small = group === 1,
        long = group === 2,
        belt = group === 3,
        pump = group === 4;
      const charcoal = 0x20262b,
        anodized = 0x3b444c,
        edge = 0x79828a,
        polymer = 0x1a1f23,
        brass = 0xb29053;
      const coat = [0x444e52, 0x8f795a, 0x515849, 0x595960, 0x754e3b][v];
      const nose = [0.36, 0.225, 0.51, 0.445, 0.42][group] + 0.014 * v,
        short = small ? 0.16 : 0.24;
      const muzzle = nose + (small ? 0.066 : long ? 0.21 : 0.11) + (v === 2 ? 0.1 : 0);
      const compactStock = small || v === 2;
      const model = build((b, c, e, oval, lens, metal, pad) => {
        const axial = (paint, y, z, diameter, span, x = 0) =>
          c(paint, x, y, z, diameter, span, diameter, 0, Math.PI / 2);
        const pin = (s, y, z, size = 0.012, paint = edge, x = 0.056) =>
          c(paint, x * s, y, z, size, 0.007, size, 0, 0, Math.PI / 2);
        // Forged body, split housing, inset panels and stepped rails.
        b(charcoal, 0, 0.014, 0.064, 0.098, 0.106, 0.365);
        metal(coat, 0, 0.042, 0.042, 0.102, 0.066, 0.369);
        b(polymer, 0, -0.04, 0.054, 0.087, 0.065, 0.306);
        b(anodized, 0, 0.068, 0.06, 0.082, 0.033, 0.34);
        b(black, 0, 0.086, 0.042, 0.072, 0.019, 0.35);
        b(charcoal, 0, 0.021, -nose * 0.53, 0.098, 0.108, nose * 0.94);
        metal(pump && v === 4 ? 0x875834 : coat, 0, 0.016, -nose * 0.58, 0.11, 0.106, nose * 0.82);
        b(polymer, 0, 0.072, -nose * 0.52, 0.071, 0.026, nose * 0.93);
        const ribs = FL.fast ? 12 : Math.round((nose + 0.17) * 43);
        for (let j = 0; j < ribs; j++)
          b(
            j % 4 === 0 ? anodized : charcoal,
            0,
            0.094,
            0.18 - (j * (nose + 0.14)) / ribs,
            0.079,
            0.012,
            0.012
          );
        for (const s of [-1, 1]) {
          b(polymer, s * 0.052, 0.036, 0.004, 0.008, 0.036, 0.149);
          b(anodized, s * 0.056, 0.04, 0.019, 0.007, 0.022, 0.091);
          b(edge, s * 0.058, 0.041, -0.028, 0.009, 0.021, 0.007);
          b(charcoal, s * 0.054, 0.03, 0.147, 0.013, 0.049, 0.11);
          for (let k = 0; k < 4; k++) pin(s, -0.014, 0.19 - 0.072 * k, 0.013, k === 1 ? brass : anodized);
          b(black, 0.049 * s, -0.023, 0.111, 0.024, 0.019, 0.061, 0, -0.37);
          b(coat, s * 0.055, -0.006, -nose * 0.55, 0.011, 0.025, nose * 0.82);
          const holes = Math.max(4, Math.floor(nose * 23));
          for (let k = 0; k < holes; k++) {
            const z = -0.085 - (k * (nose - 0.105)) / holes;
            b(black, 0.055 * s, 0.038, z, 0.008, 0.021, 0.024, 0, 0.16);
            b(charcoal, 0.061 * s, -0.005, z, 0.009, 0.012, 0.024);
            b(anodized, 0.053 * s, 0.064, z, 0.008, 0.005, 0.025);
          }
          if (!FL.fast) {
            for (let k = 0; k < 11; k++)
              b(
                k % 4 === 0 ? edge : anodized,
                s * 0.062,
                0.024,
                0.106 + k * 0.007,
                0.002,
                0.003 + (k % 3) * 0.003,
                0.003
              );
            for (let k = 0; k < 3; k++)
              b(k === 0 ? op.color : edge, 0.054 * s, 0.053, 0.182 + k * 0.012, 0.006, 0.009, 0.005);
          }
        }
        // Distinct fore-end, muzzle and magazine profiles for each family.
        axial(charcoal, 0.016, -(nose + muzzle) / 2, pump ? 0.053 : 0.037, muzzle - nose + 0.06);
        axial(anodized, 0.016, -nose + 0.019, 0.088, 0.036);
        axial(polymer, 0.016, -muzzle + 0.043, v === 2 ? 0.077 : 0.064, v === 2 ? 0.152 : 0.083);
        axial(edge, 0.016, -muzzle + 0.006, 0.064, 0.009);
        axial(black, 0.016, -muzzle, 0.042, 0.01);
        if (!FL.fast)
          for (let i = 0; i < 5; i++)
            axial(i === 0 ? edge : charcoal, 0.016, -muzzle + 0.019 + i * 0.009, 0.068, 0.004);
        if (pump) {
          axial(anodized, -0.041, -nose * 0.71, 0.05, nose * 0.78);
          for (let k = 0; k < 11; k++)
            b(
              k % 2 ? polymer : v === 4 ? 0x845637 : anodized,
              0,
              -0.045,
              -0.165 - 0.016 * k,
              0.118,
              0.08,
              0.013
            );
          for (let k = 0; k < 4; k++) {
            c(0x8a412c, -0.065, 0.004, 0.12 - k * 0.034, 0.03, 0.089, 0.03);
            c(brass, -0.065, 0.05, 0.12 - k * 0.034, 0.03, 0.012, 0.03);
          }
        } else if (belt) {
          b(0x444834, 0, -0.142, -0.036, 0.21, 0.19, 0.164);
          for (const y of [-0.22, -0.081]) b(polymer, 0, y, -0.036, 0.22, 0.017, 0.171);
          for (let k = 0; k < 6; k++)
            axial(brass, 0.009 - 0.006 * k * k, -0.024, 0.025, 0.11, -0.066 - k * 0.017);
          for (const s of [-1, 1])
            c(anodized, 0.05 * s, -0.067, -0.26, 0.019, 0.261, 0.019, 0, 1.38, 0.11 * s);
        } else {
          const az = small ? 0.02 : -0.038,
            depth = small ? 0.059 : long ? 0.108 : 0.091;
          const n = long ? 4 : 7;
          for (let k = 0; k < n; k++) {
            const z = az - (long ? 0 : k * k * 0.00113);
            b(
              k === n - 1 ? black : small ? anodized : polymer,
              0,
              -0.078 - k * 0.029,
              z,
              small ? 0.052 : 0.07,
              0.038,
              depth,
              0,
              long ? 0 : k * 0.062
            );
            if (!FL.fast)
              for (const s of [-1, 1])
                for (let i = -1; i <= 1; i++)
                  b(
                    charcoal,
                    s * (small ? 0.027 : 0.036),
                    -0.078 - k * 0.029,
                    z + i * depth * 0.248,
                    0.006,
                    0.031,
                    0.009,
                    0,
                    k * 0.062
                  );
          }
        }
        b(charcoal, 0, -0.103, 0.074, 0.042, 0.013, 0.082);
        b(polymer, 0, -0.075, 0.04, 0.046, 0.062, 0.017);
        b(black, 0, -0.082, 0.089, 0.013, 0.04, 0.013, 0, -0.32);
        b(polymer, 0, -0.133, 0.145, 0.071, 0.193, 0.093, 0, -0.26);
        for (let j = 0; j < 7; j++)
          b(charcoal, 0, -0.1 - j * 0.017, 0.138 + 0.004 * j, 0.075, 0.006, 0.091, 0, -0.26);
        b(black, 0, -0.226, 0.167, 0.084, 0.022, 0.105);
        if (!held) {
          axial(charcoal, 0.023, 0.325, 0.064, 0.215);
          b(coat, 0, 0.039, 0.37, 0.079, 0.062, short);
          b(black, 0, -0.012, 0.325 + short * 0.5, 0.084, 0.183, 0.034, 0, -0.1);
          if (!compactStock) b(charcoal, 0, -0.035, 0.36, 0.076, 0.06, 0.184, 0, 0.31);
          else b(anodized, 0, -0.044, 0.343, 0.035, 0.022, 0.158, 0, 0.36);
          for (let i = 0; i < 7; i++)
            b(ink, 0, 0.06 - i * 0.023, 0.339 + short * 0.5, 0.089, 0.012, 0.022, 0, -0.1);
        }
        metal(ink, 0, 0.108, 0.024, 0.117, 0.025, 0.151);
        // Raised sight hardware and machined side plates stay clear of the aiming axis.
        for (const s of [-1, 1]) {
          metal(0x54606a, s * 0.053, 0.017, 0.211, 0.017, 0.024, 0.069);
          pin(s, 0.021, 0.227, 0.014, black, 0.061);
          pin(s, 0.023, 0.161, 0.019, edge, 0.061);
          b(black, s * 0.058, 0.064, 0.17, 0.015, 0.014, 0.091);
          for (let i = 0; i < 5; i++)
            metal(anodized, s * 0.068, 0.064, 0.145 + 0.014 * i, 0.009, 0.015, 0.007, 0, -0.26);
        }
        if (!FL.fast) {
          const x = -0.079;
          axial(anodized, 0.011, -nose * 0.72, 0.043, 0.12, x);
          axial(polymer, 0.011, -nose * 0.72 - 0.044, 0.052, 0.054, x);
          axial(edge, 0.011, -nose * 0.72 + 0.06, 0.027, 0.01, x);
          for (let i = 0; i < 4; i++) axial(charcoal, 0.011, -nose * 0.72 + 0.04 - i * 0.01, 0.048, 0.004, x);
          b(polymer, -0.062, 0.022, -nose * 0.72, 0.04, 0.044, 0.043);
          for (let j = 0; j < 8; j++) metal(edge, -0.052, 0.052, 0.08 + 0.006 * j, 0.004, 0.004, 0.003);
        }
        if (!op.scope) {
          for (const s of [-1, 1]) {
            metal(charcoal, s * 0.052, 0.158, 0.048, 0.013, 0.106, 0.073);
            b(edge, s * 0.053, 0.171, 0.084, 0.008, 0.044, 0.007);
            b(anodized, s * 0.044, 0.204, 0.048, 0.018, 0.027, 0.078, 0, 0, s * 0.57);
            e(0x99f5d4, s * 0.042, 0.123, 0.087, 0.007, 0.006, 0.005);
          }
          metal(charcoal, 0, 0.214, 0.049, 0.081, 0.014, 0.071);
        } else {
          for (const z of [-0.067, 0.051]) b(charcoal, 0, 0.11, z, 0.115, 0.026, 0.034);
          c(anodized, 0, 0.231, 0, 0.047, 0.031, 0.047);
          for (const s of [-1, 1]) pin(s, 0.162, 0, 0.044, charcoal, 0.071);
        }
        if (held) {
          oval(ink, -0.118, -0.119, -0.113, 0.141, 0.128, 0.198, 0.32, 0.1);
          pad(grey, -0.131, -0.104, -0.126, 0.108, 0.049, 0.145, 0.33, 0.08, -0.18);
          for (let n = 0; n < 4; n++)
            oval(0x2d373f, -0.092, -0.027, -0.226 + n * 0.033, 0.073, 0.067, 0.039, 0, 0.1, -0.3);
          c(grey, -0.178, -0.184, 0.04, 0.116, 0.46, 0.109, -0.52, -1.04);
          b(polymer, -0.115, -0.1, -0.118, 0.13, 0.14, 0.2, -0.38, -0.49, 0.24);
          b(black, -0.069, -0.064, -0.189, 0.093, 0.097, 0.15, 0, -0.035, 0.09);
          for (let i = 0; i < 4; i++) {
            b(charcoal, -0.068, -0.012, -0.233 + i * 0.031, 0.051, 0.064, 0.028, 0, 0.08, -0.24);
            b(anodized, -0.079, 0.004, -0.231 + i * 0.031, 0.025, 0.037, 0.024, 0, 0.09, -0.24);
          }
          b(ink, 0.05, -0.139, 0.136, 0.11, 0.114, 0.151, 0, -0.16);
          c(charcoal, 0.117, -0.25, 0.24, 0.129, 0.344, 0.147, 0.47, 0.6);
          b(ink, 0.076, -0.19, 0.15, 0.149, 0.048, 0.158, 0, 0.28);
        }
      });
      if (op.scope) {
        const length = op.scope === 2 ? 0.224 : 0.142;
        const sleeve = new T.Mesh(
          new T.CylinderGeometry(0.057, 0.057, length, FL.fast ? 16 : 32, 1, true),
          rubber
        );
        sleeve.rotation.x = Math.PI / 2;
        sleeve.position.set(0, 0.161, 0);
        model.add(sleeve);
        for (const z of [-length / 2, 0, length / 2]) {
          const ring = new T.Mesh(
            new T.TorusGeometry(0.053, 0.008, 8, FL.fast ? 16 : 40),
            z === 0 ? burnish : rubber
          );
          ring.position.set(0, 0.161, z);
          model.add(ring);
        }
      }
      model.userData.muzzle = -muzzle;
      return model;
    }
    function unit(op) {
      const root = new T.Group(),
        torso = add(root, new T.Group(), 0, 0.88, 0),
        accent = op.color;
      const armor = [0x806846, 0x636e58, 0x675a52, 0x405661, 0x39496a, 0x566679][op.id % 6];
      add(
        torso,
        build((b, c, e, oval, lens, metal, pad) => {
          oval(armor, 0, 0.33, 0, 0.532, 0.555, 0.363);
          const fabric = [0x424e4d, 0x2c3b4c, 0x655641, 0x363944, 0x4c5159, 0x3b4b57, 0x503d37][
            Math.floor(op.id / 6) % 7
          ];
          oval(fabric, 0, 0.51, 0.001, 0.59, 0.24, 0.4);
          for (const s of [-1, 1]) {
            oval(fabric, s * 0.277, 0.462, 0.006, 0.212, 0.264, 0.265);
            oval(ink, s * 0.313, 0.263, -0.094, 0.185, 0.177, 0.191);
            pad(fabric, s * 0.27, 0.407, 0.004, 0.184, 0.306, 0.214, 0, 0.14, s * 0.17);
            for (let n = 0; n < 4; n++)
              b(grey, s * 0.217, 0.125 + 0.058 * n, -0.094, 0.037, 0.021, 0.087, 0, 0, -s * 0.24);
            for (const offset of [0, 0.028]) {
              metal(0x879094, s * 0.165, 0.532 + offset, -0.235, 0.056, 0.008, 0.011);
              b(rim, s * 0.169, 0.307 + offset, -0.206, 0.067, 0.009, 0.028);
            }
            b(black, s * 0.39, 0.484, 0, 0.012, 0.09, 0.105, 0, 0.05, s * 0.18);
            b(accent, s * 0.398, 0.489, 0.008, 0.008, 0.039, 0.057, 0, 0.14, s * 0.15);
          }
          for (let j = 0; j < 4; j++) {
            pad(grey, 0, 0.32 + j * 0.047, -0.228, 0.297, 0.029, 0.019);
            for (let k = -2; k <= 2; k++) b(black, 0.055 * k, 0.32 + j * 0.047, -0.241, 0.009, 0.033, 0.007);
          }
          c(ink, 0, 0.114, 0, 0.457, 0.29, 0.358);
          b(black, 0, 0.354, 0.001, 0.478, 0.416, 0.319);
          pad(armor, 0, 0.391, -0.069, 0.443, 0.344, 0.292);
          b(grey, 0, 0.414, -0.199, 0.347, 0.238, 0.054);
          b(ink, 0, 0.401, -0.23, 0.272, 0.172, 0.019);
          b(ink, 0, 0.41, 0.195, 0.356, 0.454, 0.177);
          b(armor, 0, 0.405, 0.266, 0.314, 0.338, 0.067);
          c(rim, 0, 0.562, 0, 0.396, 0.082, 0.382);
          c(black, 0, 0.649, 0, 0.228, 0.16, 0.216);
          for (const s of [-1, 1]) {
            b(ink, 0.166 * s, 0.525, -0.167, 0.087, 0.222, 0.119, 0, 0.16, s * 0.132);
            b(rim, 0.166 * s, 0.566, -0.198, 0.079, 0.04, 0.068, 0, 0.25);
            b(accent, 0.174 * s, 0.476, -0.226, 0.052, 0.028, 0.015);
            c(ink, s * 0.296, 0.376, 0, 0.17, 0.359, 0.188, 0, 0.14, s * 0.15);
            c(armor, s * 0.279, 0.511, 0, 0.219, 0.158, 0.272, 0, 0.2, s * 0.19);
            c(accent, s * 0.295, 0.464, -0.012, 0.221, 0.035, 0.272, 0, 0.2, s * 0.19);
            c(grey, s * 0.305, 0.261, -0.09, 0.191, 0.117, 0.186);
            b(ink, s * 0.241, 0.06, 0, 0.1, 0.16, 0.189);
            b(armor, s * 0.241, 0.112, 0, 0.119, 0.078, 0.21);
            b(ink, s * 0.254, 0.026, -0.095, 0.064, 0.061, 0.018);
          }
          for (let k = -1; k <= 1; k++) {
            pad(armor, k * 0.123, 0.213, -0.189, 0.112, 0.187, 0.117);
            b(grey, k * 0.123, 0.263, -0.193, 0.117, 0.066, 0.127);
            b(black, k * 0.123, 0.217, -0.253, 0.041, 0.077, 0.017);
          }
          b(black, 0, 0.047, -0.024, 0.465, 0.092, 0.334);
          b(op.id === 5 ? light : rim, 0, 0.047, -0.201, 0.109, 0.081, 0.032);
          for (let i = 0; i < 3; i++)
            e(accent, -0.056 + i * 0.052, 0.417, -0.242, 0.027, 0.08, 0.005, 0, 0, -0.35);
          for (const sign of [-1, 1]) {
            const from = new T.Vector3(0.305 * sign, 0.261, -0.09);
            const hand = sign < 0 ? new T.Vector3(-0.15, 0.395, -0.317) : new T.Vector3(0.083, 0.426, -0.532);
            const delta = hand.clone().sub(from),
              length = delta.length();
            const axis = delta.clone().normalize(),
              angle = Math.atan2(axis.x, axis.z),
              tilt = Math.acos(axis.y);
            for (const [k, l, diam, paint] of [
              [0.42, 0.79, 0.146, grey],
              [0.41, 0.47, 0.155, armor],
              [0.79, 0.13, 0.158, black],
              [0.82, 0.03, 0.161, rim],
            ]) {
              const center = from.clone().lerp(hand, k);
              c(paint, center.x, center.y, center.z, diam, length * l, diam, angle, tilt);
            }
            b(black, hand.x, hand.y, hand.z, 0.14, 0.117, 0.144, -0.79);
            for (let j = 0; j < 4; j++)
              b(
                grey,
                hand.x + 0.049 * Math.sign(sign),
                hand.y + 0.063,
                hand.z - 0.05 + j * 0.028,
                0.049,
                0.072,
                0.028,
                -0.78
              );
          }
          // Stitched load-bearing harness, belt fittings and individual equipment silhouettes.
          for (const s of [-1, 1]) {
            b(black, 0.138 * s, 0.385, 0.307, 0.033, 0.37, 0.019, 0, 0, s * 0.085);
            for (let j = 0; j < 5; j++) b(rim, 0.137 * s, 0.269 + j * 0.059, 0.322, 0.048, 0.009, 0.011);
            b(grey, 0.224 * s, 0.414, 0.132, 0.081, 0.276, 0.126, 0, -0.09);
            for (let j = 0; j < 3; j++) b(ink, 0.258 * s, 0.36 + j * 0.044, 0.135, 0.031, 0.021, 0.141);
            b(black, 0.326 * s, 0.54, 0.004, 0.139, 0.102, 0.195, 0, 0.08, s * 0.21);
            b(armor, 0.33 * s, 0.554, -0.005, 0.127, 0.098, 0.167, 0, 0.08, s * 0.21);
          }
          // A physical sidearm holster, webbing, and a team radio.
          b(black, 0.26, 0.018, 0.071, 0.096, 0.204, 0.135, 0, 0, 0.08);
          b(rim, 0.266, 0.147, 0.116, 0.066, 0.12, 0.071, 0, -0.29);
          b(ink, -0.163, 0.454, -0.202, 0.104, 0.161, 0.068);
          c(black, -0.18, 0.614, -0.196, 0.017, 0.178, 0.017);
          for (let i = 0; i < 4; i++) b(rim, -0.16, 0.465 - i * 0.017, -0.24, 0.081, 0.009, 0.009);
          e(accent, -0.168, 0.509, -0.237, 0.06, 0.021, 0.012);
          if (op.id % 4 === 1)
            for (const dir of [-1, 1])
              b(armor, dir * 0.321, 0.394, -0.067, 0.131, 0.278, 0.241, 0, 0.23, dir * 0.22);
          if (op.id % 4 === 2) c(grey, 0, 0.586, 0, 0.477, 0.134, 0.402);
          if (op.id === 0) {
            c(ink, -0.258, 0.36, 0.289, 0.046, 0.88, 0.046, 0, 0, -0.31);
            b(rim, -0.145, 0.754, 0.287, 0.313, 0.131, 0.119, 0, 0, -0.31);
            b(accent, -0.252, 0.792, 0.289, 0.029, 0.143, 0.13, 0, 0, -0.31);
          } else if (op.id % 6 === 2 || op.id % 6 === 5) {
            for (const s of [-1, 1]) {
              c(grey, s * 0.155, 0.394, 0.296, 0.115, 0.52, 0.115);
              c(accent, s * 0.155, 0.589, 0.296, 0.117, 0.026, 0.117);
              c(ink, s * 0.155, 0.678, 0.296, 0.079, 0.055, 0.079);
            }
          } else {
            b(ink, 0, 0.52, 0.306, 0.261, 0.212, 0.098);
            for (let j = 0; j < 4; j++)
              b(j === 1 ? accent : rim, 0, 0.464 + j * 0.036, 0.363, 0.19, 0.014, 0.016);
          }
          if (op.id === 3 || op.id === 1) {
            for (let s of [-1, 1]) {
              c(black, s * 0.192, 0.711, 0.21, 0.022, 0.568, 0.022);
              e(accent, s * 0.192, 1, 0.21, 0.025, 0.04, 0.025);
            }
          }
        })
      );

      const head = add(
        torso,
        build((b, c, e, oval, lens, metal, pad) => {
          oval(ink, 0, -0.021, 0.005, 0.326, 0.327, 0.335);
          oval(armor, 0, 0.081, 0.008, 0.384, 0.239, 0.395);
          oval(black, 0, -0.062, -0.087, 0.296, 0.225, 0.225);
          const glass = [0x1a6377, 0x8a5025, 0x346c68, 0x264b68, 0x394578, 0x6d4942][op.id % 6];
          if (op.id % 3 === 0) {
            oval(black, 0, 0.014, -0.17, 0.35, 0.147, 0.12);
            lens(glass, 0, 0.013, -0.191, 0.317, 0.109, 0.091);
          } else
            for (const s of [-1, 1]) {
              oval(black, 0.076 * s, 0.009, -0.19, 0.17, 0.118, 0.092, -s * 0.2);
              lens(glass, 0.075 * s, 0.01, -0.21, 0.156, 0.094, 0.07, -s * 0.2);
            }
          for (const s of [-1, 1]) {
            metal(ink, s * 0.145, 0.092, -0.019, 0.087, 0.069, 0.178, 0, 0.05, s * 0.15);
            oval(0x313a3d, s * 0.179, 0.008, 0.006, 0.113, 0.195, 0.194);
            b(grey, s * 0.151, 0.136, -0.01, 0.034, 0.012, 0.157, 0, 0.08, -s * 0.4);
            b(op.id % 3 === 1 ? accent : rim, s * 0.068, 0.11, -0.156, 0.024, 0.058, 0.063, 0, 0.28);
            for (let j = 0; j < 3; j++) metal(rim, s * 0.192, 0.089, -0.055 + 0.031 * j, 0.01, 0.02, 0.009);
          }
          c(ink, -0.154, -0.06, -0.146, 0.018, 0.215, 0.018, 0.52, 1.98);
          oval(black, -0.099, -0.094, -0.24, 0.076, 0.043, 0.042);
          if (op.id % 4 === 1) oval(0x2d3238, 0, -0.167, 0, 0.42, 0.14, 0.422, 0, 0.09);
          if (op.id % 4 === 3) oval(armor, 0, 0.123, 0.012, 0.406, 0.181, 0.422);

          c(armor, 0, 0.075, 0, 0.361, 0.157, 0.368);
          c(rim, 0, 0.15, 0, 0.313, 0.039, 0.319);
          c(ink, 0, 0.176, 0, 0.236, 0.025, 0.242);
          b(black, 0, 0.071, -0.164, 0.245, 0.104, 0.072);
          b(ink, 0, 0.095, -0.19, 0.145, 0.086, 0.038);
          b(black, 0, 0.006, -0.136, 0.319, 0.114, 0.13);
          b(0x193840, 0, 0.012, -0.193, 0.262, 0.076, 0.035);
          if (op.id % 3 === 0) e(accent, 0, 0.026, -0.236, 0.165, 0.007, 0.003);
          else for (const s of [-1, 1]) e(accent, 0.075 * s, 0.03, -0.244, 0.064, 0.006, 0.004, -0.18 * s);
          b(black, 0, -0.093, -0.157, 0.164, 0.116, 0.099, 0, -0.23);
          for (let i = 0; i < 4; i++) b(rim, 0, -0.073 - i * 0.023, -0.207 + i * 0.005, 0.097, 0.008, 0.016);
          for (const s of [-1, 1]) {
            c(ink, s * 0.174, 0.008, 0, 0.147, 0.072, 0.158, 0, 0, Math.PI / 2);
            c(armor, s * 0.214, 0.008, 0, 0.115, 0.02, 0.125, 0, 0, Math.PI / 2);
            c(accent, s * 0.227, 0.008, 0, 0.06, 0.013, 0.063, 0, 0, Math.PI / 2);
            b(grey, 0.115 * s, -0.096, -0.114, 0.063, 0.133, 0.12, s * 0.38, 0.2, -s * 0.28);
            b(op.id % 2 ? accent : rim, s * 0.085, 0.147, -0.099, 0.032, 0.041, 0.139, 0, 0.17);
            if (op.id === 5) b(armor, s * 0.19, 0.027, 0.061, 0.078, 0.19, 0.212);
          }
          if (op.id === 2 || op.id === 4)
            for (let k = -1; k <= 1; k++)
              c(k ? black : accent, k * 0.076, 0.124, -0.206, 0.058, 0.075, 0.058, 0, Math.PI / 2);
          for (const s of [-1, 1]) {
            c(black, s * 0.096, -0.105, -0.185, 0.068, 0.067, 0.068, 0, Math.PI / 2);
            c(rim, s * 0.096, -0.105, -0.221, 0.051, 0.011, 0.051, 0, Math.PI / 2);
            c(ink, s * 0.096, -0.105, -0.228, 0.037, 0.012, 0.037, 0, Math.PI / 2);
            b(ink, s * 0.166, 0.091, 0.013, 0.061, 0.045, 0.214);
            b(rim, s * 0.184, 0.101, -0.003, 0.017, 0.021, 0.146);
            for (let j = 0; j < 3; j++) b(black, s * (0.064 + j * 0.026), 0.155, 0.019, 0.01, 0.036, 0.131);
          }
          b(light, -0.081, 0.039, -0.218, 0.081, 0.007, 0.006, 0, 0, 0.08);
          if (op.id === 1 || op.id === 3) b(rim, 0, 0.12, -0.156, 0.33, 0.021, 0.118, 0.0, 0.13);
          if (op.id >= 6) {
            const style = op.id % 7;
            if (style < 3) b(armor, 0, 0.105, -0.18, 0.32, 0.025, 0.19);
            if (style === 1 || style === 4) c(ink, 0, 0.2, 0, 0.21, 0.071, 0.225);
            for (let k = 0; k < 1 + (op.id % 4); k++)
              b(accent, -0.079 + k * 0.045, 0.145, -0.123, 0.021, 0.06, 0.13);
            if (style > 3)
              for (const sign of [-1, 1])
                c(black, sign * 0.112, 0.011, -0.195, 0.09, 0.067, 0.09, 0, Math.PI / 2);
          }
          if (op.id % 5 === 1) {
            b(armor, 0, 0.063, -0.17, 0.36, 0.152, 0.072, 0, 0.08);
            b(black, 0, 0.045, -0.21, 0.326, 0.082, 0.053);
            e(accent, 0, 0.052, -0.239, 0.274, 0.03, 0.014);
          }
          if (op.id % 5 === 3)
            for (const s of [-1, 1]) {
              c(ink, s * 0.069, 0.097, -0.191, 0.114, 0.136, 0.114, 0, Math.PI / 2);
              c(rim, s * 0.069, 0.097, -0.26, 0.092, 0.022, 0.092, 0, Math.PI / 2);
              e(accent, s * 0.069, 0.097, -0.273, 0.068, 0.012, 0.068, 0, Math.PI / 2);
            }
          if (op.id % 5 === 4) c(armor, 0, 0.126, -0.084, 0.421, 0.051, 0.473, 0, 0.11);
          if (op.id === 0) b(accent, 0, 0.162, 0, 0.05, 0.066, 0.32);
        }),
        0,
        0.78,
        0
      );
      const held = add(torso, pulse(op, false), -0.072, 0.488, -0.393);
      held.rotation.set(-0.135, -0.79, 0.11, 'YXZ');
      const legs = [];
      for (let s of [-1, 1]) {
        const leg = add(
          root,
          build((b, c, e, oval, lens, metal, pad) => {
            oval(grey, 0, -0.204, 0, 0.234, 0.432, 0.272);
            oval(ink, 0, -0.597, 0.008, 0.193, 0.383, 0.192);
            oval(0x48525a, 0, -0.393, -0.108, 0.171, 0.183, 0.108);
            pad(black, 0, -0.805, -0.097, 0.196, 0.156, 0.226);
            for (let j = 0; j < 3; j++) {
              b(black, 0, -0.416 + 0.029 * j, -0.158, 0.077, 0.011, 0.009, 0, 0.04);
              b(rim, s * 0.136, -0.134 - 0.028 * j, 0.013, 0.02, 0.007, 0.102);
            }
            for (const off of [-0.48, -0.515]) b(grey, 0, off, 0, 0.193, 0.022, 0.189);
            c(grey, 0, -0.21, 0, 0.202, 0.398, 0.236);
            pad(armor, s * 0.037, -0.21, 0, 0.19, 0.17, 0.23);
            b(ink, 0, -0.386, 0, 0.194, 0.16, 0.217);
            b(rim, 0, -0.387, -0.106, 0.158, 0.146, 0.08);
            c(ink, 0, -0.604, 0, 0.164, 0.358, 0.178);
            b(armor, s * 0.096, -0.183, 0.02, 0.086, 0.142, 0.164);
            for (let i = 0; i < 3; i++)
              b(black, 0, -0.696 - i * 0.039, -0.11, 0.124, 0.015, 0.071, 0, 0.22, s * 0.08);
            b(black, 0, -0.859, -0.044, 0.194, 0.048, 0.31);
            pad(black, 0, -0.791, -0.039, 0.184, 0.186, 0.296);
            b(grey, 0, -0.71, -0.028, 0.189, 0.046, 0.23);
          }),
          s * 0.132,
          0.895,
          0
        );
        legs.push(leg);
      }
      root.userData = { legs, head, torso, held };
      return root;
    }
    function device(item) {
      return build((b, c, e, oval, lens, metal) => {
        if (item.kind === 'flashbang' || item.kind === 'probe') {
          c(ink, 0, 0, 0, 0.131, 0.221, 0.131);
          for (const s of [-1, 1]) {
            c(rim, 0, 0.1 * s, 0, 0.139, 0.029, 0.139);
            e(item.kind === 'probe' ? 0x54edff : 0xfade79, 0, 0.063 * s, 0, 0.137, 0.012, 0.137);
          }
          b(grey, 0.044, 0.087, 0, 0.063, 0.134, 0.068);
        } else if (item.block) {
          const w = item.door.width,
            h = item.block.h;
          for (const s of [-1, 1]) {
            b(ink, s * (w / 2 - 0.052), 0, 0, 0.104, h, 0.14);
            b(rim, 0, s * (h / 2 - 0.06), 0, w, 0.12, 0.14);
          }
          if (item.kind !== 'panel') b(grey, 0, 0, 0, w - 0.08, h - 0.14, 0.088);
          for (const s of [-1, 1]) e(item.owner.op.color, 0, 0.31 * h * s, 0, w, 0.033, 0.144);
        } else if (item.kind === 'camera') {
          c(black, 0, 0, 0, 0.23, 0.15, 0.23);
          c(rim, 0, 0.063, 0, 0.254, 0.04, 0.254);
          c(grey, 0, 0, -0.103, 0.155, 0.126, 0.155, 0, Math.PI / 2);
          c(ink, 0, 0, -0.165, 0.121, 0.018, 0.121, 0, Math.PI / 2);
          lens(0x1d92ae, 0, 0, -0.178, 0.094, 0.094, 0.041);
          e(0xa0fffa, 0.013, 0.015, -0.197, 0.014, 0.008, 0.006);
          for (const s of [-1, 1]) metal(rim, s * 0.096, -0.01, -0.047, 0.029, 0.072, 0.102);
          e(0xff6050, 0, 0.046, 0.113, 0.047, 0.037, 0.035);
        } else if (item.kind === 'sensor') {
          c(ink, 0, 0, 0, 0.32, 0.14, 0.32);
          c(rim, 0, 0.067, 0, 0.27, 0.034, 0.27);
          e(item.owner.side ? 0x68caff : 0xff8351, 0, 0.088, 0, 0.16, 0.02, 0.05);
        } else if (item.kind === 'laser') {
          const w = item.door.width - 0.17;
          b(black, 0, 0, 0, 0.135, 0.191, 0.153);
          e(0xff4237, w / 2, 0, 0, w, 0.014, 0.013);
          e(0xff251e, 0, 0, 0, 0.142, 0.049, 0.158);
        } else if (item.kind === 'jammer') {
          b(ink, 0, -0.079, 0, 0.421, 0.247, 0.366);
          b(grey, 0, 0.039, 0, 0.332, 0.078, 0.33);
          for (let x of [-0.117, 0, 0.117]) {
            c(black, x, 0.192, 0, 0.027, 0.33, 0.027);
            e(0x64d8ff, x, 0.348, 0, 0.033, 0.025, 0.034);
          }
          for (let i = 0; i < 3; i++) e(0x65dbff, 0, -0.077 + i * 0.035, 0, 0.435, 0.013, 0.383);
        } else if (item.kind === 'armor') {
          b(ink, 0, 0, 0, 0.61, 0.4, 0.41);
          b(rim, 0, 0.104, 0, 0.628, 0.135, 0.422);
          for (const s of [-1, 1]) b(black, s * 0.218, 0, 0, 0.057, 0.421, 0.437);
          e(0x68edc4, 0, 0.207, 0, 0.2, 0.013, 0.061);
          e(0x68edc4, 0, 0.207, 0, 0.06, 0.013, 0.214);
        } else {
          b(black, 0, 0, 0, 0.435, 0.376, 0.141);
          b(grey, 0, 0, 0, 0.31, 0.382, 0.159);
          e(0xff823c, 0, 0, 0, 0.179, 0.057, 0.162);
        }
      });
    }
    function objective() {
      return build((b, c, e, oval, lens, metal) => {
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) {
            metal(ink, s * 0.302, 0.329, t * 0.275, 0.058, 0.376, 0.069);
            metal(light, s * 0.342, 0.088, t * 0.26, 0.089, 0.125, 0.109);
          }
          metal(rim, s * 0.238, 0.801, 0.192, 0.048, 0.377, 0.057);
          metal(black, s * 0.139, 1.021, 0.04, 0.071, 0.088, 0.071);
          metal(0xeb9248, s * 0.139, 1.066, 0.04, 0.118, 0.028, 0.048);
          for (let n = 0; n < 5; n++) metal(rim, s * 0.311, 0.401, n * 0.063 - 0.126, 0.022, 0.045, 0.036);
          for (const y of [0.506, 0.854]) c(rim, 0.139 * s, y, 0.04, 0.228, 0.043, 0.228);
          for (let n = 0; n < 4; n++)
            e(n === 3 ? 0xffbf43 : 0x60ffec, s * 0.061, 0.374 + n * 0.038, 0.29, 0.095, 0.017, 0.021);
        }
        b(ink, 0, 0.095, 0, 0.76, 0.177, 0.635);
        b(grey, 0, 0.314, 0, 0.62, 0.349, 0.57);
        for (let s of [-1, 1]) {
          c(0xf1ac46, 0.139 * s, 0.636, 0.04, 0.218, 0.634, 0.218);
          c(black, 0.139 * s, 0.956, 0.04, 0.203, 0.077, 0.209);
          b(black, 0, 0.691, s * 0.201, 0.57, 0.076, 0.04);
        }
        b(black, 0, 0.524, -0.232, 0.434, 0.286, 0.138);
        e(0x83ffdd, 0, 0.53, -0.308, 0.316, 0.125, 0.014);
        for (let i = 0; i < 3; i++) e(0xffcd63, 0, 0.192 + 0.077 * i, 0, 0.637, 0.027, 0.59);
      });
    }
    function drone() {
      return build((b, c, e) => {
        b(ink, 0, -0.15, -0.22, 0.38, 0.103, 0.13);
        for (const s of [-1, 1]) {
          c(grey, s * 0.179, -0.135, -0.265, 0.147, 0.075, 0.147, 0, 0, Math.PI / 2);
          for (let i = 0; i < 14; i++)
            b(
              black,
              s * 0.179,
              -0.135 + 0.073 * Math.cos(i * 0.449),
              -0.265 + 0.073 * Math.sin(i * 0.449),
              0.08,
              0.012,
              0.021,
              0,
              i * 0.449
            );
          e(0x52eada, s * 0.128, -0.094, -0.22, 0.048, 0.009, 0.034);
        }
      });
    }
    function roller() {
      const g = new T.Group();
      g.scale.setScalar(FL.scoutSize.scale);
      g.add(
        build((b, c, e, oval, lens, metal) => {
          metal(0x526577, 0, 0.067, 0, 0.229, 0.031, 0.03);
          for (const s of [-1, 1]) {
            metal(rim, 0.071 * s, 0.096, 0, 0.028, 0.048, 0.135);
            for (let k = 0; k < 4; k++)
              metal(black, 0.069 * s, 0.122, -0.041 + 0.028 * k, 0.02, 0.006, 0.012);
          }
          b(ink, 0, 0.075, 0, 0.192, 0.067, 0.144);
          b(grey, 0, 0.105, -0.022, 0.116, 0.044, 0.127);
          c(black, 0, 0.109, -0.081, 0.065, 0.04, 0.065, 0, Math.PI / 2);
          lens(0x1792bf, 0, 0.109, -0.102, 0.054, 0.054, 0.023);
          e(0xc7ffff, 0.007, 0.115, -0.113, 0.011, 0.008, 0.003);
          e(0xff7337, 0, 0.087, 0.077, 0.069, 0.013, 0.009);
        })
      );
      for (const s of [-1, 1]) {
        const rim = build((b, c, e, oval, lens, metal) => {
          for (let j = 0; j < 6; j++) {
            const t = (j * Math.PI) / 3;
            metal(0x788c98, s * 0.04, 0.033 * Math.cos(t), 0.033 * Math.sin(t), 0.011, 0.024, 0.009, 0, t);
          }
          c(black, 0, 0, 0, 0.139, 0.06, 0.139, 0, 0, Math.PI / 2);
          c(grey, s * 0.031, 0, 0, 0.097, 0.015, 0.097, 0, 0, Math.PI / 2);
          c(light, s * 0.042, 0, 0, 0.035, 0.018, 0.035, 0, 0, Math.PI / 2);
          for (let i = 0; i < 12; i++) {
            const angle = (i * Math.PI) / 6;
            b(ink, 0, 0.068 * Math.cos(angle), 0.068 * Math.sin(angle), 0.065, 0.014, 0.017, 0, angle);
          }
        });
        rim.position.set(0.104 * s, 0.073, 0);
        g.add(rim);
      }
      return g;
    }
    return { build, unit, pulse, device, objective, drone, roller };
  }
  FL.kit = kit;
})();
