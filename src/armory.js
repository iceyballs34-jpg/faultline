'use strict';
(() => {
  // The compact kit tray reuses the play models, including fitted sights and the selected sidearm.
  function signature(kit, op) {
    const { id, skill, color } = op;
    const dark = 0x1a242e,
      frame = 0x566575,
      edge = 0x9eacb1;
    const base = { owner: { side: op.side, op } };
    if (id === 3 || id === 5) return kit.device({ ...base, kind: id === 3 ? 'jammer' : 'armor' });
    if (['hack', 'shock', 'blast', 'plow', 'holo'].includes(skill)) return kit.roller();
    if (['mirror', 'cam', 'turret', 'needle'].includes(skill)) return kit.device({ ...base, kind: 'camera' });
    const includes = (group) => group.split(' ').includes(skill);
    return kit.build((b, c, e, oval, lens, metal, pad) => {
      if (id === 0) {
        c(frame, 0, 0, 0, 0.052, 0.67, 0.052);
        c(dark, 0, -0.17, 0, 0.065, 0.32, 0.065);
        for (let j = 0; j < 9; j++) c(0x353f43, 0, -0.304 + j * 0.033, 0, 0.067, 0.012, 0.067);
        c(color, 0, -0.324, 0, 0.068, 0.018, 0.068);
        metal(0x384754, 0, 0.29, 0, 0.29, 0.148, 0.146);
        for (const s of [-1, 1]) {
          metal(0x768391, 0.14 * s, 0.29, 0, 0.065, 0.18, 0.16);
          e(color, 0.089 * s, 0.29, 0, 0.024, 0.155, 0.152);
          c(dark, 0, 0.29, 0.077 * s, 0.054, 0.01, 0.054, 0, Math.PI / 2);
        }
        return;
      }
      if (id === 4 || includes('beam trip mat alarm push spikes intercept catch coil nest')) {
        for (const s of [-1, 1]) {
          b(dark, 0.153 * s, 0, 0, 0.119, 0.179, 0.115);
          for (const dir of [-1, 1]) metal(frame, 0.153 * s, 0.077 * dir, 0, 0.135, 0.025, 0.125);
          c(frame, 0.096 * s, 0, 0, 0.083, 0.048, 0.083, 0, 0, Math.PI / 2);
          c(color, 0.068 * s, 0, 0, 0.044, 0.01, 0.044, 0, 0, Math.PI / 2);
          e(color, 0.153 * s, 0.024, 0.06, 0.07, 0.012, 0.01);
        }
        e(0xff4237, 0, 0, 0, 0.14, 0.007, 0.007);
        return;
      }
      if (id === 2 || includes('short winch cut sonic impact pellet bolt lance spike')) {
        c(frame, 0, 0.049, 0, 0.119, 0.53, 0.119, 0, Math.PI / 2);
        for (const z of [-0.25, -0.183, -0.147, 0.075, 0.238])
          c(dark, 0, 0.049, z, 0.136, 0.032, 0.136, 0, Math.PI / 2);
        metal(dark, 0, -0.021, 0.132, 0.074, 0.071, 0.232);
        pad(dark, 0, -0.079, 0.189, 0.064, 0.156, 0.083, 0, -0.3);
        b(frame, 0, 0.126, 0.079, 0.039, 0.076, 0.082);
        c(color, 0, 0.049, -0.21, 0.124, 0.037, 0.124, 0, Math.PI / 2);
        e(color, -0.061, 0.056, 0.158, 0.01, 0.036, 0.1);
        return;
      }
      if (includes('guard shockshield flashguard ram panel shutter cover gate fort patch')) {
        for (let j = -1; j <= 1; j++) {
          const z = -Math.abs(j) * 0.077;
          metal(frame, j * 0.225, 0, z, 0.243, 0.73, 0.081, -j * 0.42);
          b(dark, j * 0.225, -0.079, z + 0.025, 0.226, 0.497, 0.058, -j * 0.42);
          b(0x31546b, j * 0.225, 0.214, z + 0.026, 0.218, 0.13, 0.064, -j * 0.42);
          e(color, j * 0.225, 0.083, z + 0.055, 0.197, 0.024, 0.012, -j * 0.42);
        }
        return;
      }
      if (includes('gas fire strobe daze freeze can smoke poison delay swarm blind fog')) {
        c(frame, 0, 0, 0, 0.19, 0.34, 0.19);
        for (let k = -1; k <= 1; k++) c(k ? dark : color, 0, k * 0.146, 0, 0.209, 0.045, 0.209);
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI) / 6;
          b(dark, 0.093 * Math.sin(a), 0, 0.093 * Math.cos(a), 0.014, 0.25, 0.01, a);
        }
        c(dark, 0, 0.2, 0, 0.097, 0.06, 0.097);
        metal(edge, 0.046, 0.229, 0, 0.153, 0.026, 0.042);
        metal(edge, 0.111, 0.159, 0, 0.023, 0.162, 0.041, 0, 0, 0.13);
        return;
      }
      if (includes('aid heal surge ammo flex reserve station speed swap')) {
        pad(0x40596a, 0, 0, 0, 0.44, 0.25, 0.17);
        for (const s of [-1, 1]) b(dark, s * 0.14, 0, 0, 0.039, 0.265, 0.178);
        b(dark, 0, 0.127, 0, 0.236, 0.056, 0.071);
        e(color, 0, 0, 0.089, 0.134, 0.027, 0.01);
        e(color, 0, 0, 0.089, 0.027, 0.134, 0.011);
        return;
      }
      if (includes('clear heat detect hidden cloak sneak tech')) {
        for (const s of [-1, 1]) {
          oval(dark, s * 0.123, 0, 0, 0.289, 0.216, 0.148);
          lens(0x2586a6, s * 0.12, 0, 0.034, 0.223, 0.163, 0.137);
          e(color, s * 0.111, 0.017, 0.102, 0.098, 0.009, 0.008);
          b(frame, s * 0.242, 0.002, -0.089, 0.024, 0.063, 0.204);
        }
        b(dark, 0, 0, 0, 0.411, 0.073, 0.064);
        return;
      }
      const pack = id === 1 || includes('fold cluster wire');
      b(dark, 0, 0, 0, 0.367, 0.26, 0.099);
      metal(frame, 0, 0.02, 0.035, 0.345, 0.184, 0.072);
      b(0x132b38, 0, 0.026, 0.079, 0.218, 0.126, 0.028);
      for (let i = 0; i < 9; i++) {
        const h = pack ? 0.052 : 0.011 + 0.058 * (0.5 + 0.5 * Math.sin(id + i * 1.7));
        e(color, -0.078 + i * 0.02, h * 0.5 - 0.014, 0.095, 0.012, h, 0.006);
      }
      for (const s of [-1, 1]) {
        if (pack) {
          c(0x79624a, s * 0.174, 0, 0, 0.075, 0.294, 0.075);
          for (const t of [-1, 1]) c(dark, s * 0.174, t * 0.104, 0, 0.086, 0.039, 0.086);
        } else c(dark, 0.148 * s, 0.13, 0, 0.014, s === 1 ? 0.153 : 0.225, 0.014);
        e(color, s * 0.135, -0.071, 0.072, 0.041, 0.012, 0.016);
      }
    });
  }

  function tray(T, renderer, kit) {
    let last = '',
      target;
    const w = 288,
      h = 112;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
    const bg = new T.Color(0x1b3040);
    scene.background = bg;
    scene.add(new T.HemisphereLight(0xf6fdff, 0x829ab4, 2.1));
    for (const [x, y, z, col, power] of [
      [-1, 3, 3, 0xffe5c7, 3.25],
      [1, 2, -1, 0x8ccdf8, 5],
      [2, 0.3, 3, 0xe7f8ff, 1.8],
    ]) {
      const light = new T.DirectionalLight(col, power);
      light.position.set(x, y, z);
      scene.add(light);
    }
    const buffer = new Uint8Array(w * h * 4),
      visible = new Uint8ClampedArray(buffer.length);
    function draw(id, mesh, turn, roll) {
      const canvas = document.getElementById(id);
      mesh.rotation.set(0.21, turn, roll, 'ZXY');
      const box = new T.Box3().setFromObject(mesh, true);
      const center = box.getCenter(new T.Vector3()),
        size = box.getSize(new T.Vector3());
      const half = Math.max((size.x * h) / w, size.y) * 0.58;
      camera.left = -(camera.right = (half * w) / h);
      camera.bottom = -(camera.top = half);
      camera.position.copy(center);
      camera.position.z += 3;
      camera.updateProjectionMatrix();
      scene.add(mesh);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, buffer);
      for (let row = 0; row < h; row++)
        visible.set(buffer.subarray(row * w * 4, (row + 1) * w * 4), (h - row - 1) * w * 4);
      canvas.getContext('2d').putImageData(new ImageData(visible, w, h), 0, 0);
      scene.remove(mesh);
      mesh.traverse((n) => n.geometry?.dispose());
    }
    return (op, secondary) => {
      const key = [op.id, op.gun, op.scope, secondary.gun].join('/');
      if (key === last) return;
      if (!target) {
        target = new T.WebGLRenderTarget(w, h);
        target.texture.colorSpace = T.SRGBColorSpace;
      }
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      try {
        draw('thumbGun', kit.pulse(op, false), 1.28, -0.045);
        draw('thumbSide', kit.pulse({ ...op, ...secondary }, false), 1.29, -0.04);
        const turn =
          op.id === 2 || 'short winch cut sonic impact pellet bolt lance spike'.split(' ').includes(op.skill);
        draw(
          'thumbTool',
          signature(kit, op),
          turn ? 1.22 : op.id === 0 ? 0.23 : op.id === 3 ? 2.67 : 0.47,
          op.id === 0 ? 1.08 : 0.08
        );
        last = key;
      } finally {
        renderer.setRenderTarget(previous);
      }
    };
  }
  Object.assign(FL, { signature, tray });
})();
