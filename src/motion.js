'use strict';
(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const profiles = {
    stand: { height: 1.83, eye: 1.66, speed: 3.6 },
    crouch: { height: 1.22, eye: 1.08, speed: 2.14 },
    prone: { height: 0.57, eye: 0.4, speed: 1.17 },
  };
  function overlap(b, x, z, r) {
    const dx = x - clamp(x, b.x0, b.x1),
      dz = z - clamp(z, b.z0, b.z1);
    return dx * dx + dz * dz < r * r - 1e-9;
  }
  // Ray vs. slabs. Also used to constrain the eye as it moves around corners.
  function rayBox(origin, dir, b, pad = 0) {
    let lo = 0,
      hi = Infinity;
    for (const axis of ['x', 'y', 'z']) {
      const o = origin[axis],
        v = dir[axis],
        a = b[axis + '0'] - pad,
        c = b[axis + '1'] + pad;
      if (Math.abs(v) < 1e-8) {
        if (o < a || o > c) return Infinity;
        continue;
      }
      const t1 = (a - o) / v,
        t2 = (c - o) / v;
      lo = Math.max(lo, Math.min(t1, t2));
      hi = Math.min(hi, Math.max(t1, t2));
      if (hi < lo) return Infinity;
    }
    return lo;
  }
  function pick(solids, origin, dir, range = 2.35) {
    let nearest = null;
    for (const b of solids) {
      if (!b.active) continue;
      const distance = rayBox(origin, dir, b);
      if (distance < range) {
        range = distance;
        nearest = b;
      }
    }
    return nearest;
  }
  class Motion {
    constructor(layout) {
      this.solids = layout.solids;
      this.spawn = layout.spawn;
      this.roofs = layout.roofs;
      this.keys = new Set();
      this.reset();
    }
    release() {
      this.keys.clear();
      this.stickX = this.stickZ = this.vx = this.vz = 0;
      this.sprinting = false;
    }
    reset() {
      this.release();
      Object.assign(this, this.spawn);
      this.r = 0.31;
      this.lift = this.fall = this.hold = 0;
      this.latched = false;
      this.line = null;
      this.flip = 0;
      this.mode = 'stand';
      this.eye = profiles.stand.eye;
      this.lean = this.wave = this.stride = this.fovLift = 0;
      this.view = { x: this.x, y: this.eye, z: this.z, roll: 0 };
    }
    canStand(height) {
      return !this.solids.some(
        (b) =>
          b.active &&
          b.kind !== 'step' &&
          b.y0 < height + this.lift &&
          b.y1 > this.lift + 0.001 &&
          overlap(b, this.x, this.z, this.r)
      );
    }
    toggle(next) {
      if (this.line) return false;
      const target = this.mode === next ? 'stand' : next;
      if (!this.canStand(profiles[target].height)) return false;
      this.mode = target;
      return true;
    }
    look(dx, dy, sensitivity) {
      const k = 0.000021 * sensitivity;
      // Transform input in camera space as the harness rolls through 180 degrees.
      const angle = this.flip * Math.PI,
        c = Math.cos(angle),
        s = Math.sin(angle);
      this.yaw -= (dx * c + dy * s) * k;
      this.pitch = clamp(this.pitch + (dx * s - dy * c) * k, -1.49, 1.49);
    }
    slide(dt, bodyHeight, bottom = 0) {
      // Small fixed travel increments prevent skipping a thin board at low FPS.
      const n = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.07));
      for (let i = 0; i < n; i++) {
        this.x += (this.vx * dt) / n;
        this.z += (this.vz * dt) / n;
        for (let pass = 0; pass < 3; pass++) {
          let moved = false;
          for (const b of this.solids) {
            if (
              !b.active ||
              (b.kind === 'step' && this.r > 0.2) ||
              b.y0 >= bodyHeight ||
              b.y1 <= bottom ||
              this.x < b.x0 - this.r ||
              this.x > b.x1 + this.r ||
              this.z < b.z0 - this.r ||
              this.z > b.z1 + this.r
            )
              continue;
            const dx = this.x - clamp(this.x, b.x0, b.x1),
              dz = this.z - clamp(this.z, b.z0, b.z1);
            const d2 = dx * dx + dz * dz;
            if (d2 >= this.r * this.r - 1e-9 || d2 === 0) continue;
            const k = this.r / Math.sqrt(d2) - 1;
            this.x += dx * k;
            this.z += dz * k;
            moved = true;
          }
          if (!moved) break;
        }
      }
    }
    tryVault() {
      if (this.line || this.lift) return false;
      if (this.vault || this.mode === 'prone' || this.use || this.stun) return false;
      const d = { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw), y: 0 };
      const start = { x: this.x, z: this.z, y: 0.42 };
      const obstacle = pick(this.solids, start, d, 1.27);
      if (!obstacle || !['sill', 'case'].includes(obstacle.kind) || obstacle.y1 > 1.23) return false;
      let length = rayBox(start, d, obstacle) + 0.1;
      while (
        length < 3.45 &&
        overlap(obstacle, start.x + d.x * length, start.z + d.z * length, this.r + 0.05)
      )
        length += 0.055;
      if (length >= 3.45) return false;
      for (let t = 0; t <= length + 0.075; t += 0.075) {
        const x = start.x + d.x * t,
          z = start.z + d.z * t;
        if (
          this.solids.some(
            (b) =>
              b.active &&
              b !== obstacle &&
              b.kind !== 'sillFoot' &&
              b.y0 < obstacle.y1 + 1.22 &&
              overlap(b, x, z, this.r)
          )
        )
          return false;
      }
      this.vault = { start, d, length, h: obstacle.y1, t: 0 };
      this.stun = 0.55;
      return true;
    }
    step(dt, bob = 75) {
      if (this.roofs && FL.climb(this, dt)) return this.view;
      if (this.vault) {
        const v = this.vault,
          t = (v.t = Math.min(1, v.t + dt / 0.55));
        this.vx = this.vz = 0;
        const f = clamp((t - 0.1) / 0.8, 0, 1);
        this.x = v.start.x + f * v.d.x * v.length;
        this.z = v.start.z + f * v.d.z * v.length;
        const lift = Math.sin(t * Math.PI);
        this.view = { x: this.x, z: this.z, y: this.eye + (v.h + 0.98 - this.eye) * lift, roll: 0.13 * lift };
        if (t >= 1) this.vault = null;
        return this.view;
      }
      const pressed = (key) => Number(this.keys.has(key));
      const strafe = pressed('KeyD') - pressed('KeyA') + this.stickX;
      const forward = pressed('KeyW') - pressed('KeyS') + this.stickZ;
      const tilt = pressed('KeyE') - pressed('KeyQ');
      const profile = profiles[this.mode];
      this.quiet = !!(pressed('AltLeft') || pressed('AltRight'));
      this.sprinting =
        !this.quiet &&
        !(this.ads > 0.1) &&
        this.mode === 'stand' &&
        forward > 0.1 &&
        !tilt &&
        !!(pressed('ShiftLeft') || pressed('ShiftRight'));
      const speed =
        ((this.sprinting ? 6.05 : profile.speed) *
          (this.quiet ? 0.44 : 1) *
          (this.slow ? 0.32 : this.boost ? 1.37 : 1) *
          (1 - (this.ads || 0) * 0.4)) /
        Math.max(1, Math.hypot(strafe, forward));
      const c = Math.cos(this.yaw),
        s = Math.sin(this.yaw);
      this.vx = damp(this.vx, (strafe * c - forward * s) * speed, 17, dt);
      this.vz = damp(this.vz, (-strafe * s - forward * c) * speed, 17, dt);
      this.eye = damp(this.eye, profile.eye, 14, dt);
      const prevX = this.x,
        prevZ = this.z;
      this.slide(dt, Math.max(profile.height, this.eye + 0.125) + this.lift, this.lift + 0.001);
      const travel = Math.hypot(this.x - prevX, this.z - prevZ);
      this.stride += travel * 2.34;
      this.wave = damp(this.wave, Math.min(1, travel / (dt * 3 || 1)), 12, dt);
      this.lean = damp(this.lean, tilt, 15, dt);
      this.fovLift = damp(this.fovLift, this.sprinting ? 5 : 0, 9, dt);
      const sway = (this.wave * bob) / 100;
      const actualY = this.lift + this.eye + Math.sin(this.stride * 2) * 0.027 * sway;
      const desired =
        this.lean * (this.mode === 'prone' ? 0.245 : 0.42) + Math.cos(this.stride) * 0.02 * sway;
      const side = Math.sign(desired);
      let distance = Math.abs(desired);
      if (distance > 0.001) {
        const origin = { x: this.x, y: actualY, z: this.z },
          dir = { x: c * side, y: 0, z: -s * side };
        for (const b of this.solids) {
          if (!b.active || b.y0 > actualY + 0.115 || b.y1 < actualY - 0.115) continue;
          distance = Math.min(distance, rayBox(origin, dir, b, 0.115));
        }
      }
      const offset = distance * side;
      this.view.x = this.x + offset * c;
      this.view.z = this.z - offset * s;
      this.view.y = actualY - 0.07 * Math.abs(this.lean);
      this.view.roll = -this.lean * 0.185 + Math.cos(this.stride) * sway * 0.009;
      return this.view;
    }
  }
  Object.assign(FL, { Motion, pick, rayBox, profiles, clamp, damp });
})();
