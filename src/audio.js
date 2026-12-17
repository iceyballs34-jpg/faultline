'use strict';
(() => {
  function sound() {
    let ctx,
      master,
      buffer,
      volume = 0.48,
      lastStep = 0;
    function enable() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!ctx) {
        ctx = new Context();
        master = ctx.createGain();
        master.gain.value = volume;
        const limiter = ctx.createDynamicsCompressor();
        master.connect(limiter);
        limiter.connect(ctx.destination);
        buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    }
    function set(v) {
      volume = v / 100;
      if (master) master.gain.value = volume;
    }
    function voice(type, pitch, end, len, amp, pan = 0, delay = 0) {
      if (!ctx || ctx.state !== 'running' || amp < 0.001) return;
      const at = ctx.currentTime + delay,
        noise = type === 'noise';
      const src = noise ? ctx.createBufferSource() : ctx.createOscillator(),
        env = ctx.createGain();
      let filter;
      if (noise) {
        src.buffer = buffer;
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        src.connect(filter);
        filter.connect(env);
      } else {
        src.type = type;
        src.connect(env);
      }
      const freq = noise ? filter.frequency : src.frequency;
      freq.setValueAtTime(pitch, at);
      freq.exponentialRampToValueAtTime(end, at + len);
      env.gain.setValueAtTime(0.0001, at);
      env.gain.linearRampToValueAtTime(amp, at + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, at + len);
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        env.connect(p);
        p.connect(master);
      } else env.connect(master);
      src.start(at);
      src.stop(at + len + 0.008);
    }
    function event(name, data, m) {
      if (!ctx) return;
      let v = 1,
        p = 0;
      const a = data.a || data.point || data.item,
        f = m.view;
      if (a && a !== f) {
        const r = FL.distance(a, f);
        v = 1 / (1 + r * 0.36);
        if (r > 1.1 && f.view) {
          const target = a.view || { x: a.x, y: a.y ?? 1, z: a.z };
          const barrier = FL.pick(m.layout.solids, f.view, FL.vec(f.view, target), r - 0.1);
          if (barrier) v *= barrier.breakable && !barrier.metal ? 0.56 : 0.23;
        }
        p = FL.clamp(((a.x - f.x) * Math.cos(f.yaw) - (a.z - f.z) * Math.sin(f.yaw)) / (r + 0.002), -1, 1);
      }
      const play = (shape, start, end, len, vol, delay = 0) =>
        voice(shape, start, end, len, vol * v, p, delay);
      switch (name) {
        case 'foot':
          if (a !== f && ctx.currentTime - lastStep < 0.035) return;
          lastStep = ctx.currentTime;
          play('noise', 570, 180, 0.14, 0.45);
          play('sine', 124, 52, 0.106, 0.15);
          break;
        case 'shot':
          play('noise', 6600, 250, 0.18, 0.83);
          play('triangle', 225, 37, 0.23, 0.8);
          play('noise', 1050, 130, 0.34, 0.27, 0.03);
          break;
        case 'burst':
        case 'launch':
          play('noise', 3400, 156, 0.72, 1);
          play('sine', 137, 29, 0.67, 0.94);
          break;
        case 'panel':
        case 'melee':
        case 'swing':
          play('noise', 2500, 350, 0.24, 0.33);
          break;
        case 'reload':
        case 'equip':
        case 'device':
          play('noise', 3900, 900, 0.1, 0.29);
          play('triangle', 740, 290, 0.07, 0.19, 0.145);
          break;
        case 'beep':
          play('sine', 920, 925, 0.086, 0.14);
          break;
        case 'scan':
          play('sine', 610, 760, 0.17, 0.26);
          play('sine', 914, 1240, 0.19, 0.18, 0.12);
          break;
        case 'hit':
          if (data.attacker === m.player) play('triangle', 1140, 540, 0.09, 0.23);
          break;
        case 'end':
          for (let i = 0; i < 3; i++)
            play(
              'triangle',
              data.side === m.side ? [262, 330, 523][i] : [280, 235, 162][i],
              167,
              0.53,
              0.32,
              0.17 * i
            );
          break;
      }
    }
    return { enable, event, set };
  }
  FL.sound = sound;
})();
