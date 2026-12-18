'use strict';
(() => {
  function randomSequence(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function sheet(w, h, paint) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    const ctx = el.getContext('2d');
    paint(ctx, w, h);
    return el;
  }
  function wear(seed = 145) {
    const rand = randomSequence(seed);
    const image = sheet(512, 256, (ctx, w, h) => {
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 4800; i++) {
        const a = rand() ** 7;
        ctx.globalAlpha = 0.24 + rand() * 0.65;
        ctx.fillRect(rand() * w, rand() * h, 0.25 + a * 1.6, 0.25 + rand() * 1.2);
      }
      for (let i = 0; i < 100; i++) {
        ctx.globalAlpha = rand() * 0.42;
        ctx.fillRect(rand() * w, rand() * h, rand() * 12, 0.65);
      }
    });
    document.documentElement.style.setProperty('--wear', 'url(' + image.toDataURL() + ')');
  }
  function createMaterials(T, renderer) {
    const rand = randomSequence(12345);
    const texture = (el, tile = false) => {
      const t = new T.CanvasTexture(el);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = FL.fast ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
      if (tile) t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    };
    // Tileable multiscale noise for aggregate, pitting and brushed surfaces.
    function noisy(kind) {
      const wood = kind === 'wood',
        metal = kind === 'steel';
      return sheet(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#ddd';
        ctx.fillRect(0, 0, w, h);
        for (let n = 4; n <= 512; n *= 2) {
          const layer = sheet(n, n, (l) => {
            const pixels = l.createImageData(n, n);
            for (let i = 0; i < pixels.data.length; i += 4) {
              const v = 85 + rand() * 170;
              pixels.data.set([v, v, v, 255], i);
            }
            l.putImageData(pixels, 0, 0);
          });
          ctx.globalAlpha = (n < 8 ? 0.24 : n < 256 ? 0.116 : 0.265) * (metal ? 0.59 : 1);
          ctx.drawImage(layer, 0, 0, w, h);
        }
        const number = wood ? 4800 : 2100;
        for (let i = 0; i < number; i++) {
          ctx.fillStyle = rand() < 0.63 ? '#100b08' : 'white';
          ctx.globalAlpha = rand() * (wood ? 0.22 : 0.27);
          const x = rand() * w,
            y = rand() * h;
          ctx.fillRect(x, y, wood ? rand() * 140 : rand() ** 6 * 5 + 1, 0.3 + rand() * 1.7);
        }
        if (!wood) {
          for (let j = 0; j < 115; j++) {
            ctx.globalAlpha = rand() * 0.14;
            ctx.strokeStyle = rand() < 0.6 ? '#110e0e' : '#fff';
            const x = rand() * w,
              y = rand() * h;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + rand() * 75 - 37, y + rand() * 66 - 33);
            ctx.stroke();
          }
        }
      });
    }
    const mats = {};
    for (const k of ['slab', 'wood', 'steel']) {
      const map = texture(noisy(k), true);
      mats[k] = FL.fast
        ? new T.MeshBasicMaterial({ vertexColors: true, map })
        : new T.MeshStandardMaterial({
            vertexColors: true,
            map,
            roughness: k === 'steel' ? 0.68 : 0.91,
            metalness: k === 'steel' ? 0.25 : 0.02,
            bumpMap: map,
            bumpScale: k === 'slab' ? 0.017 : 0.006,
          });
    }
    mats.light = new T.MeshBasicMaterial({ vertexColors: true });
    mats.flat = FL.fast ? mats.light : new T.MeshLambertMaterial({ vertexColors: true });
    mats.upholstery = FL.fast
      ? mats.light
      : new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.95,
          metalness: 0,
          bumpMap: mats.slab.map,
          bumpScale: 0.0015,
        });
    function art(name, w, h, paint, blend = 'cut', unlit = false) {
      const map = texture(sheet(w, h, paint));
      const soft = blend === 'blend';
      const properties = {
        map,
        vertexColors: true,
        transparent: soft,
        alphaTest: soft ? 0 : 0.36,
        depthWrite: !soft,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      };
      mats[name] =
        unlit || FL.fast ? new T.MeshBasicMaterial(properties) : new T.MeshLambertMaterial(properties);
      return mats[name];
    }
    function abrade(ctx, w, h, count = 6000) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < count; i++) {
        ctx.globalAlpha = rand() * 0.96;
        ctx.fillRect(rand() * w, rand() * h, rand() ** 4 * 8 + 0.5, rand() * 2.6 + 0.3);
      }
      ctx.restore();
    }
    const label = (str, fontSize = 350) => {
      const key = 'label:' + str;
      if (!mats[key])
        art(key, 512, 512, (ctx, w, h) => {
          ctx.font = fontSize + 'px Anton, sans-serif';
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(str, 256, 280, 496);
          abrade(ctx, w, h, 12500);
        });
      return key;
    };
    const plate = (str) => {
      const key = 'plate:' + str;
      if (!mats[key])
        art(key, 512, 108, (ctx, w, h) => {
          ctx.font = '700 83px Barlow,sans-serif';
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(str, 256, 55, 492);
          abrade(ctx, w, h, 960);
        });
      return key;
    };
    art('strip', 512, 64, (ctx, w, h) => {
      ctx.fillStyle = '#ffc34b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1c1d1a';
      for (let x = -64; x < 544; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 32, 0);
        ctx.lineTo(x, 64);
        ctx.lineTo(x - 32, 64);
        ctx.fill();
      }
      abrade(ctx, w, h, 900);
    });
    art('arrow', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = 'white';
      ctx.fill(new Path2D('M92 251 V117 H25 L128 5 L231 117 H164 V251Z'));
      abrade(ctx, w, h, 4700);
    });
    art('caseID', 512, 192, (ctx, w, h) => {
      ctx.fillStyle = '#eee9d7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#252520';
      ctx.font = '700 60px Barlow';
      ctx.fillText('FL / 4308   •   TRANSIT', 15, 65);
      for (let i = 15; i < 493; i += rand() * 11 + 2) ctx.fillRect(i, 82, rand() * 5 + 1, 86);
    });
    art('grid', 512, 512, (ctx, w, h) => {
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2.8;
      for (let i = -512; i <= 512; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 512, 512);
        ctx.moveTo(i, 512);
        ctx.lineTo(i + 512, 0);
        ctx.stroke();
      }
    });
    art(
      'ao',
      256,
      256,
      (ctx, w, h) => {
        const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 125);
        grad.addColorStop(0, 'rgba(5,8,10,.86)');
        grad.addColorStop(0.48, 'rgba(7,11,13,.58)');
        grad.addColorStop(1, 'rgba(8,11,14,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      },
      'blend',
      true
    );
    art(
      'base',
      256,
      128,
      (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 128);
        grad.addColorStop(0, '#080b0c00');
        grad.addColorStop(0.78, '#080b0c44');
        grad.addColorStop(1, '#080b0ca6');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      },
      'blend',
      true
    );
    art(
      'grime',
      512,
      256,
      (ctx, w, h) => {
        for (let i = 0; i < 2600; i++) {
          const x = rand() * w,
            dy = rand() ** 3 * h;
          ctx.fillStyle = rand() < 0.75 ? '#1b1713' : '#ddcab1';
          ctx.globalAlpha = 0.02 + rand() * 0.13;
          ctx.fillRect(x, 0, 0.25 + rand() * 6, dy * rand());
        }
        for (let i = 0; i < 1200; i++) {
          ctx.globalAlpha = 0.04 + rand() * 0.5;
          ctx.fillStyle = '#2d2824';
          ctx.fillRect(rand() * w, rand() * h, rand() * 4, 0.25 + rand() * 2);
        }
      },
      'blend',
      true
    );
    art(
      'glow',
      128,
      128,
      (ctx, w, h) => {
        const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, '#fffde0be');
        g.addColorStop(0.2, '#ffefc645');
        g.addColorStop(1, '#ffdc9800');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      },
      'blend',
      true
    ).blending = T.AdditiveBlending;
    // One dry-brushed X per face, clipped at the gaps between planks.
    const X = sheet(512, 768, (ctx, w, h) => {
      ctx.strokeStyle = '#fff4d7';
      for (let side of [-1, 1]) {
        for (let i = 0; i < 290; i++) {
          const delta = rand() * 92 - 46;
          const a = 0.08 + rand() * 0.1,
            b = 0.83 + rand() * 0.11;
          ctx.lineWidth = 0.5 + rand() * 4;
          ctx.globalAlpha = 0.3 + rand() * 0.7;
          ctx.beginPath();
          ctx.moveTo(256 + (a - 0.5) * side * 438 + delta, a * h);
          ctx.lineTo(256 + (b - 0.5) * side * 438 + delta, b * h);
          ctx.stroke();
        }
      }
      abrade(ctx, w, h, 21500);
    });
    for (const gap of [4, 6])
      art('cross' + gap, 512, 768, (ctx) => {
        ctx.drawImage(X, 0, 0);
        for (let i = 0; i <= 9; i++) ctx.clearRect(0, (i * 768) / 9 - gap / 2, 512, gap);
      });
    return { mats, art, plate, label, texture };
  }
  // Accumulate indexed geometry once per material instead of drawing each bolt separately.
  function geometryBatch(T, materials) {
    const buckets = new Map(),
      cube = new T.BoxGeometry(),
      quad = new T.PlaneGeometry(),
      tube = new T.CylinderGeometry(0.5, 0.5, 1, FL.fast ? 12 : 24);
    let orb, coneGeo;
    let rounded;
    // Duplicate face vertices meet at the same rounded edge with matching normals.
    function bevel() {
      if (rounded) return rounded;
      const segments = FL.fast ? 3 : 5;
      rounded = new T.BoxGeometry(1, 1, 1, segments, segments, segments);
      const { position: p, normal: n } = rounded.attributes;
      for (let i = 0; i < p.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(p, i);
        const out = v.clone();
        for (const a of ['x', 'y', 'z']) {
          const t = Math.abs(v[a]);
          out[a] = Math.sign(v[a]) * (t > 0.45 ? 1 : t > 0.26 ? Math.SQRT2 - 1 : 0);
        }
        out.normalize();
        n.setXYZ(i, out.x, out.y, out.z);
        p.setXYZ(i, Math.sign(v.x), Math.sign(v.y), Math.sign(v.z));
      }
      return rounded;
    }
    const rot = new T.Euler(),
      mat = new T.Matrix4(),
      q = new T.Quaternion();
    const pos = new T.Vector3(),
      scale = new T.Vector3(),
      v = new T.Vector3(),
      tint = new T.Color();
    function append(source, name, color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
      if (FL.fast && source !== quad) {
        if (name === 'steel' && Math.max(w, h, d) < 0.36) return;
        if (name === 'shell' && Math.max(w, h, d) < 0.026) return;
      }
      if (!buckets.has(name)) buckets.set(name, { p: [], n: [], u: [], c: [], i: [] });
      const data = buckets.get(name),
        offset = data.p.length / 3;
      const radius =
        source === cube &&
        (['shell', 'alloy', 'fabric', 'upholstery'].includes(name) ||
          (name === 'steel' && Math.max(w, h, d) < 3 && Math.min(w, h, d) > 0.115)) &&
        Math.min(w, h, d) > (FL.fast ? 0.061 : 0.021)
          ? Math.min(0.13, Math.min(w, h, d) * (['fabric', 'upholstery'].includes(name) ? 0.43 : 0.26))
          : 0;
      if (radius) source = bevel();
      const A = source.attributes;
      q.setFromEuler(rot.set(rx, ry, rz, 'YXZ'));
      mat.compose(pos.set(x, y, z), q, scale.set(w, h, d));
      tint.set(color);
      for (let i = 0; i < A.position.count; i++) {
        v.fromBufferAttribute(A.position, i);
        if (radius) {
          v.set(
            v.x * (w / 2 - radius) + radius * A.normal.getX(i),
            v.y * (h / 2 - radius) + radius * A.normal.getY(i),
            v.z * (d / 2 - radius) + radius * A.normal.getZ(i)
          )
            .applyQuaternion(q)
            .add(pos);
        } else v.applyMatrix4(mat);
        data.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(A.normal, i);
        // Elliptical sections need the inverse transpose to keep the highlights continuous.
        if (source === orb || source === tube || source === coneGeo)
          v.set(v.x / w, v.y / h, v.z / d).normalize();
        const edgeX = Math.abs(v.x) > 0.5,
          edgeY = Math.abs(v.y) > 0.5;
        v.applyQuaternion(q);
        data.n.push(v.x, v.y, v.z);
        let u = A.uv.getX(i),
          t = A.uv.getY(i);
        if (source === cube || source === rounded) {
          const unit = name === 'slab' ? 2.35 : 1.75;
          u = (u * (edgeX ? d : w)) / unit + x * 0.371 + z * 0.21;
          t = (t * (edgeY ? d : h)) / unit + y * 0.54;
        }
        data.u.push(u, t);
        const shade =
          source === cube ? 0.75 + 0.25 * Math.min(1, Math.max(0, data.p[data.p.length - 2] / 1.5)) : 1;
        const light =
          FL.fast && source !== quad && name !== 'glow' && name !== 'light'
            ? (0.67 + Math.max(0, v.x * 0.37 + v.y * 0.82 + v.z * 0.42) * 0.82) *
              (name === 'shell' || name === 'fabric' || name === 'alloy' ? 1.65 : 1)
            : 1;
        data.c.push(tint.r * shade * light, tint.g * shade * light, tint.b * shade * light);
      }
      for (const idx of source.index.array) data.i.push(idx + offset);
    }
    const box = (...a) => append(cube, ...a);
    const cylinder = (...a) => append(tube, ...a);
    const oval = (...args) =>
      append((orb ??= new T.SphereGeometry(0.5, FL.fast ? 10 : 20, FL.fast ? 7 : 14)), ...args);
    const cone = (...args) =>
      append((coneGeo ??= new T.CylinderGeometry(0.065, 0.5, 1, FL.fast ? 9 : 15)), ...args);
    const face = (m, c, x, y, z, w, h, ry = 0, rx = 0, rz = 0) =>
      append(quad, m, c, x, y, z, w, h, 1, ry, rx, rz);
    function finish() {
      const group = new T.Group();
      for (const [key, b] of buckets) {
        const geo = new T.BufferGeometry();
        for (const [k, arr, n] of [
          ['position', b.p, 3],
          ['normal', b.n, 3],
          ['uv', b.u, 2],
          ['color', b.c, 3],
        ])
          geo.setAttribute(k, new T.Float32BufferAttribute(arr, n));
        geo.setIndex(b.i);
        const material = materials.mats[key];
        const mesh = new T.Mesh(geo, material);
        mesh.castShadow = ['wood', 'slab', 'steel', 'flat', 'upholstery'].includes(key);
        mesh.receiveShadow = !material.isMeshBasicMaterial;
        mesh.name = key;
        group.add(mesh);
      }
      buckets.clear();
      cube.dispose();
      quad.dispose();
      tube.dispose();
      rounded?.dispose();
      orb?.dispose();
      coneGeo?.dispose();
      return group;
    }
    return { box, face, cylinder, oval, cone, finish };
  }
  Object.assign(FL, { createMaterials, geometryBatch, randomSequence, wear });
})();
