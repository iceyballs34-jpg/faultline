'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const liveURL = 'https://iceyballs34-jpg.github.io/faultline/';
  const pages = location.href.startsWith(liveURL);
  const hosted = pages || !!document.querySelector('meta[name="faultline-relay"]');
  const direct = FL.directTransport();
  const directCode = (c) => /^D0[A-Z2-9]{6}$/.test(c);
  const endpoint = pages ? 'https://faultline-killhouse.husheddock2.chatgpt.site/api/room' : '/api/room';
  let preferAlternate = false;
  async function request(payload, keepalive = false) {
    if (
      (payload.action === 'create' ? payload.direct : directCode(payload.code)) &&
      ['create', 'poll', 'join', 'peek', 'input', 'state', 'start', 'leave'].includes(payload.action)
    )
      return direct(payload);
    const alternate = preferAlternate;
    try {
      return await send(payload, keepalive, alternate);
    } catch (e) {
      if (e.status || !pages || keepalive) throw e;
      try {
        const response = await send(payload, keepalive, !alternate);
        preferAlternate = !alternate;
        return response;
      } catch (retry) {
        if (retry.status) throw retry;
        throw Object.assign(
          Error(
            (retry.name === 'AbortError'
              ? 'The room service timed out.'
              : 'The room service did not return a response.') + ' Retry or choose Host direct room.'
          ),
          { connection: true }
        );
      }
    }
  }
  async function send(payload, keepalive = false, alternate = false) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), ['input', 'state'].includes(payload.action) ? 2800 : 4800);
    try {
      const res = await fetch(alternate ? endpoint.replace('/api/room', '/rooms') : endpoint, {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'strict-origin-when-cross-origin',
        mode: 'cors',
        headers: { 'Content-Type': pages ? 'text/plain;charset=UTF-8' : 'application/json' },
        body: JSON.stringify(payload, (_, v) =>
          typeof v === 'number' && Math.abs(v) < 1e5 ? Math.round(v * 10000) / 10000 : v
        ),
        cache: 'no-store',
        keepalive,
        signal: abort.signal,
      });
      if (!res.headers.get('content-type')?.includes('application/json'))
        throw Error('Unexpected room service response');
      const data = await res.json();
      if (!res.ok) throw Object.assign(Error(data.error || 'Connection lost'), { status: res.status });
      return data;
    } finally {
      clearTimeout(timer);
    }
  }
  function node(tag, text, fn) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (fn) el.onclick = fn;
    return el;
  }
  function lobby({ choose, enter, quit, current, notice, enable, advanceHost }) {
    const panel = $('rooms');
    let hostingDirect = false,
      retryOp = null,
      session = null,
      intent = null,
      page = 'roomHome',
      profile = null,
      book = null,
      busy = false,
      attempt = 0,
      joining = false;
    const cache = 'faultline.profile.v1';
    try {
      profile = JSON.parse(localStorage.getItem(cache));
    } catch {}
    const message = (text) => ($('roomMessage').textContent = text);
    function pageTo(next) {
      page = next;
      for (const id of ['roomHome', 'lobby', 'social']) $(id).hidden = id !== page;
      $('roomTitle').textContent = { roomHome: 'Online rooms', lobby: 'Match lobby', social: 'Friends' }[
        page
      ];
      $('roomClose').hidden = page === 'lobby';
      message('');
      if (!panel.open) panel.showModal();
      panel.scrollTop = 0;
    }
    function open() {
      if (!hosted) {
        location.assign(liveURL);
        return;
      }
      pageTo('roomHome');
    }
    function close() {
      if (session) {
        pageTo('lobby');
        return;
      }
      panel.close();
    }
    panel.oncancel = (e) => {
      e.preventDefault();
      close();
    };
    $('roomClose').onclick = close;
    $('roomBack').onclick = () => pageTo(session ? 'lobby' : 'roomHome');
    async function select(code = '') {
      enable();
      let suggested, info;
      $('arena').disabled = !!code;
      if (code) {
        try {
          info = await request({ action: 'peek', code });
          if (info.sizes.every((n) => n === 5)) return message('Room is full.');
          if (!panel.open || session) return;
          $('arena').value = info.arena;
          suggested = info.sizes[0] > info.sizes[1] ? 3 : 0;
        } catch (e) {
          message(e.message || 'Could not reach the lobby.');
          return;
        }
      }
      panel.close();
      if (code) hostingDirect = false;
      intent = code ? 'join' : 'create';
      $('roomInput').value = code;
      document.querySelector('#ready span').textContent = code ? 'Join room' : 'Create room';
      document.querySelector('.pickTitle span').textContent = code ? 'Room  /  ' + code : 'Online  /  Host';
      choose(suggested, info);
    }
    $('joinForm').onsubmit = (e) => {
      e.preventDefault();
      const code = $('roomInput').value.trim().toUpperCase();
      if (!directCode(code) && !/^[A-Z2-9]{8}$/.test(code))
        return message('Enter your eight-character room code.');
      select(code);
    };
    $('createRoom').onclick = () => {
      hostingDirect = false;
      select();
    };
    $('directCreate').onclick = () => {
      hostingDirect = true;
      if (retryOp !== null) {
        intent = 'create';
        join(retryOp);
      } else select();
    };
    $('retryKit').onclick = () => {
      if (retryOp !== null) {
        intent = 'create';
        join(retryOp);
      }
    };
    function clearRetry() {
      retryOp = null;
      $('retryKit').hidden = true;
      $('directCreate').textContent = 'Host direct room';
    }
    panel.addEventListener('close', () => {
      if (!joining) clearRetry();
    });
    async function copy(value) {
      try {
        await navigator.clipboard.writeText(value);
        message('Copied to clipboard.');
      } catch {
        message('Select and copy this code manually.');
      }
    }
    $('copyRoom').onclick = () =>
      session && copy((pages ? liveURL : location.origin + '/') + '#room=' + session.code);
    $('copyFriend').onclick = () => profile && copy(profile.tag);
    function displayPeople() {
      if (!book) return;
      const list = $('people');
      list.replaceChildren();
      const section = (heading) => list.append(node('h3', heading));
      function row(tag, items) {
        const div = node('div', '');
        div.className = 'friendLine';
        div.append(node('span', tag));
        for (const [label, fn] of items) div.append(node('button', label, fn));
        list.append(div);
      }
      if (book.invites.length && !session) {
        section('Match invites');
        for (const v of book.invites)
          row(v.sender, [
            ['Join', () => select(v.code)],
            ['Decline', () => social('dismiss', v.sender)],
          ]);
      }
      for (const status of ['pending', 'friend', 'sent']) {
        const group = book.people.filter((x) => x.status === status);
        if (!group.length) continue;
        section({ pending: 'Requests', friend: 'Friends', sent: 'Sent requests' }[status]);
        for (const f of group) {
          const options = [];
          if (status === 'pending') options.push(['Accept', () => social('accept', f.tag)]);
          if (status === 'friend' && session?.host) options.push(['Invite', () => social('invite', f.tag)]);
          options.push([
            status === 'friend' ? 'Remove' : status === 'sent' ? 'Cancel' : 'Decline',
            () => social('remove', f.tag),
          ]);
          row(f.tag, options);
        }
      }
      if (!list.children.length) list.append(node('p', 'Share your friend code or add a friend above.'));
      else if (!session && book.people.some((f) => f.status === 'friend'))
        list.append(node('p', 'Create a match room to invite your friends.'));
    }
    async function social(action = 'friends', other = '') {
      if (busy && action === 'friends') return;
      if (busy) {
        setTimeout(() => social(action, other), 300);
        return;
      }
      busy = true;
      try {
        if (!profile) {
          profile = await request({ action: 'register' });
          try {
            localStorage.setItem(cache, JSON.stringify(profile));
          } catch {
            message('Storage is off. Your code will last for this tab only.');
          }
        }
        $('friendCode').textContent = profile.tag;
        const result = await request({
          action,
          secret: profile.secret,
          other,
          code: session?.code,
          token: session?.token,
        });
        const count = result.invites.length + result.people.filter((p) => p.status === 'pending').length;
        for (const badge of document.querySelectorAll('.alerts')) badge.textContent = count || '';
        const changed = JSON.stringify(book) !== JSON.stringify(result);
        book = result;
        if (changed || action !== 'friends') displayPeople();
        if (action === 'add') $('friendInput').value = '';
        if (action !== 'friends')
          message(
            { invite: 'Lobby invite sent.', add: 'Request sent.', accept: 'Friend added.' }[action] ||
              'Updated.'
          );
      } catch (e) {
        if (e.status === 401) {
          profile = null;
          try {
            localStorage.removeItem(cache);
          } catch {}
        }
        if (page === 'social') message(e.status ? e.message : 'Could not reach friends. Retry in a moment.');
      } finally {
        busy = false;
      }
    }
    $('addForm').onsubmit = (e) => {
      e.preventDefault();
      let code = $('friendInput').value.toUpperCase().trim();
      if (code.length === 6) code = 'FAULT-' + code;
      social('add', code);
    };
    for (const btn of document.querySelectorAll('.socialButton'))
      btn.onclick = () => {
        if (!hosted) return location.assign(liveURL + '#friends');
        pageTo('social');
        displayPeople();
        social();
      };
    function pollFriends() {
      if (hosted && profile && !current() && !document.hidden) social();
    }
    setInterval(pollFriends, 5500);
    function lineup(s, r) {
      $('roomCode').textContent = s.code;
      $('startRoom').hidden = !s.host;
      $('inviteFriends').hidden = !s.host || directCode(s.code);
      const a = r.roster.slice(0, 5).filter((v) => v !== null).length,
        d = r.roster.slice(5).filter((v) => v !== null).length;
      $('startRoom').disabled = s.start || !a || !d;
      $('startRoom').textContent = a && d ? 'Start ' + a + 'v' + d : 'Waiting for opponent';
      $('roomHint').textContent = s.host
        ? 'Keep this tab active while hosting. Starting locks the teams.'
        : 'Waiting for the host to start the round.';
      $('occupancy').textContent =
        (directCode(s.code) ? 'Direct · ' : '') + FL.maps[r.arena] + ' · ' + a + 'v' + d;
      const teams = [$('redTeam'), $('blueTeam')];
      teams.forEach((t) => t.replaceChildren());
      r.roster.forEach((role, i) => {
        const row = node('section', role === null ? 'Open' : FL.roster[role].name);
        if (role === null) row.className = 'vacant';
        else row.append(node('small', i === s.slot ? 'You' : r.host === i ? 'Host' : 'P' + (i + 1)));
        teams[+(i >= 5)].append(row);
      });
    }
    function leave() {
      const s = session;
      attempt++;
      session = null;
      intent = null;
      joining = false;
      $('arena').disabled = false;
      $('ready').disabled = false;
      $('startRoom').disabled = false;
      if (panel.open) panel.close();
      document.querySelector('#ready span').textContent = 'Deploy';
      document.querySelector('.pickTitle span').textContent = 'Faultline  /  Bomb';
      if (s) {
        clearTimeout(s.timer);
        const final = current();
        if (s.host && final?.phase === 'end' && !s.done) {
          request({ ...s.auth, action: 'state', seq: ++s.seq, data: final.snapshot() }, true).catch(() => {});
        } else request({ ...s.auth, action: 'leave' }, true).catch(() => {});
      }
    }
    $('leaveRoom').onclick = () => quit();
    window.addEventListener('pagehide', () => {
      if (session) leave();
    });
    $('startRoom').onclick = () => {
      const s = session;
      if (!s?.host || s.start) return;
      enable();
      s.start = true;
      $('startRoom').disabled = true;
      if (!s.inflight) {
        clearTimeout(s.timer);
        exchange(s);
      }
    };
    async function join(op) {
      if (joining || session) return;
      joining = true;
      const ticket = ++attempt;
      $('ready').disabled = true;
      enable();
      try {
        const data = await request({
          action: intent,
          direct: hostingDirect && intent === 'create',
          code: $('roomInput').value,
          op,
          kit: FL.chosenKit(),
          entry: FL.spawnChoice(),
          arena: +$('arena').value,
        });
        if (ticket !== attempt) {
          request({ ...data, action: 'leave' }).catch(() => {});
          return;
        }
        clearRetry();
        session = {
          ...data,
          auth: { code: data.code, token: data.token },
          seq: 0,
          failures: 0,
          start: false,
          last: performance.now(),
        };
        $('selection').hidden = true;
        $('menu').hidden = false;
        pageTo('lobby');
        $('roomCode').textContent = session.code;
        $('redTeam').replaceChildren();
        $('blueTeam').replaceChildren();
        $('occupancy').textContent = 'Connecting';
        $('startRoom').disabled = true;
        $('roomHint').textContent = '';
        $('startRoom').hidden = $('inviteFriends').hidden = !session.host;
        exchange(session);
      } catch (e) {
        if (ticket !== attempt) return;
        if (e.status === 409 && intent === 'join') {
          const code = $('roomInput').value;
          quit();
          open();
          $('roomInput').value = code;
          message(e.message);
          return;
        }
        const wasCreate = intent === 'create';
        quit();
        open();
        if (wasCreate) {
          retryOp = op;
          $('retryKit').hidden = false;
          $('directCreate').textContent = 'Host direct with my loadout';
          hostingDirect = false;
        }
        message(e.message || 'Room creation failed. Please retry.');
        $('roomMessage').scrollIntoView?.({ block: 'nearest' });
      } finally {
        if (ticket === attempt) {
          joining = false;
          $('arena').disabled = false;
          $('ready').disabled = false;
        }
      }
    }
    async function exchange(s) {
      if (s !== session || s.inflight || s.done) return;
      s.inflight = true;
      const now = performance.now(),
        m = current();
      const action = m ? (s.host ? 'state' : 'input') : s.start ? 'start' : 'poll';
      const packet = { ...s.auth, action, seq: ++s.seq };
      if (m && s.host) advanceHost(m);
      if (m) packet.data = s.host ? m.snapshot() : m.controls();
      let delay = 850;
      try {
        const r = await request(packet);
        if (s !== session) return;
        const ping = Math.round(performance.now() - now);
        if (m?.pendingPing && packet.data.ping === m.pendingPing) m.pendingPing = null;
        s.failures = 0;
        s.last = performance.now();
        if (r.stage === 'lobby') {
          lineup(s, r);
          if (s.start) delay = 0;
        } else {
          delay = Math.max(0, (directCode(s.code) ? 42 : 74) - ping);
          const series = r.state?.series;
          if (!m || (!s.host && series && series.n > m.series.n)) {
            if (!s.host && !r.state) {
              delay = 100;
              return;
            }
            panel.close();
            enter(r, s.slot, series);
          }
          const match = current();
          if (!match) return;
          match.pingMs = ping;
          if (s.host && match === m) {
            const inputs = [];
            for (const [key, seq, age, data] of r.inputs) {
              if (age > 12000 && !match.absent.includes(key)) match.absent.push(key);
              if (data?.round === match.series.n && Number.isInteger(data.next))
                match.nextPicks[key] = data.next;
              if (!data || data.round === match.series.n || age > 12000)
                inputs.push([FL.seat(key, match.series.flip), seq, age, data]);
            }
            match.receive(inputs);
          } else if (r.state) match.sync(r.state, r.seq, Math.min(0.28, 0.075 + ping / 1000));
          if (r.stage === 'done') s.done = true;
        }
      } catch (e) {
        if (s !== session) return;
        if (action === 'start' && e.status === 409) {
          s.start = false;
          message(e.message);
          return;
        }
        if (
          (e.status && e.status < 500 && e.status !== 429) ||
          performance.now() - s.last > 16500 ||
          e.message.includes('seat went offline')
        ) {
          const reason =
            e.status || e.message.includes('seat went offline')
              ? e.message
              : 'Connection lost. Create or join a new room.';
          quit();
          open();
          message(reason);
          return;
        }
        delay = Math.min(2000, 250 * ++s.failures);
        if (m) notice('Reconnecting…');
        else message('Reconnecting…');
      } finally {
        s.inflight = false;
        if (s === session && !s.done) s.timer = setTimeout(() => exchange(s), delay);
      }
    }
    function init() {
      pollFriends();
      const code = /^#room=(D0[A-Z2-9]{6}|[A-Z2-9]{8})$/i.exec(location.hash)?.[1];
      if (hosted && code) {
        open();
        $('roomInput').value = code.toUpperCase();
        $('joinForm').querySelector('button').focus();
      }
      if (hosted && location.hash === '#friends') $('socialNav').click();
    }
    return {
      open,
      join,
      leave,
      init,
      get choosing() {
        return !!intent;
      },
    };
  }
  FL.lobby = lobby;
})();
