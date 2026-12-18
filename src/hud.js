'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const icon = (op) =>
    '<svg viewBox="0 0 ' +
    (op.iconSize || 24) +
    ' ' +
    (op.iconSize || 24) +
    '" style="fill:currentColor;stroke:none" aria-hidden="true"><path d="' +
    op.icon +
    '"/></svg>';
  const write = (el, t) => {
    if (el.textContent !== String(t)) el.textContent = t;
  };
  function hud(T, camera) {
    const tags = new Map(),
      icons = new Map(),
      projected = new T.Vector3(),
      feed = [];
    let damage = 0,
      mark = 0,
      flash = '',
      currentOp = -1;
    const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    $('scaleBand').innerHTML = Array.from(
      { length: 25 },
      (_, i) => '<span>' + bearings[i % 8] + '</span>'
    ).join('');
    function start(m) {
      $('scoreTable').hidden = true;
      tags.clear();
      icons.clear();
      feed.length = 0;
      damage = mark = 0;
      currentOp = -1;
      for (const id of ['tags', 'attackers', 'defenders', 'feed']) $(id).replaceChildren();
      for (const a of m.units) {
        const s = document.createElement('div');
        s.innerHTML = icon(a.op);
        s.title = a.name;
        if (a === m.player) s.classList.add('self');
        $(a.side ? 'defenders' : 'attackers').append(s);
        icons.set(a, s);
        if (a.side === m.side && a !== m.player) {
          const el = document.createElement('div');
          el.className = 'tag';
          write(el, a.bot ? a.op.name : a.name);
          $('tags').append(el);
          tags.set(a, el);
        }
      }
    }
    function event(name, data, m) {
      if (name === 'hit') {
        if (data.v === m.player) damage = 0.62;
        if (data.attacker === m.player) {
          mark = 0.25;
          flash = data.v.hp ? '#ffffff' : '#ff5929';
          write($('hitmark'), data.method === 'Headshot' ? '✹' : '×');
        }
      }
      if (name === 'kill') {
        const el = document.createElement('div');
        const who = (a) => {
          const tag = document.createElement('span');
          tag.className = a.side ? 'defend' : 'attack';
          tag.textContent = a === m.player ? 'You' : a.name;
          return tag;
        };
        el.append(who(data.attacker), '  ' + data.method + '  ', who(data.v));
        $('feed').prepend(el);
        feed.push({ el, t: m.elapsed });
      }
    }
    function locate(el, pos, edge = false) {
      projected.set(pos.x, pos.y, pos.z).project(camera);
      const behind = projected.z > 1;
      if (!edge && (behind || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1)) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      const x = behind ? (projected.x > 0 ? 6 : 94) : FL.clamp(50 + projected.x * 50, 6, 94);
      el.style.left = x + '%';
      el.style.top = (behind ? 49 : FL.clamp(50 - projected.y * 50, 21, 76)) + '%';
      el.style.opacity = edge && Math.abs(x - 50) < 7 ? 0.58 : 1;
    }
    function step(m, dt, touch) {
      const a = m.focus,
        p = m.player,
        v = m.view,
        scout = m.watching || m.cameraFeed || m.scout,
        spectate = !p.hp,
        live = !scout && !spectate;
      const target = m.watching ? m.bySlot[m.watching.ownerId] : spectate && !scout && a.hp ? a : null;
      const card = $('watchCard');
      card.hidden = !target;
      if (target) {
        const op = target.op;
        if (card.dataset.id !== String(op.id)) {
          card.dataset.id = String(op.id);
          $('watchSigil').innerHTML = icon(op);
          card.style.setProperty('--accent', op.color);
        }
        write(
          $('watchSide'),
          (m.watching ? 'DRONE FEED' : 'SPECTATING') +
            '   /   ' +
            (target.side ? 'DEFENSE' : 'ATTACK') +
            '   /   R' +
            (m.series?.n || 1)
        );
        write($('watchName'), op.name + '   ·   ' + Math.ceil(target.hp) + ' HP');
        write($('watchKit'), op.weapon + '   /   ' + op.gadget);
        for (const [id, n] of [
          ['Kills', target.kills],
          ['Heads', target.headshots],
          ['Damage', Math.round(target.damageDone)],
          ['Drones', target.drones],
        ])
          write($('watch' + id), n);
      }
      const timer = Math.ceil(m.time);
      const s = m.series;
      if (s) {
        write($('roundNo'), (s.n > 6 ? 'OT ' : 'ROUND ') + s.n);
        write($('aScore'), s.wins[+s.flip]);
        write($('dScore'), s.wins[1 - Number(s.flip)]);
        if (!$('scoreTable').hidden) write($('scoreTable'), FL.board(m));
      } else for (const el of ['aScore', 'dScore', 'roundNo']) write($(el), '');
      $('feedExit').hidden = !m.cameraFeed && !spectate;
      $('scanBtn').hidden = !scout?.fixed;
      $('nextCam').hidden = !scout?.fixed && !m.watching;
      write($('feedExit'), m.cameraFeed ? 'Exit view' : 'Intel');
      $('stash').hidden = !live;
      write(
        $('stash'),
        (a.slot ? '2  /  SIDEARM' : '1  /  PRIMARY') +
          '     B  FLASH ×' +
          a.flashes +
          '     T  CAM ×' +
          a.cams
      );
      $('feedUse').hidden = !m.cameraFeed || !p.rover;
      $('dazzle').style.opacity = a.thermal ? '0' : String(Math.min(0.92, (a.dazzle || 0) * 1.4));
      for (const [actor, el] of icons) el.classList.toggle('dead', !actor.hp);
      for (const [actor, el] of tags) {
        if (actor === a || !actor.hp || scout) el.hidden = true;
        else locate(el, { x: actor.x, y: actor.view.y + 0.38, z: actor.z });
      }
      while (feed.length && (m.elapsed - feed[0].t > 5 || feed.length > 4)) feed.shift().el.remove();
      write(
        $('clock'),
        m.practice ? '∞' : Math.floor(timer / 60) + ':' + String(timer % 60).padStart(2, '0')
      );
      $('clock').style.color = timer <= 15 ? '#ff7458' : 'white';
      write(
        $('phase'),
        {
          range: 'Free roam',
          prep: 'Preparation',
          action: 'Action',
          linked: 'Defuser live',
          end: 'Round over',
        }[m.phase]
      );
      write(
        $('objective'),
        m.practice
          ? 'Practice   /   Unlimited gadgets'
          : m.phase === 'prep'
            ? scout
              ? 'Locate sites A + B'
              : 'Fortify sites A + B'
            : m.planted
              ? m.side
                ? 'Disable the defuser'
                : 'Guard the defuser'
              : m.side
                ? 'Defend A + B'
                : m.dropped
                  ? 'Recover the defuser'
                  : m.carrier === p.id
                    ? 'Plant the defuser at A or B'
                    : 'Escort ' + m.bySlot[m.carrier]?.name
      );
      for (const site of m.sites) {
        const el = $('point' + site.name);
        el.hidden = !m.found || m.practice || (m.planted && site !== m.site);
        if (!el.hidden) {
          locate(el, { ...site, y: 1.43 }, true);
          write(el.querySelector('span'), Math.round(FL.distance(v, site)) + ' m');
        }
      }
      const ping = m.pings[m.side],
        drop = !m.side && m.dropped;
      $('pingMarker').hidden = !drop && (!ping || m.elapsed > ping.until);
      if (!$('pingMarker').hidden) {
        write($('pingMarker'), drop ? '▣' : '◆');
        locate($('pingMarker'), drop || ping, true);
      }
      $('droneTint').hidden = !scout;
      $('droneTint').classList.toggle('jammed', !!scout?.jammed);
      $('gearBox').hidden = $('vitals').hidden = !!scout;
      $('reticle').hidden = !!scout || !!a.reloadTime;
      $('reticle').classList.toggle('ads', a.ads > 0.5);
      $('scoutBar').hidden = m.phase !== 'prep' && !m.cameraFeed;
      write(
        $('scoutBar'),
        m.cameraFeed
          ? scout.jammed
            ? 'Signal lost'
            : scout.fixed
              ? (m.scan ? '3D SCAN   /   Look to orbit   /   X · Live' : 'X · 3D scan') +
                '   /   6 · Cycle   /   7 · Exit'
              : '7 · Exit drone   /   Z · Ping'
          : (scout
              ? scout.jammed
                ? 'Signal lost'
                : m.found
                  ? 'Site located'
                  : touch
                    ? 'Scout drone'
                    : 'Space · Jump'
              : touch
                ? 'Fortify'
                : 'G · Gadget   F · Reinforce') + (touch || m.guest ? '' : '     /     Enter · Skip')
      );
      if ((m.scout || m.cameraFeed)?.destroyed)
        write(
          $('scoutBar'),
          m.watching
            ? 'DRONE DOWN   /   Q E  Cycle allied drones' + (m.cameraFeed ? '   /   7  Exit' : '')
            : 'DRONE DOWN   /   No live feeds' + (m.cameraFeed ? '   /   7  Exit' : '')
        );
      write(
        $('observe'),
        spectate && !scout
          ? scout
            ? 'Team camera'
            : a.hp
              ? touch
                ? 'Switch teammate'
                : 'Q E · Change teammate     7 · Cameras'
              : 'Squad eliminated  /  Defuser live'
          : ''
      );
      for (const k of ['actions', 'aimTouch', 'trigger']) $(k).hidden = !live;
      $('jumpTouch').hidden = live;
      write($('jumpTouch'), scout ? 'Jump' : 'Switch');
      $('skip').hidden = m.phase !== 'prep' || !!m.guest;
      $('stick').hidden = spectate;
      write($('health'), a.hp);
      write($('hpMax'), '/ ' + a.maxHp);
      $('life').firstElementChild.style.width = (100 * a.hp) / a.maxHp + '%';
      $('life').firstElementChild.style.background = a.hp < 40 ? '#ff633b' : a.armored ? '#80ffda' : 'white';
      write(
        $('skillLabel'),
        (touch ? '' : 'U · ') + a.op.power + (a.powerTime ? '  ' + Math.ceil(a.powerTime) + 's' : '')
      );
      write($('ammo'), a.ammo);
      write($('reserve'), '/ ' + a.reserve);
      write($('primary'), a.op.weapon);
      if (currentOp !== a.op.id) {
        currentOp = a.op.id;
        $('symbol').innerHTML = icon(a.op);
        $('symbol').style.color = a.op.color;
      }
      write(
        $('charge'),
        (touch ? '' : 'G  ·  ') + (a.gadgetTime ? a.gadgetTime.toFixed(1) + ' s' : a.charges + ' ×')
      );
      write(
        $('gearName'),
        a.guard
          ? 'Shield · ' + Math.ceil(a.guard) + ' s'
          : a.thermal
            ? 'Optic · ' + Math.ceil(a.thermal) + ' s'
            : a.op.gadget + (touch ? '' : ' · MMB ×' + a.sensors)
      );
      const task = live ? m.interaction(a) : null;
      const barrier = live ? FL.pick(m.layout.solids, a.origin(), a.direction(), 2.15) : null;
      let label = '',
        key = 'F';
      if (live && a.line) {
        key = 'Space';
        label = FL.aligned(a)
          ? 'Detach · Ctrl flip · Q/E peek · C enter'
          : 'Detach · Ctrl flip · Q/E peek · W/S climb · A/D slide';
      } else if (live && FL.edgeFor?.(a)) {
        key = 'Space';
        label = 'Hold to rappel';
      } else if (task) label = task.label;
      else if (barrier?.kind === 'boards') {
        key = 'V';
        label = a.op.id === 0 ? 'Melee · G hammer breach' : 'Melee strike';
      } else if (barrier?.kind === 'drywall' && !m.side) {
        key = 'G';
        label = a.op.gadget;
      } else if (!a.ammo && !a.reloadTime && live) {
        key = 'R';
        label = a.reserve ? 'Reload' : 'No reserve';
      }
      const progress = a.reloadTime ? 1 - a.reloadTime / a.op.reload : a.task ? a.use / a.task.duration : 0;
      $('hint').hidden = !label || !!a.task || !!a.reloadTime;
      write(
        $('hint').querySelector('kbd'),
        touch ? { Space: 'Rope', F: 'Use', V: 'Melee', G: 'Gadget', R: 'Reload' }[key] : key
      );
      write($('hint').querySelector('span'), (task ? 'Hold · ' : '') + label);
      $('interaction').hidden = !a.reloadTime && !a.task;
      write($('interaction').firstElementChild, a.reloadTime ? 'Reloading' : a.task?.label || '');
      $('interaction').querySelector('i').style.width = 100 * progress + '%';
      write(
        $('area'),
        m.layout.estate
          ? a.line
            ? 'Rappel'
            : a.lift >= 3
              ? a.lift > 7 || Math.abs(a.x) > m.layout.w
                ? 'Rooftop'
                : 'Second floor'
              : Math.abs(v.x) < m.layout.w && Math.abs(v.z) < m.layout.d
                ? m.layout.title
                : Math.abs(v.x - m.layout.gx) < 3.6 && Math.abs(v.z - m.layout.gz) < 4.2
                  ? 'Garage'
                  : 'Grounds'
          : FL.zone(v.x, v.z)
      );
      write(
        $('stance'),
        scout
          ? scout.fixed
            ? 'Camera'
            : 'Drone'
          : a.line
            ? a.line.inverted
              ? 'Inverted'
              : 'On rope'
            : a.sprinting
              ? 'Sprint'
              : a.quiet
                ? 'Quiet'
                : a.mode === 'stand'
                  ? 'Standing'
                  : a.mode
      );
      if (touch) {
        write($('proneTouch'), a.line ? 'Flip' : 'Prone');
        write($('crouchTouch'), a.line ? 'Enter' : 'Crouch');
      }
      const heading = ((((-v.yaw * 180) / Math.PI) % 360) + 360) % 360;
      $('scaleBand').style.transform = 'translateX(' + (-720 - heading * 2) + 'px)';
      damage = Math.max(0, damage - dt);
      mark = Math.max(0, mark - dt);
      $('wound').style.opacity = damage * 1.55;
      $('hitmark').style.opacity = mark * 6;
      $('hitmark').style.color = flash;
    }
    return { start, event, step };
  }
  Object.assign(FL, { hud });
})();
