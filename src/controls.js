'use strict';
(() => {
  const actions = [
    ['KeyW', 'Move forward', 'KeyW', 'ArrowUp'],
    ['KeyS', 'Move back', 'KeyS', 'ArrowDown'],
    ['KeyA', 'Move left', 'KeyA', 'ArrowLeft'],
    ['KeyD', 'Move right', 'KeyD', 'ArrowRight'],
    ['AltLeft', 'Quiet walk', 'AltLeft', 'AltRight'],
    ['ShiftLeft', 'Sprint', 'ShiftLeft', 'ShiftRight'],
    ['KeyQ', 'Lean left', 'KeyQ'],
    ['KeyE', 'Lean right', 'KeyE'],
    ['KeyC', 'Crouch / enter window', 'KeyC'],
    ['ControlLeft', 'Prone / flip on rope', 'ControlLeft', 'ControlRight'],
    ['Space', 'Vault / rappel / jump', 'Space'],
    ['Fire', 'Fire', 'Mouse0', 'KeyJ'],
    ['Aim', 'Aim', 'Mouse2', 'KeyK'],
    ['Digit1', 'Primary', 'Digit1'],
    ['Digit2', 'Secondary weapon', 'Digit2'],
    ['Switch', 'Swap weapons', 'KeyY'],
    ['KeyB', 'Throw flash', 'KeyB'],
    ['KeyT', 'Throw camera', 'KeyT'],
    ['KeyX', 'Room scan', 'KeyX'],
    ['Tab', 'Scoreboard', 'Tab'],
    ['KeyR', 'Reload', 'KeyR'],
    ['KeyV', 'Melee strike', 'KeyV'],
    ['KeyF', 'Use', 'KeyF'],
    ['KeyG', 'Gadget', 'KeyG'],
    ['KeyU', 'Operator skill', 'KeyU'],
    ['Secondary', 'Utility', 'Mouse1'],
    ['Digit7', 'Observation', 'Digit7'],
    ['Digit6', 'Next camera', 'Digit6'],
    ['KeyZ', 'Ping', 'KeyZ'],
    ['KeyM', 'Floor plan', 'KeyM'],
    ['KeyH', 'Controls', 'KeyH'],
    ['KeyP', 'Pause', 'KeyP'],
    ['Enter', 'Skip prep', 'Enter'],
  ];
  const label = (s) =>
    ({
      Mouse0: 'LMB',
      Mouse1: 'MMB',
      Mouse2: 'RMB',
      ControlLeft: 'L Ctrl',
      ControlRight: 'R Ctrl',
      ShiftLeft: 'L Shift',
      ShiftRight: 'R Shift',
      AltLeft: 'L Alt',
      AltRight: 'R Alt',
    })[s] ||
    s?.replace(/^(Key|Digit)/, '') ||
    '—';
  function bindings() {
    const key = 'faultline.keys.v1';
    let map = {},
      capture = null;
    function reset() {
      map = Object.fromEntries(actions.map(([id, , a, b]) => [id, [a, b || '']]));
    }
    reset();
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      for (const [id] of actions)
        if (
          Array.isArray(saved?.[id]) &&
          saved[id].length === 2 &&
          saved[id].every((v) => typeof v === 'string')
        )
          map[id] = saved[id];
    } catch {}
    const resolve = (k) => actions.find(([id]) => map[id].includes(k))?.[0];
    function draw() {
      const list = document.getElementById('bindList');
      list.replaceChildren();
      for (const [id, name] of actions) {
        const row = document.createElement('div');
        row.className = 'bindRow';
        const span = document.createElement('span');
        span.textContent = name;
        row.append(span);
        map[id].forEach((code, i) => {
          const b = document.createElement('button');
          b.textContent = capture?.id === id && capture.i === i ? 'Press key' : label(code);
          b.onclick = () => {
            capture = { id, i };
            draw();
          };
          row.append(b);
        });
        list.append(row);
      }
    }
    function save() {
      try {
        localStorage.setItem(key, JSON.stringify(map));
      } catch {}
      draw();
    }
    function assign(e) {
      if (!capture || document.getElementById('bindings').hidden || !document.getElementById('drawer').open)
        return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const k = e.code || 'Mouse' + e.button;
      if (k !== 'Escape') {
        const old = resolve(k),
          { id, i } = capture;
        if (old) map[old][map[old].indexOf(k)] = map[id][i];
        map[id][i] = k === 'Backspace' ? '' : k;
      }
      capture = null;
      save();
    }
    window.addEventListener('keydown', assign, true);
    window.addEventListener('mousedown', assign, true);
    document.getElementById('drawer').addEventListener('close', () => {
      capture = null;
      draw();
    });
    document.getElementById('bindings').oncontextmenu = (e) => e.preventDefault();
    document.getElementById('resetBinds').onclick = () => {
      capture = null;
      reset();
      save();
    };
    draw();
    return resolve;
  }
  function controller() {
    const codes = [
      'Space',
      'KeyC',
      'KeyF',
      'KeyG',
      'KeyQ',
      'KeyE',
      'Aim',
      'Fire',
      'KeyR',
      'KeyP',
      'ShiftLeft',
      'KeyV',
      'Digit7',
      'Secondary',
      'KeyZ',
      'ControlLeft',
    ];
    const held = new Set();
    let connected = false;
    const dead = (n) => (Math.abs(n || 0) < 0.16 ? 0 : (Math.sign(n) * (Math.abs(n) - 0.16)) / 0.84);
    return function (dt, d, down, up, look) {
      let pad;
      try {
        pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
      } catch {}
      if (!pad && !connected) return;
      if (!pad) {
        for (const k of held) up(k);
        held.clear();
        connected = false;
        d.stickX = d.stickZ = 0;
        return;
      }
      connected = true;
      d.stickX = dead(pad.axes[0]);
      d.stickZ = -dead(pad.axes[1]);
      look(dead(pad.axes[2]) * dt * 1250, dead(pad.axes[3]) * dt * 975);
      codes.forEach((k, i) => {
        // X is a context-sensitive interact button. Y activates the operator gadget.
        const code = k;
        const pressed = pad.buttons[i]?.pressed;
        if (pressed && !held.has(code)) {
          held.add(code);
          down(code);
        }
        if (!pressed && held.delete(code)) up(code);
      });
    };
  }
  Object.assign(FL, { bindings, controller });
})();
