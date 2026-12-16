'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  function floorPlan(layout, player, match) {
    const canvas = $('blueprint'),
      ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(480, 390);
    ctx.scale(28, 28);
    ctx.fillStyle = '#19262d';
    ctx.fillRect(-16, -13, 32, 26);
    ctx.fillStyle = '#24353d';
    for (let i = -16; i < 17; i++) ctx.fillRect(i, -13, 0.024, 26);
    for (let j = -13; j < 14; j++) ctx.fillRect(-16, j, 32, 0.024);
    for (const b of layout.solids) {
      if (!b.active) continue;
      if (b.kind === 'lintel' && b.y0 > 1.83) continue;
      ctx.fillStyle = b.metal
        ? '#74c9eb'
        : { case: '#637380', drywall: '#fec95d', boards: '#fe6734', lintel: '#b394ee' }[b.kind] || '#b4bfc3';
      const w = Math.max(b.w, 0.25),
        d = Math.max(b.d, 0.25);
      ctx.fillRect(b.x - w / 2, b.z - d / 2, w, d);
    }
    ctx.save();
    ctx.scale(1 / 28, 1 / 28);
    ctx.textAlign = 'center';
    ctx.font = '18px Plex,monospace';
    ctx.fillStyle = '#d1dfe4';
    for (const [x, z, name] of [
      [0, 10.9, 'SOUTH ENTRY'],
      [-13.48, 0.76, 'WEST ANNEX'],
      [0.44, -1.26, 'UNIT 01'],
      [13, -2, 'SERVICE'],
      [0.1, -11, 'LOADING BAY'],
    ]) {
      ctx.fillText(name, x * 28, z * 28);
    }
    ctx.restore();
    if (match && !match.practice && match.found) {
      ctx.fillStyle = '#ffb635';
      ctx.beginPath();
      ctx.arc(match.site.x, match.site.z, 0.47, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(player.x, player.z);
    ctx.rotate(-player.yaw);
    ctx.fillStyle = '#54dfd344';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 2.5, -2.18, -0.96);
    ctx.fill();
    ctx.fillStyle = '#54dfd3';
    ctx.beginPath();
    ctx.arc(0, 0, 0.37, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-0.07, -0.75, 0.14, 0.6);
    ctx.restore();
  }
  function launch(T, C) {
    const canvas = $('world');
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputColorSpace = T.SRGBColorSpace;
    const layout = FL.createLayout();
    let player = new FL.Motion(layout),
      match = null,
      op = 0;
    const house = FL.createKillhouse(T, C, renderer, layout);
    const camera = new T.PerspectiveCamera(55, 1, 0.055, 90);
    const visual = FL.visuals(T, renderer, house.scene, camera),
      audio = FL.sound(),
      overlay = FL.hud(T, camera);
    const selecting = () => !$('selection').hidden;
    const current = () => match?.control || player;
    const dialog = $('drawer'),
      deploy = $('deploy'),
      menu = $('menu'),
      hud = $('hud');
    const touch = matchMedia('(pointer:coarse)').matches;
    const settingsKey = 'faultline.settings.1';
    const defaults = { volume: 48, sensitivity: 100, fov: 76, bob: 60, scale: touch ? 80 : 100 };
    const config = { ...defaults };
    try {
      const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}');
      for (const k in defaults)
        if (Number.isFinite(saved[k])) config[k] = FL.clamp(saved[k], +$(k).min, +$(k).max);
    } catch {
      /* Private storage may be disabled. Session controls still work. */
    }
    let playing = false,
      started = false,
      returnToPlay = false,
      drag = false,
      activeCamera = 0;
    let clock = performance.now(),
      elapsed = 0,
      toastTimer,
      aim = null,
      stickId = null,
      lookId = null;
    let pendingLock = false,
      lockTimer,
      lockTime = -Infinity;
    const panels = { controls: 'Controls', settings: 'Settings', map: 'Floor plan' };
    const views = [
      { title: 'South entry', x: -4.73, y: 1.36, z: 12.48, yaw: -0.194, pitch: 0.068, fov: 53 },
      { title: 'West passage', x: -4.7, y: 1.32, z: 10.05, yaw: 0.37, pitch: 0.068, fov: 61 },
      { title: 'Loading bay', x: -9.4, y: 1.48, z: -5.1, yaw: -0.97, pitch: 0.108, fov: 64 },
    ];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    function resize() {
      const w = innerWidth,
        h = innerHeight;
      renderer.setPixelRatio(
        (Math.min(devicePixelRatio, 1.5, Math.sqrt(3200000 / (w * h))) * config.scale) / 100
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function renderSettings() {
      audio.set(config.volume);
      for (const k in config) {
        $(k).value = config[k];
        $(k).previousElementSibling.value = config[k] + (k === 'fov' ? '°' : '%');
      }
    }
    function saveSettings() {
      renderSettings();
      try {
        localStorage.setItem(settingsKey, JSON.stringify(config));
      } catch {}
    }
    for (const k in config)
      $(k).oninput = (e) => {
        config[k] = Number(e.target.value);
        saveSettings();
        if (k === 'scale') resize();
      };
    $('defaults').onclick = () => {
      Object.assign(config, defaults);
      saveSettings();
      resize();
    };
    function preview(index) {
      activeCamera = (index + views.length) % views.length;
      $('camName').textContent = views[activeCamera].title;
      document.querySelectorAll('.indicators button').forEach((btn, i) => {
        btn.classList.toggle('active', i === activeCamera);
        btn.setAttribute('aria-pressed', String(i === activeCamera));
      });
    }
    document.querySelector('.prev').onclick = () => preview(activeCamera - 1);
    document.querySelector('.next').onclick = () => preview(activeCamera + 1);
    document
      .querySelectorAll('.indicators button')
      .forEach((btn, index) => (btn.onclick = () => preview(index)));
    function message(str, duration = 2400) {
      clearTimeout(toastTimer);
      $('toast').textContent = str;
      toastTimer = setTimeout(() => ($('toast').textContent = ''), duration);
    }
    function clearInput() {
      current().release();
      stickId = lookId = null;
      $('stick').firstElementChild.style.transform = '';
      document.querySelectorAll('.pressed').forEach((btn) => btn.classList.remove('pressed'));
    }
    function pause() {
      if (!playing) return;
      playing = false;
      pendingLock = false;
      clearTimeout(lockTimer);
      clearInput();
      hud.hidden = true;
      menu.hidden = false;
      menu.classList.add('paused');
      deploy.querySelector('span').textContent = 'Resume';
      $('reset').hidden = false;
      document.querySelector('.cameras').inert = true;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      message('');
    }
    function fallback() {
      if (!playing || document.pointerLockElement === canvas) return;
      pendingLock = false;
      drag = true;
      message('Drag to look  ·  J to fire  ·  K to aim  ·  P to pause', 4100);
    }
    function play() {
      if (playing || dialog.open || deploy.disabled || !match || match.phase === 'end') return;
      audio.enable();
      clearInput();
      playing = true;
      menu.hidden = true;
      hud.hidden = false;
      drag = touch;
      clock = performance.now();
      canvas.focus({ preventScroll: true });
      if (!started && match.practice)
        message(
          touch ? 'Use the stick and swipe to look.' : 'Free roam  /  H for controls  ·  Esc to pause',
          2700
        );
      started = true;
      if (touch) return;
      if (!canvas.requestPointerLock) {
        fallback();
        return;
      }
      pendingLock = true;
      lockTimer = setTimeout(fallback, 1000);
      try {
        const result = canvas.requestPointerLock();
        if (result?.catch) result.catch(fallback);
      } catch {
        fallback();
      }
    }
    function cleanup() {
      playing = false;
      pendingLock = false;
      clearTimeout(lockTimer);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      clearInput();
      message('');
      visual.clear();
      house.reset();
      match = null;
      player = new FL.Motion(layout);
      started = false;
      hud.hidden = true;
      $('summary').hidden = $('selection').hidden = true;
      menu.hidden = false;
      menu.classList.remove('paused');
      $('reset').hidden = true;
      document.querySelector('.cameras').inert = false;
      deploy.querySelector('span').textContent = 'Play 5v5';
      preview(0);
    }
    function choose(id) {
      menu.hidden = true;
      $('selection').hidden = false;
      op = id;
      FL.choose(id, choose);
    }
    function finish() {
      playing = false;
      pendingLock = false;
      clearTimeout(lockTimer);
      clearInput();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      hud.hidden = true;
      $('summary').hidden = false;
      $('resultTeam').textContent = (match.winner ? 'Defenders' : 'Attackers') + ' win';
      $('outcome').textContent = match.winner === match.side ? 'Victory' : 'Defeat';
      $('why').textContent = match.reason;
      $('report').textContent =
        match.player.op.name +
        '  /  ' +
        match.player.kills +
        ' eliminations  /  ' +
        Math.round(match.elapsed) +
        ' s';
    }
    function event(name, data) {
      if (name === 'notice') message(data.text);
      if (name === 'panel' || name === 'metal') house.gridView(data);
      if (name === 'end') finish();
      visual.event(name, data, match);
      audio.event(name, data, match);
      overlay.event(name, data, match);
    }
    function begin(practice = false) {
      if (deploy.disabled || playing || match) return;
      $('selection').hidden = true;
      audio.enable();
      match = new FL.Match(layout, op, event, practice);
      player = match.player;
      visual.start(match);
      overlay.start(match);
      play();
    }
    deploy.onclick = () => {
      if (match) play();
      else choose(op);
    };
    $('practice').onclick = () => begin(true);
    $('back').onclick = cleanup;
    $('ready').onclick = () => begin();
    $('again').onclick = () => {
      cleanup();
      choose(op);
    };
    $('return').onclick = $('reset').onclick = cleanup;
    $('pauseBtn').onpointerup = (e) => {
      if (e.pointerType === 'touch') pause();
    };
    $('pauseBtn').onclick = pause;
    document.addEventListener('pointerlockchange', () => {
      clearTimeout(lockTimer);
      if (document.pointerLockElement === canvas) {
        pendingLock = false;
        drag = false;
        lockTime = performance.now();
        if (!playing) document.exitPointerLock();
      } else if (playing && !pendingLock && !drag) pause();
    });
    document.addEventListener('pointerlockerror', fallback);
    window.addEventListener('blur', () => {
      if (playing) pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });
    $('fullscreen').hidden = !document.fullscreenEnabled;
    $('fullscreen').onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        $('error').textContent = 'Fullscreen is unavailable in this browser window.';
      }
    };
    function showPanel(id) {
      returnToPlay = playing;
      if (playing) pause();
      for (const key in panels) $(key).hidden = key !== id;
      if (id === 'map') floorPlan(layout, match?.view || player, match);
      $('heading').textContent = panels[id];
      dialog.showModal();
    }
    function closePanel() {
      dialog.close();
      if (returnToPlay) {
        returnToPlay = false;
        play();
      } else deploy.focus({ preventScroll: true });
    }
    for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => showPanel(b.dataset.open);
    $('closeBtn').onclick = closePanel;
    dialog.oncancel = (e) => {
      e.preventDefault();
      closePanel();
    };
    dialog.onclick = (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        closePanel();
    };
    function updateView(dt) {
      const n = Math.max(1, Math.ceil(dt * 60));
      for (let i = 0; i < n; i++) {
        if (match.practice) {
          player.charges = player.op.charges;
          player.reserve = player.op.mag * 5;
        }
        match.tick(dt / n, config.bob);
      }
      const a = match.view,
        v = a.view;
      camera.position.set(v.x, v.y, v.z);
      camera.rotation.set(a.pitch + (a.ky || 0), a.yaw + (a.kx || 0), v.roll, 'YXZ');
      camera.fov = match.scout ? 85 : config.fov + a.fovLift - a.ads * 23;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      overlay.step(match, dt, touch);
    }
    function command(code) {
      if (code === 'Aim') {
        if (player.keys.has('Aim')) player.keys.delete('Aim');
        else player.keys.add('Aim');
        return;
      }
      match.command(code);
    }
    function press(code) {
      current().keys.add(code);
      if (code === 'Fire' && !match.scout && player.hp) FL.shoot(match, player);
    }
    function release(code) {
      current().keys.delete(code);
      player.keys.delete(code);
    }
    function look(dx, dy, scale = config.sensitivity) {
      if (!match || match.scout?.jammed || !player.hp) return;
      current().look(dx, dy, scale * (1 - player.ads * 0.43));
    }
    const keys = [
      'KeyG',
      'KeyR',
      'KeyF',
      'KeyJ',
      'KeyK',
      'Enter',
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyC',
      'KeyQ',
      'KeyE',
      'KeyV',
      'KeyP',
      'ShiftLeft',
      'ShiftRight',
      'ControlLeft',
      'ControlRight',
      'Space',
      'Escape',
    ];
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (selecting()) {
        if (e.repeat) return;
        if (code === 'Escape') cleanup();
        if (code === 'Enter') {
          e.preventDefault();
          begin();
        }
        if (code === 'ArrowRight' || code === 'ArrowLeft') choose((op + (code === 'ArrowLeft' ? 5 : 1)) % 6);
        return;
      }
      if (!$('summary').hidden) {
        if (!e.repeat && code === 'Enter') {
          e.preventDefault();
          cleanup();
          choose(op);
        }
        if (code === 'Escape') cleanup();
        return;
      }
      if (dialog.open) {
        if (!e.repeat && (code === 'KeyH' || code === 'KeyM')) {
          e.preventDefault();
          closePanel();
        }
        return;
      }
      if (code === 'KeyH' || code === 'KeyM') {
        if (!e.repeat) showPanel(code === 'KeyM' ? 'map' : 'controls');
        e.preventDefault();
        return;
      }
      if (!playing) {
        if (e.repeat) return;
        if (code === 'Enter' && !e.target.closest('button:focus-visible')) {
          e.preventDefault();
          deploy.click();
        } else if (!started && code === 'ArrowLeft') preview(activeCamera - 1);
        else if (!started && code === 'ArrowRight') preview(activeCamera + 1);
        return;
      }
      if (!keys.includes(code)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (code === 'Escape' || code === 'KeyP') {
        pause();
        return;
      }
      press(code === 'KeyJ' ? 'Fire' : code === 'KeyK' ? 'Aim' : code);
      command(code);
    });
    window.addEventListener('keyup', (e) =>
      release(e.code === 'KeyJ' ? 'Fire' : e.code === 'KeyK' ? 'Aim' : e.code)
    );
    window.addEventListener('mousedown', (e) => {
      if (!playing || touch || drag || e.target !== canvas) return;
      if (e.button === 0) press('Fire');
      if (e.button === 2) press('Aim');
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) release('Fire');
      if (e.button === 2) release('Aim');
    });
    document.addEventListener('mousemove', (e) => {
      // Some browsers emit a synthetic jump when they recenter the pointer.
      if (!playing || document.pointerLockElement !== canvas || performance.now() - lockTime < 70) return;
      if (Math.abs(e.movementX) > 200 || Math.abs(e.movementY) > 200) return;
      look(e.movementX, e.movementY, config.sensitivity);
    });
    let px = 0,
      py = 0;
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onpointerdown = (e) => {
      if (!playing || lookId !== null || (!drag && e.pointerType === 'mouse')) return;
      lookId = e.pointerId;
      px = e.clientX;
      py = e.clientY;
      canvas.setPointerCapture(lookId);
    };
    canvas.onpointermove = (e) => {
      if (playing && e.pointerId === lookId) {
        look(e.clientX - px, e.clientY - py, config.sensitivity * (e.pointerType === 'mouse' ? 1 : 2.25));
        px = e.clientX;
        py = e.clientY;
      }
    };
    canvas.onlostpointercapture = (e) => {
      if (lookId === e.pointerId) lookId = null;
    };
    const stick = $('stick');
    function joystick(e) {
      if (e.pointerId !== stickId) return;
      const r = stick.getBoundingClientRect(),
        dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height / 2;
      const l = Math.max(40, Math.hypot(dx, dy));
      current().stickX = dx / l;
      current().stickZ = -dy / l;
      stick.firstElementChild.style.transform = 'translate(' + (40 * dx) / l + 'px,' + (40 * dy) / l + 'px)';
    }
    stick.onpointerdown = (e) => {
      if (stickId !== null) return;
      stickId = e.pointerId;
      stick.setPointerCapture(stickId);
      joystick(e);
    };
    stick.onpointermove = joystick;
    stick.onlostpointercapture = () => {
      stickId = null;
      current().stickX = current().stickZ = 0;
      stick.firstElementChild.style.transform = '';
    };
    for (const btn of document.querySelectorAll('[data-tap],[data-hold]')) {
      btn.onpointerdown = (e) => {
        if (!playing) return;
        btn.setPointerCapture(e.pointerId);
        if (btn.dataset.tap) command(btn.dataset.tap);
        else {
          press(btn.dataset.hold);
          btn.classList.add('pressed');
        }
      };
      btn.onlostpointercapture = () => {
        release(btn.dataset.hold);
        btn.classList.remove('pressed');
      };
    }
    function render(now) {
      const dt = FL.clamp((now - clock) / 1000, 0, 0.18);
      clock = now;
      elapsed += dt;
      if (selecting()) {
        visual.preview(FL.roster[op], elapsed);
        requestAnimationFrame(render);
        return;
      }
      if (!started) {
        const v = views[activeCamera],
          portrait = camera.aspect < 0.91;
        const pan = reducedMotion.matches ? 0 : Math.sin(elapsed * 0.21) * 0.1;
        camera.position.set(v.x + pan, v.y, v.z);
        camera.rotation.set(
          v.pitch - (portrait ? 0.112 : 0),
          v.yaw - (portrait ? 0.285 : 0) - pan * 0.008,
          0,
          'YXZ'
        );
        camera.fov = v.fov + (portrait ? 9 : 0);
      } else if (playing) updateView(dt);
      camera.updateProjectionMatrix();
      house.update(playing ? dt : 0, elapsed);
      visual.render(match, playing ? dt : 0, elapsed);
      requestAnimationFrame(render);
    }
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      pause();
      $('error').textContent = 'Graphics interrupted. Reload if the scene does not recover.';
    });
    canvas.addEventListener('webglcontextrestored', () => {
      renderer.shadowMap.needsUpdate = true;
      $('error').textContent = '';
    });
    window.addEventListener('resize', resize);
    FL.wear();
    renderSettings();
    resize();
    preview(0);
    render(performance.now());
    deploy.disabled = false;
    deploy.querySelector('span').textContent = 'Play 5v5';
  }
  FL.launch = launch;
})();
