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
      for (const site of match.planted ? [match.site] : match.sites) {
        ctx.beginPath();
        ctx.arc(site.x, site.z, 0.47, 0, Math.PI * 2);
        ctx.fill();
      }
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
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
    });
    // Use prelit, reduced meshes on software drivers and allow the same mode on older devices.
    const gl = renderer.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    const adapter = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    const software =
      /swiftshader|llvmpipe|lavapipe|softpipe|software|basic render|virtual|virgl|svga3d/i.test(adapter);
    const accelerated = !software && /nvidia|geforce|radeon|apple m[1-9]|intel.*arc/i.test(adapter);
    let quality = 'auto';
    try {
      quality = localStorage.getItem('faultline.quality') || 'auto';
    } catch {}
    $('quality').value = quality;
    $('quality').onchange = () => {
      try {
        localStorage.setItem('faultline.quality', $('quality').value);
      } catch {}
      location.reload();
    };
    FL.fast =
      quality === 'fast' || (quality === 'auto' && (!accelerated || matchMedia('(pointer:coarse)').matches));
    renderer.shadowMap.enabled = !FL.fast;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputColorSpace = T.SRGBColorSpace;
    let layout = FL.createLayout();
    let player = new FL.Motion(layout),
      match = null,
      op = 0;
    let house = FL.createKillhouse(T, C, renderer, layout);
    const camera = new T.PerspectiveCamera(55, 1, 0.055, 90);
    let visual = FL.visuals(T, renderer, house.scene, camera),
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
    let lowThroughput = false,
      slowFrames = 0;
    let dynamicScale = 1,
      deadline = 0,
      windowStart = 0,
      frames = 0,
      measured = 0,
      lastAdjust = 0;
    const resolve = FL.bindings(),
      pad = FL.controller();
    const rooms = FL.lobby({
      choose: (suggested, info) => choose(suggested ?? op, info),
      enter: (room, id) => begin(false, room, id),
      quit: cleanup,
      current: () => match,
      advanceHost,
      notice: message,
      enable: () => audio.enable(),
    });
    const panels = {
      bindings: 'Key bindings',
      controls: 'Controls',
      settings: 'Settings',
      map: 'Floor plan',
    };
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
        (Math.min(
          devicePixelRatio,
          1.5,
          Math.sqrt((software || lowThroughput ? 290000 : FL.fast ? 960000 : 2600000) / (w * h))
        ) *
          config.scale *
          dynamicScale) /
          100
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
      if (match?.online) $('error').textContent = 'Online round continues while this menu is open.';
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
      windowStart = frames = deadline = 0;
      $('error').textContent = '';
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
      if (match.online && !navigator.userActivation?.isActive && canvas.requestPointerLock) {
        fallback();
        message('Click the game to capture your mouse.');
        return;
      }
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
      rooms.leave();
      $('error').textContent = '';
      if (dialog.open) {
        returnToPlay = false;
        dialog.close();
      }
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
      deploy.querySelector('span').textContent = 'Play online';
      preview(0);
    }
    const picker = FL.setupPicker({
      pick: (id) => choose(id),
      commit: () => (rooms.choosing ? rooms.join(op) : begin()),
    });
    function choose(id, info) {
      const opening = !selecting();
      menu.hidden = true;
      $('selection').hidden = false;
      op = picker(id, opening, rooms.choosing, info);
    }
    function finish() {
      menu.hidden = true;
      if (dialog.open) {
        returnToPlay = false;
        dialog.close();
      }
      $('again').textContent = match.online ? 'Online lobby' : 'Play again';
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
    function begin(practice = false, room = null, id = null) {
      if (deploy.disabled || playing || match) return;
      $('selection').hidden = true;
      audio.enable();
      const arena = room?.arena ?? +$('arena').value;
      const simplify = lowThroughput && !FL.fast;
      if (layout.arena !== arena || simplify) {
        visual.clear();
        const disposed = new Set();
        const drop = (res) => {
          if (res && !disposed.has(res)) {
            disposed.add(res);
            res.dispose?.();
          }
        };
        house.scene.traverse((n) => {
          drop(n.geometry);
          drop(n.material?.map);
          drop(n.material);
          drop(n.shadow?.map);
        });
        if (simplify) FL.fast = true;
        layout = FL.createLayout(arena);
        house = FL.createKillhouse(T, C, renderer, layout);
        if (simplify) visual = FL.visuals(T, renderer, house.scene, camera);
        else visual.setWorld(house.scene);
        renderer.shadowMap.needsUpdate = true;
      }
      match = room ? new FL.OnlineRound(layout, room, id, event) : new FL.Match(layout, op, event, practice);
      player = match.player;
      if (!room) {
        FL.equipKit(player, FL.chosenKit());
        if (!practice) FL.placeSpawn(player, FL.spawnChoice(), match);
        if (match.scout) {
          match.scout.x = player.x;
          match.scout.z = player.z - 0.93;
          match.scout.yaw = player.yaw;
        }
      }
      visual.start(match);
      overlay.start(match);
      play();
    }
    deploy.onclick = () => {
      if (match) play();
      else rooms.open();
    };
    $('solo').onclick = () => choose(op);
    $('practice').onclick = () => begin(true);
    $('back').onclick = cleanup;

    $('again').onclick = () => {
      const online = match.online;
      cleanup();
      if (online) rooms.open();
      else choose(op);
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
      if (!dialog.open) returnToPlay = playing;
      if (playing) pause();
      for (const key in panels) $(key).hidden = key !== id;
      if (id === 'map') floorPlan(layout, match?.view || player, match);
      $('heading').textContent = panels[id];
      if (!dialog.open) dialog.showModal();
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
    // Keep host simulation advancing between renders and during short background stalls.
    function advanceHost(m) {
      const now = performance.now(),
        dt = Math.min(1, (now - (m.simTime ?? now)) / 1000);
      m.simTime = now;
      const n = Math.ceil(dt * 60);
      for (let i = 0; i < n; i++) m.tick(dt / n, config.bob);
      return dt;
    }
    function updateView(dt) {
      if (playing) pad(dt, current(), inputDown, release, look);
      if (match.online && !match.guest) dt = advanceHost(match);
      const n = Math.min(90, Math.max(1, Math.ceil(dt * 60)));
      for (let i = 0; (!match.online || match.guest) && i < n; i++) {
        if (match.practice) {
          player.charges = player.op.charges;
          player.reserve = player.op.mag * 5;
          player.sensors = 2;
        }
        match.tick(dt / n, config.bob);
      }
      const a = match.view,
        v = a.view;
      camera.position.set(v.x, v.y, v.z);
      camera.rotation.set(a.pitch + (a.ky || 0), a.yaw + (a.kx || 0), v.roll, 'YXZ');
      camera.fov =
        match.scout || match.cameraFeed
          ? 85
          : config.fov + a.fovLift - a.ads * [23, 30, 42][a.op.scope || 0] * Math.min(1, config.fov / 70);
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
      if (code === 'Fire' && !match.scout && !match.cameraFeed && player.hp) {
        if (match.guest) match.command('Fire');
        else FL.shoot(match, player);
      }
    }
    function release(code) {
      current().keys.delete(code);
      player.keys.delete(code);
    }
    function look(dx, dy, scale = config.sensitivity) {
      if (!match || current().jammed || !player.hp) return;
      current().look(dx, dy, scale * (1 - player.ads * 0.43));
    }
    function inputDown(action) {
      if (!playing || !action) return;
      if (action === 'KeyM' || action === 'KeyH') {
        showPanel(action === 'KeyM' ? 'map' : 'controls');
        return;
      }
      if (action === 'KeyP') {
        pause();
        return;
      }
      press(action);
      if (action !== 'Fire' && action !== 'Aim') command(action);
    }
    window.addEventListener('keydown', (e) => {
      if ($('rooms').open) return;
      const code = e.code;
      if (selecting()) {
        if (['INPUT', 'SELECT'].includes(e.target.tagName) && code !== 'Escape') return;
        if (e.repeat) return;
        if (code === 'Escape') cleanup();
        if (code === 'Enter') {
          e.preventDefault();
          $('ready').click();
        }
        if (code === 'ArrowRight' || code === 'ArrowLeft')
          choose((op + FL.roster.length + (code === 'ArrowLeft' ? -1 : 1)) % FL.roster.length);
        return;
      }
      if (!$('summary').hidden) {
        if (!e.repeat && code === 'Enter') {
          e.preventDefault();
          $('again').click();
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
      const action = resolve(code);
      if (action === 'KeyH' || action === 'KeyM') {
        if (!e.repeat) showPanel(action === 'KeyM' ? 'map' : 'controls');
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
      if (!action && code !== 'Escape') return;
      e.preventDefault();
      if (e.repeat) return;
      if (code === 'Escape') pause();
      else inputDown(action);
    });
    window.addEventListener('keyup', (e) => release(resolve(e.code)));
    window.addEventListener('mousedown', (e) => {
      if (!playing || touch || e.target !== canvas) return;
      if (drag && e.button === 0) {
        if (match.online && canvas.requestPointerLock) {
          try {
            canvas.requestPointerLock()?.catch(fallback);
          } catch {
            fallback();
          }
        }
        return;
      }
      e.preventDefault();
      inputDown(resolve('Mouse' + e.button));
    });
    window.addEventListener('mouseup', (e) => release(resolve('Mouse' + e.button)));
    canvas.onauxclick = (e) => e.preventDefault();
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
      // Pace to 50 rendered frames per second without tying game time to display refresh.
      if ((!started && ($('rooms').open || dialog.open)) || (started && !playing && !match?.online)) {
        clock = now;
        windowStart = frames = 0;
        requestAnimationFrame(render);
        return;
      }
      if (now + 0.5 < deadline) {
        requestAnimationFrame(render);
        return;
      }
      const period = playing ? 20 : selecting() ? 33.33 : 50;
      // Some virtual adapters report a discrete GPU. Detect repeated slow draws, ignoring tab switches.
      if (!lowThroughput && quality === 'auto' && !document.hidden && !selecting() && clock) {
        const interval = now - clock;
        slowFrames = interval > (playing ? 50 : 105) ? slowFrames + 1 : 0;
        if (slowFrames >= (playing ? 8 : 4)) {
          lowThroughput = true;
          renderer.shadowMap.enabled = false;
          resize();
        }
      }
      deadline = now - deadline > 80 ? now + period : deadline + period;
      if (!windowStart) windowStart = now;
      frames++;
      if (now - windowStart > 1200) {
        measured = Math.round((frames * 1000) / (now - windowStart));
        frames = 0;
        windowStart = now;
        $('performance').textContent =
          measured + ' FPS' + (match?.online ? '  /  ' + (match.pingMs ?? '…') + ' ms' : '');
        if (playing && !document.hidden && now - lastAdjust > 2400) {
          const factor = measured < 23 ? 0.7 : measured < 45 ? 0.87 : measured >= 49 ? 1.05 : 1;
          const next = FL.clamp(dynamicScale * factor, 0.55, 1);
          if (next !== dynamicScale) {
            dynamicScale = next;
            lastAdjust = now;
            resize();
          }
        }
      }
      const dt = FL.clamp((now - clock) / 1000, 0, 1.5);
      clock = now;
      elapsed += dt;
      if (selecting()) {
        if ($('selection').dataset.step !== '0') visual.preview(FL.roster[op], elapsed);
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
      } else if (playing || (match?.online && match.phase !== 'end')) updateView(dt);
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
    rooms.init();
    deploy.querySelector('span').textContent = 'Play online';
  }
  FL.launch = launch;
})();
