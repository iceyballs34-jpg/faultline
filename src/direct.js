'use strict';
(() => {
  const tag = 'faultline-v3-',
    alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bad = (message, status = 409) => Object.assign(Error(message), { status });
  const valid = (x, max) => Number.isInteger(x) && x >= 0 && x < max;
  // The host owns the roster and simulation. A guest is bound to its DataConnection.
  function directRoom(code, p) {
    let stage = 'lobby',
      frame = null,
      tick = 0;
    const members = new Map(),
      arena = p.arena;
    function drop(who) {
      const row = members.get(who);
      if (!row) return;
      if (stage === 'lobby') members.delete(who);
      else row.seen = 0;
    }
    function query(who, msg) {
      const host = who === null,
        { action, op, entry = 1, kit = 0, seq, data } = msg,
        now = Date.now();
      const rows = () => [...members.values()];
      const sizes = () => [0, 1].map((side) => rows().filter((m) => Math.floor(m.slot / 5) === side).length);
      if (action === 'peek') {
        if (stage !== 'lobby') throw bad('The match has started.');
        return { arena, sizes: sizes(), used: rows().map((m) => m.op) };
      }
      if (action === 'join' || action === 'create') {
        if (
          (action === 'create') !== host ||
          stage !== 'lobby' ||
          !valid(op, 84) ||
          !valid(entry, 4) ||
          !valid(kit, 360) ||
          !valid(arena, 32)
        )
          throw bad('Invalid room or loadout.');
        const prev = members.get(who);
        if (prev) return { host, slot: prev.slot, code };
        const start = op % 6 < 3 ? 0 : 5;
        let slot = start;
        while (rows().some((m) => m.slot === slot)) slot++;
        if (slot >= start + 5 || rows().some((m) => m.op === op))
          throw bad('Team full or operator taken. Select another.');
        members.set(who, { slot, op, kit, entry, seq: 0, seen: now, packet: null });
        return { host, slot, code };
      }
      const me = members.get(who);
      if (!me) throw bad('Rejoin the direct room.', 403);
      me.seen = now;
      if (action === 'leave') {
        drop(who);
        return {};
      }
      if (action === 'start') {
        if (!host || sizes().includes(0)) throw bad('Wait for an opponent.');
        stage = 'live';
      } else if (action === 'state') {
        if (!host || !data || stage === 'lobby') throw bad('Host only.', 403);
        frame = data;
        tick = seq;
        if (data.phase === 'end' && !data.series?.more) stage = 'done';
      } else if (action === 'input') {
        if (
          host ||
          !data ||
          !Array.isArray(data.keys) ||
          !Array.isArray(data.actions) ||
          !Number.isSafeInteger(seq)
        )
          throw bad('Invalid input');
        if (seq > me.seq) {
          const num = (n, max) => (Number.isFinite(n) ? Math.max(-max, Math.min(max, n)) : 0);
          me.packet = {
            round: num(data.round, 9),
            next: valid(data.next, 84) ? data.next : null,
            keys: data.keys.filter((k) => typeof k === 'string').slice(0, 18),
            actions: data.actions
              .filter((e) => Array.isArray(e) && Number.isSafeInteger(e[0]) && typeof e[1] === 'string')
              .slice(0, 16),
            sx: num(data.sx, 1),
            sz: num(data.sz, 1),
            pitch: num(data.pitch, 1.49),
            yaw: num(data.yaw, 1e6),
            drive: !!data.drive,
            field: !!data.field,
            drone: !!data.drone,
            ping: data.ping
              ? { x: num(data.ping.x, 28), z: num(data.ping.z, 22), y: num(data.ping.y, 12) }
              : null,
          };
          me.seq = seq;
        }
      } else if (action !== 'poll') throw bad('Unknown message');
      const result = {
        host: members.get(null).slot,
        arena,
        stage,
        roster: Array(10).fill(null),
        kits: Array(10).fill(0),
        entries: Array(10).fill(0),
        seq: tick,
        state: host ? null : frame,
        inputs: [],
      };
      for (const [id, m] of members) {
        result.roster[m.slot] = m.op;
        result.entries[m.slot] = m.entry;
        result.kits[m.slot] = m.kit;
        if (host && id !== null) result.inputs.push([m.slot, m.seq, now - m.seen, m.packet]);
      }
      return result;
    }
    return { query, drop };
  }
  function deadline(start, ms, message) {
    return new Promise((ok, no) => {
      const timer = setTimeout(() => no(bad(message, 504)), ms);
      start(
        (v) => {
          clearTimeout(timer);
          ok(v);
        },
        (e) => {
          clearTimeout(timer);
          no(e);
        }
      );
    });
  }
  async function load() {
    if (globalThis.Peer) return;
    if (!globalThis.RTCPeerConnection) throw bad('This browser does not support direct play.', 503);
    await deadline(
      (ok, no) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
        s.onload = ok;
        s.onerror = () => no(bad('Direct play could not load PeerJS. Use a standard room.', 503));
        document.head.append(s);
      },
      8000,
      'Direct connection library timed out.'
    );
  }
  function directTransport() {
    let peer,
      code,
      link,
      room,
      serial = 0;
    const waiting = new Map();
    function stop() {
      const old = peer;
      peer = code = link = room = null;
      for (const pending of waiting.values()) pending.no(bad('Direct connection closed.', 410));
      waiting.clear();
      old?.destroy();
    }
    function listen(c, owner) {
      if (owner !== peer || !room || c.label !== 'faultline') {
        c.close();
        return;
      }
      c.on('close', () => {
        if (peer === owner) room?.drop(c);
      });
      c.on('data', (msg) => {
        if (peer !== owner || !room || !Number.isSafeInteger(msg?.id)) return;
        try {
          if (msg.p.code !== code || !['peek', 'join', 'poll', 'input', 'leave'].includes(msg.p.action))
            throw bad('Invalid request', 403);
          c.send({ id: msg.id, body: room.query(c, msg.p) });
        } catch (e) {
          c.send({ id: msg.id, error: e.message, status: e.status || 400 });
        }
      });
    }
    async function connect(p) {
      stop();
      await load();
      const hosting = p.action === 'create';
      code = hosting
        ? 'D0' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => alphabet[n & 31]).join('')
        : p.code;
      if (hosting) room = directRoom(code, p);
      const owner = (peer = new Peer(hosting ? tag + code : undefined, { debug: 0 }));
      owner.on('connection', (c) => listen(c, owner));
      await deadline(
        (ok, no) => {
          owner.on('error', (e) => {
            if (owner === peer)
              no(
                bad(
                  e.type === 'peer-unavailable'
                    ? 'Direct room not found. Check the code and host tab.'
                    : 'Could not establish direct play (' + e.type + ').',
                  503
                )
              );
          });
          owner.on('open', () => {
            if (owner !== peer) return;
            if (hosting) return ok();
            const c = (link = owner.connect(tag + code, {
              label: 'faultline',
              serialization: 'json',
              reliable: true,
            }));
            c.on('open', () => ok());
            c.on('close', () => {
              if (owner === peer) stop();
            });
            c.on('data', (m) => {
              const pending = waiting.get(m?.id);
              if (!pending || owner !== peer) return;
              waiting.delete(m.id);
              if (m.error) pending.no(bad(m.error, m.status));
              else pending.ok(m.body);
            });
          });
        },
        12000,
        'Direct connection timed out. Try a standard room.'
      );
    }
    return async (p) => {
      if (p.action === 'create' || (p.action === 'peek' && (!link?.open || p.code !== code))) {
        try {
          await connect(p);
        } catch (e) {
          stop();
          throw e;
        }
      }
      if (!peer) throw bad('Direct room closed.', 410);
      if (p.action === 'leave') {
        if (link?.open) link.send({ id: ++serial, p });
        stop();
        return {};
      }
      if (room) return room.query(null, p);
      if (!link?.open) throw bad('The host closed the room.', 410);
      const id = ++serial;
      try {
        return await deadline(
          (ok, no) => {
            waiting.set(id, { ok, no });
            link.send({ id, p });
          },
          4300,
          'Host did not respond.'
        );
      } finally {
        waiting.delete(id);
      }
    };
  }
  Object.assign(FL, { directRoom, directTransport });
})();
