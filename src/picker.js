'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const titles = ['Locations', 'Operators', 'Loadout', 'Ready'];
  const spawns = [
    [
      [-3.8, 10.8, -0.714],
      [-8.1, 11.5, 0],
      [12, 8.55, 0.2],
    ],
    [
      [-0.86, 2.32, 1.11],
      [2.2, -2, Math.PI],
      [5.75, 2.32, -1.3],
    ],
  ];
  const spawnNames = [
    ['South entry', 'West aisle', 'East service'],
    ['West door', 'Control room', 'East door'],
  ];
  const options = [
    'Detect a crossing and ping an opponent.',
    'Restore 34 health to yourself.',
    'Pause nearby enemy gear for eight seconds.',
    'Break soft cover within three metres.',
  ];
  function spawn(u, choice, m) {
    if (!choice) return;
    const [x, z, yaw] = m.layout.estate
      ? m.layout.entries[(u.side ? [5, 6, 7] : [0, 2, 4])[choice - 1]]
      : spawns[u.side][choice - 1];
    u.yaw = yaw;
    const avoid = m.units.filter((a) => a !== u && (a.bot || a.spawned));
    for (let i = 0; i < 65; i++) {
      const theta = i * 2.4,
        r = i === 0 ? 0 : 0.69 + 0.17 * Math.sqrt(i);
      u.x = x + Math.cos(theta) * r;
      u.z = z + Math.sin(theta) * r;
      if (u.canStand(1.83) && avoid.every((a) => FL.distance(u, a) > 0.66)) break;
    }
    u.spawned = true;
    u.step(0);
  }
  function plan() {
    const map = FL.createLayout(+$('arena').value),
      canvas = $('mapPreview'),
      c = canvas.getContext('2d');
    const upstairs = map.estate && state.upstairs;
    $('floorTabs').hidden = !map.estate;
    $('floorTabs').replaceChildren(
      ...['1F', '2F'].map((title, j) =>
        btn(
          title,
          () => {
            state.upstairs = !!j;
            plan();
          },
          !!j === !!upstairs
        )
      )
    );
    $('keyLower').hidden = !!upstairs;
    $('keyUpper').hidden = !upstairs;
    c.fillStyle = '#121e27';
    c.fillRect(0, 0, 960, 780);
    c.save();
    c.translate(480, 390);
    const scale = upstairs ? Math.min(418 / map.w, 306 / map.d) : map.estate ? 16 : 27,
      xx = upstairs ? map.w : map.estate ? 28 : 16,
      zz = upstairs ? map.d : map.estate ? 22 : 13;
    c.scale(scale, scale);
    c.fillStyle = '#233643';
    c.fillRect(-xx, -zz, xx * 2, zz * 2);
    for (let i = -xx; i <= xx; i++) {
      c.fillStyle = '#ffffff0c';
      c.fillRect(i, -zz, 0.027, zz * 2);
      c.fillRect(-xx, i, 2 * xx, 0.027);
    }
    for (const b of map.solids) {
      if (
        upstairs ? b.y0 >= 6.03 || b.y1 <= 4.21 || b.style === 'plinth' : b.y0 >= 1.83 || b.kind === 'lintel'
      )
        continue;
      c.fillStyle = { case: '#556873', drywall: '#ffca5b', boards: '#d67f56' }[b.kind] || '#a6b7c3';
      if (upstairs && b.style === 'sash') c.fillStyle = '#5bffe2';
      if (b.style === 'rail' || b.kind === 'step' || b.style === 'spindle' || b.style === 'curb') continue;
      c.fillRect(b.x0, b.z0, Math.max(0.22, b.w), Math.max(0.22, b.d));
    }
    if (map.estate) {
      c.fillStyle = '#142132';
      c.fillRect(-2.53, -4.18, 2.06, upstairs ? 5.52 : 7.56);
      c.fillStyle = '#82abc7';
      for (let z = -4; z < (upstairs ? 1.34 : 3.38); z += 0.4) c.fillRect(-2.41, z, 1.82, 0.095);
      if (upstairs) {
        c.lineWidth = 0.093;
        c.strokeStyle = '#ffbf53';
        c.setLineDash([0.26, 0.105]);
        c.strokeRect(map.hx - 1.38, map.hz - 1.21, 2.76, 2.42);
        c.fillStyle = '#ffbf5326';
        c.fillRect(map.hx - 1.38, map.hz - 1.21, 2.76, 2.42);
      }
    }
    c.restore();
    c.textAlign = 'center';
    c.font = '25px Plex';
    for (const [name, x, z] of upstairs
      ? [
          ['NORTH', 0, -map.d - 0.79],
          ['SOUTH', 0, map.d + 1.34],
        ]
      : map.estate
        ? [
            ['SOUTH', 0, 21],
            ['GARAGE', map.gx, map.gz],

            ['NORTH', 0, -20],
          ]
        : [
            ['SOUTH ENTRY', 0, 12.4],
            ['SERVICE', 13, 1],
            ['WEST', -13, 1],
            ['NORTH', 0, -11.6],
          ]) {
      c.fillStyle = '#a2afba';
      c.fillText(name, 480 + x * scale, 390 + z * scale);
    }
    if (upstairs) return;
    function dot(x, z, label, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(480 + x * scale, 390 + z * scale, 23, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0c1822';
      c.font = '700 28px Barlow';
      c.fillText(label, 480 + x * scale, 399 + z * scale);
    }
    dot(map.siteA?.x ?? 1.45, map.siteA?.z ?? -0.68, 'A', '#ffbf53');
    dot(map.siteB.x, map.siteB.z, 'B', '#ffbf53');
    const side = FL.roster[state.id].side,
      [x, z] = map.estate
        ? map.entries[(side ? [5, 6, 7] : [0, 2, 4])[state.spawn - 1]]
        : spawns[side][state.spawn - 1];
    dot(x, z, 'S', '#5bffe2');
  }
  let state;
  const btn = (label, fn, active) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    b.classList.toggle('selected', active);
    b.setAttribute('aria-pressed', String(active));
    return b;
  };
  function setup({ pick, commit }) {
    $('arena').replaceChildren(...FL.maps.map((title, i) => new Option(title, i)));
    $('arena').value = '24';
    const ui = $('selection'),
      tabs = [...ui.querySelectorAll('.stepTabs button')];
    const label = () => ($('arena').disabled ? 'Join room' : state.online ? 'Create room' : 'Deploy');
    const name = () => $('arena').options[$('arena').selectedIndex].text;
    function info(op) {
      const kit = FL.equipped(op, FL.chosenKit());
      ui.dataset.preview = op.id;
      $('inspectPanel').hidden = state.step !== 2;
      if (state.step === 2) {
        const secondary = !!ui.dataset.backup;
        const weapon = secondary ? FL.sidearms(op.id)[+$('backupKit').value] : kit;
        $('inspectToggle').replaceChildren(
          ...['Primary', 'Sidearm'].map((label, i) =>
            btn(
              label,
              () => {
                ui.dataset.backup = i ? '1' : '';
                info(op);
              },
              !!i === secondary
            )
          )
        );
        $('inspectType').textContent =
          (weapon.signature ? '★ ' + op.name + ' signature  /  ' : op.name + '  /  ') + weapon.type;
        $('inspectName').textContent = weapon.weapon;
        $('inspectStats').replaceChildren(
          ...[
            ['Damage', (weapon.pellets > 1 ? weapon.pellets + '×' : '') + weapon.damage],
            ['Magazine', weapon.mag],
            ['RPM', Math.round(60 / weapon.interval)],
            ['Reload', weapon.reload + 's'],
          ].map(([key, n]) => {
            const cell = document.createElement('div'),
              value = document.createElement('strong');
            cell.textContent = key;
            value.textContent = n;
            cell.append(value);
            return cell;
          })
        );
      }
      ui.dataset.spare = +$('backupKit').value ? '1' : '';
      $('kitTray').hidden = state.step !== 1;
      $('trayPrimary').textContent = kit.weapon;
      $('trayBackup').textContent = FL.sidearms(op.id)[+$('backupKit').value].weapon;
      $('trayGadget').textContent = op.gadget;
      for (const id of ['trayPrimary', 'trayBackup', 'trayGadget']) $(id).title = $(id).textContent;
      $('role').textContent =
        op.charges + ' uses   /   ' + (state.used.includes(op.id) ? 'Taken' : 'G · Gadget');
      $('gadgetName').textContent = op.gadget;
      $('description').textContent = op.description;
      $('abilityName').textContent = op.power;
      $('abilityNote').textContent = op.effect;
      $('weapon').textContent = kit.weapon;
      $('capacity').textContent =
        kit.type +
        ' · ' +
        kit.mag +
        ' rds · ' +
        Math.round(60 / kit.interval) +
        ' RPM · ' +
        kit.reload +
        's reload';
      $('teamName').textContent = op.side ? 'Defender' : 'Attacker';
      $('callSign').textContent = op.name;
    }
    function drawCards() {
      const cards = $('cards'),
        op = FL.roster[state.id],
        text = $('findOp').value.toLowerCase();
      cards.replaceChildren();
      const filtered = FL.roster.filter(
        (a) =>
          a.side === op.side &&
          (a.name + ' ' + a.gadget + ' ' + a.power + ' ' + FL.sidearms(a.id)[0].weapon)
            .toLowerCase()
            .includes(text)
      );
      $('opCount').textContent = filtered.length + ' operators';
      for (const a of filtered) {
        const taken = state.used.includes(a.id);
        const b = btn('', () => pick(a.id), op === a);
        b.disabled = taken;
        b.style.setProperty('--tone', a.color);
        b.title = a.name + ' · ' + a.gadget + ' · ' + FL.sidearms(a.id)[0].weapon + (taken ? ' · Taken' : '');
        b.setAttribute('aria-label', b.title);
        b.innerHTML =
          '<svg viewBox="0 0 ' +
          (a.iconSize || 24) +
          ' ' +
          (a.iconSize || 24) +
          '" aria-hidden="true"><path d="' +
          a.icon +
          '"/></svg><span>' +
          (taken ? 'Taken' : a.name) +
          '</span>';
        b.onmouseenter = () => info(a);
        b.onmouseleave = () => info(FL.roster[state.id]);
        b.onfocus = () => info(a);
        b.onblur = () => info(FL.roster[state.id]);
        cards.append(b);
      }
      if (!filtered.length) cards.textContent = 'No matches';
    }
    function draw() {
      const op = FL.roster[state.id],
        side = op.side,
        step = state.step;
      ui.dataset.step = step;
      ui.style.setProperty('--side', side ? '#69d6ff' : '#ff834b');
      tabs.forEach((b, i) => b.classList.toggle('selected', step === i));
      ['locations', 'opSelection', 'kitGrid', 'brief'].forEach((id, i) => ($(id).hidden = step !== i));
      $('planPreview').hidden = step !== 0;
      $('profile').hidden = step === 0;
      for (const b of ui.querySelectorAll('[data-side]')) {
        b.classList.toggle('selected', side === +b.dataset.side);
        b.disabled = state.sizes[+b.dataset.side] >= 5;
        b.textContent =
          (+b.dataset.side ? 'Defend' : 'Attack') +
          (state.online ? '  ' + state.sizes[+b.dataset.side] + '/5' : '');
        b.onclick = () => {
          const next = FL.roster.find((a) => a.side === +b.dataset.side && !state.used.includes(a.id));
          $('findOp').value = '';
          pick(next.id);
        };
      }
      const scroll = $('mapButtons').scrollTop;
      $('mapButtons').replaceChildren(
        ...FL.maps.map((_, k) => {
          const i = (k + 24) % FL.maps.length,
            title = FL.maps[i];
          const b = btn(
            title,
            () => {
              $('arena').value = String(i);
              if (i < 24) state.upstairs = false;
              draw();
            },
            i === +$('arena').value
          );
          b.disabled = $('arena').disabled;
          return b;
        })
      );
      $('mapButtons').scrollTop = scroll;
      if (step === 0 && $('arena').disabled)
        $('mapButtons').querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
      $('startPoints').replaceChildren(
        ...spawnNames[side].map((title, i) =>
          btn(
            title,
            () => {
              state.spawn = i + 1;
              draw();
            },
            state.spawn === i + 1
          )
        )
      );
      $('mapNote').textContent = $('arena').disabled
        ? 'The host selected this map. Choose a team and starting position.'
        : FL.venues[+$('arena').value][1];
      if (step === 0) plan();
      if (step === 1) {
        const top = $('cards').scrollTop;
        drawCards();
        $('cards').scrollTop = top;
      }
      if (step === 2) {
        $('gunChoices').replaceChildren(
          ...[...$('primaryKit').options].map((v, i) => {
            const gun = FL.equipped(op, FL.primaryCode(i));
            const b = btn(
              i ? gun.weapon : 'Signature · ' + gun.weapon,
              () => {
                ui.dataset.backup = '';
                $('primaryKit').value = i;
                draw();
              },
              i === +$('primaryKit').value
            );
            b.append(
              Object.assign(document.createElement('small'), {
                textContent:
                  gun.mag + ' RDS · ' + (gun.pellets > 1 ? gun.pellets + '×' : '') + gun.damage + ' DMG',
              })
            );
            return b;
          })
        );
        const last = $('backupKit').value || 0;
        $('backupKit').replaceChildren(
          ...FL.sidearms(op.id).map(
            (g, i) => new Option((g.signature ? '★ ' : '') + g.weapon + ' · ' + g.type, i)
          )
        );
        $('backupKit').value = last;
        const gun = FL.sidearms(op.id)[last];
        $('backupNote').textContent =
          (gun.signature ? op.name + ' signature   /   ' : '') +
          gun.mag +
          ' rounds   /   ' +
          (gun.pellets > 1 ? gun.pellets + ' × ' : '') +
          gun.damage +
          ' damage   /   ' +
          gun.reload +
          ' s reload';
        $('kitNote').textContent = 'Middle mouse  /  ' + options[+$('utilityKit').value];
      }
      info(op);
      $('briefRows').replaceChildren();
      for (const [key, value] of [
        ['Match', state.online ? 'Friends only' : 'Solo vs bots'],
        ['Map', name()],
        ['Entry', spawnNames[side][state.spawn - 1]],
        ['Operator', op.name],
        ['Primary', $('weapon').textContent],
        ['Secondary', FL.sidearms(op.id)[+$('backupKit').value].weapon],
        ['Optic', $('opticKit').selectedOptions[0].text],
        ['Utility', $('utilityKit').selectedOptions[0].text],
      ]) {
        const row = document.createElement('div');
        row.textContent = key;
        row.append(Object.assign(document.createElement('span'), { textContent: value }));
        $('briefRows').append(row);
      }
      if (!state.online) ui.querySelector('.pickTitle span').textContent = name() + '  /  Bomb';
      const sizes = state.sizes.slice();
      sizes[side]++;
      $('prepTeams').textContent = state.online
        ? 'Private room   /   ' + sizes.join(' v ')
        : 'Solo   /   5 v 5';
      $('selectionStatus').textContent = name() + '  /  ' + op.name + '  /  ' + (step + 1) + ' of 4';
      ui.querySelector('#ready span').textContent = step === 3 ? label() : 'Next · ' + titles[step + 1];
    }
    tabs.forEach(
      (b, i) =>
        (b.onclick = () => {
          state.step = i;
          draw();
        })
    );
    $('findOp').oninput = drawCards;
    $('backupKit').onchange = () => {
      ui.dataset.backup = '1';
      draw();
    };
    $('opticKit').onchange = $('utilityKit').onchange = () => {
      ui.dataset.backup = '';
      draw();
    };
    $('ready').onclick = () => {
      if (state.step < 3) {
        state.step++;
        draw();
      } else commit();
    };
    return function select(id, begin, online, room) {
      if (begin) {
        ui.dataset.backup = '';
        state = { id, step: 0, spawn: 1, online, used: room?.used || [], sizes: room?.sizes || [0, 0] };
        $('findOp').value = '';
        $('arena').disabled = !!room;
      }
      const op = FL.roster[id];
      if (state.used.includes(id) || state.sizes[op.side] >= 5) {
        id =
          FL.roster.find((a) => a.side === op.side && !state.used.includes(a.id) && state.sizes[a.side] < 5)
            ?.id ?? state.id;
      }
      state.id = id;
      draw();
      return id;
    };
  }
  Object.assign(FL, { setupPicker: setup, spawnChoice: () => state?.spawn || 0, placeSpawn: spawn });
})();
