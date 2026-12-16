'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const icon = (op) =>
    '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none" aria-hidden="true"><path fill-rule="evenodd" d="' +
    op.icon +
    '"/></svg>';
  const write = (el, t) => {
    if (el.textContent !== String(t)) el.textContent = t;
  };
  function choose(index, onPick) {
    const op = FL.roster[index],
      sel = $('selection');
    sel.style.setProperty('--side', op.side ? '#6cdcff' : '#ff7338');
    document.querySelectorAll('[data-side]').forEach((b) => {
      b.classList.toggle('selected', +b.dataset.side === op.side);
      b.onclick = () => onPick(+b.dataset.side * 3);
    });
    $('cards').replaceChildren();
    for (const candidate of FL.roster.filter((o) => o.side === op.side)) {
      const el = document.createElement('button');
      el.innerHTML = icon(candidate) + candidate.name;
      el.onclick = () => onPick(candidate.id);
      el.classList.toggle('selected', op === candidate);
      el.style.setProperty('--tone', candidate.color);
      $('cards').append(el);
    }
    write($('role'), op.charges + (op.charges === 1 ? ' use' : ' uses') + '   /   Unique gadget');
    write($('gadgetName'), op.gadget);
    write($('description'), op.description);
    write($('weapon'), op.weapon);
    write($('capacity'), op.mag + ' rounds  ·  ' + op.damage + ' damage');
    write($('callSign'), op.name);
    write($('teamName'), op.side ? 'Defender' : 'Attacker');
  }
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
        if (a.side === m.side && a.bot) {
          const el = document.createElement('div');
          el.className = 'tag';
          write(el, a.op.name);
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
        const who = (a) =>
          '<span class="' + (a.side ? 'defend' : 'attack') + '">' + (a.bot ? a.name : 'You') + '</span>';
        el.innerHTML = who(data.attacker) + ' &nbsp; ' + data.method + ' &nbsp; ' + who(data.v);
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
        scout = m.scout,
        spectate = !p.hp,
        live = !scout && !spectate;
      const timer = Math.ceil(m.time);
      for (const [actor, el] of icons) el.classList.toggle('dead', !actor.hp);
      for (const [actor, el] of tags) {
        if (actor === a || !actor.hp || scout) el.hidden = true;
        else locate(el, { x: actor.x, y: actor.eye + 0.38, z: actor.z });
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
              ? 'Locate site A  ·  Unit 01'
              : 'Fortify site A  ·  Unit 01'
            : m.planted
              ? m.side
                ? 'Disable the defuser'
                : 'Guard the defuser'
              : m.side
                ? 'Defend site A'
                : 'Plant the defuser at A'
      );
      $('pointA').hidden = !m.found || m.practice;
      if (!$('pointA').hidden) {
        locate($('pointA'), { ...m.site, y: 1.43 }, true);
        write($('pointA').querySelector('span'), Math.round(FL.distance(v, m.site)) + ' m');
      }
      $('droneTint').hidden = !scout;
      $('droneTint').classList.toggle('jammed', !!scout?.jammed);
      $('gearBox').hidden = $('vitals').hidden = !!scout;
      $('reticle').hidden = !!scout || !!a.reloadTime;
      $('reticle').classList.toggle('ads', a.ads > 0.5);
      $('scoutBar').hidden = m.phase !== 'prep';
      write(
        $('scoutBar'),
        (scout
          ? scout.jammed
            ? 'Signal lost'
            : m.found
              ? 'Site located'
              : touch
                ? 'Scout drone'
                : 'Space · Jump'
          : touch
            ? 'Fortify'
            : 'G · Gadget   F · Reinforce') + (touch ? '' : '     /     Enter · Skip')
      );
      write(
        $('observe'),
        spectate
          ? a.hp
            ? 'Spectating  ' + a.name + (touch ? '' : '   /   Space · Switch')
            : 'Squad eliminated  /  Defuser live'
          : ''
      );
      for (const k of ['actions', 'aimTouch', 'trigger']) $(k).hidden = !live;
      $('jumpTouch').hidden = live;
      write($('jumpTouch'), scout ? 'Jump' : 'Switch');
      $('skip').hidden = m.phase !== 'prep';
      $('stick').hidden = spectate;
      write($('health'), a.hp);
      write($('hpMax'), '/ ' + a.maxHp);
      $('life').firstElementChild.style.width = (100 * a.hp) / a.maxHp + '%';
      $('life').firstElementChild.style.background = a.hp < 40 ? '#ff633b' : a.armored ? '#80ffda' : 'white';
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
      write($('gearName'), a.op.gadget);
      const task = live ? m.interaction(a) : null;
      const barrier = live ? FL.pick(m.layout.solids, a.origin(), a.direction(), 2.15) : null;
      let label = '',
        key = 'F';
      if (task) label = task.label;
      else if (barrier?.kind === 'boards') {
        key = 'V';
        label = 'Break barricade';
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
        touch ? { F: 'Use', V: 'Break', G: 'Gadget', R: 'Reload' }[key] : key
      );
      write($('hint').querySelector('span'), (task ? 'Hold · ' : '') + label);
      $('interaction').hidden = !a.reloadTime && !a.task;
      write($('interaction').firstElementChild, a.reloadTime ? 'Reloading' : a.task?.label || '');
      $('interaction').querySelector('i').style.width = 100 * progress + '%';
      write($('area'), FL.zone(v.x, v.z));
      write($('stance'), scout ? 'Drone' : a.sprinting ? 'Sprint' : a.mode === 'stand' ? 'Standing' : a.mode);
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
  Object.assign(FL, { choose, hud });
})();
