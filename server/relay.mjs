// The host owns the match simulation. Each participant can only update their own mailbox.
// DB.batch serializes room admission, roster locking and reads across Worker instances.
const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => chars[n & 31]).join('');
}
function reply(value, status = 200) {
  return Response.json(value, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
const reject = (error, status = 400) => reply({ error }, status);
const hold = [
  'Space',
  'AltLeft',
  'AltRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyF',
  'ShiftLeft',
  'ShiftRight',
  'KeyQ',
  'KeyE',
  'Aim',
  'Fire',
];
const tap = [
  'Digit1',
  'Digit2',
  'Switch',
  'KeyB',
  'KeyU',
  'KeyT',
  'Secondary',
  'Fire',
  'KeyG',
  'KeyR',
  'KeyV',
  'KeyC',
  'ControlLeft',
  'ControlRight',
  'Space',
];
const finite = (n, max) => (Number.isFinite(n) ? Math.max(-max, Math.min(n, max)) : 0);
function input(data) {
  if (!Array.isArray(data?.keys) || !Array.isArray(data?.actions)) return null;
  return {
    round: Number.isInteger(data.round) ? data.round : 1,
    next: Number.isInteger(data.next) && data.next >= 0 && data.next < 84 ? data.next : null,
    keys: hold.filter((k) => data.keys.includes(k)),
    actions: data.actions
      .slice(0, 16)
      .filter(
        (a) =>
          Array.isArray(a) && a.length === 2 && Number.isSafeInteger(a[0]) && a[0] > 0 && tap.includes(a[1])
      ),
    yaw: finite(data.yaw, 1e6),
    pitch: finite(data.pitch, 1.49),
    sx: finite(data.sx, 1),
    sz: finite(data.sz, 1),
    drone: !!data.drone,
    drive: !!data.drive,
    field: !!data.field,
    ping: data.ping
      ? { x: finite(data.ping.x, 28), y: finite(data.ping.y, 9), z: finite(data.ping.z, 22) }
      : null,
  };
}
// Friend codes are public, but a random per-browser secret is required to act as that player.
async function social(p, db, q, now) {
  const { secret, other, action, code, token } = p;
  if (action === 'register') {
    const tag = 'FAULT-' + newCode().slice(0, 6),
      key = crypto.randomUUID();
    const made = await db.batch([q('INSERT OR IGNORE INTO profiles(tag,secret) VALUES(?,?)', tag, key)]);
    return made[0].meta.changes ? reply({ tag, secret: key }) : reject('Please retry', 409);
  }
  if (typeof secret !== 'string' || secret.length !== 36) return reject('Unknown profile', 401);
  const [lookup] = await db.batch([q('SELECT tag FROM profiles WHERE secret=?', secret)]);
  const tag = lookup.results[0]?.tag;
  if (!tag) return reject('Unknown profile', 401);
  const fresh = now - 25000;
  const queries = [];
  if (action !== 'friends') {
    if (typeof other !== 'string' || !/^FAULT-[A-Z2-9]{6}$/.test(other) || other === tag)
      return reject('Enter a different FAULT-XXXXXX code.');
    if (action === 'add') {
      queries.push(
        q(
          `INSERT OR IGNORE INTO friends(sender,recipient,stamp) SELECT ?,?,? WHERE
 EXISTS(SELECT 1 FROM profiles WHERE tag=?) AND NOT EXISTS(SELECT 1 FROM friends WHERE sender=? AND recipient=?)
 AND (SELECT count(*) FROM friends WHERE sender=? OR recipient=?)<80
 AND (SELECT count(*) FROM friends WHERE sender=? OR recipient=?)<80`,
          tag,
          other,
          now,
          other,
          other,
          tag,
          tag,
          tag,
          other,
          other
        )
      );
    } else if (action === 'accept') {
      queries.push(q('UPDATE friends SET accepted=1 WHERE sender=? AND recipient=?', other, tag));
    } else if (action === 'remove') {
      queries.push(
        q(
          'DELETE FROM friends WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)',
          tag,
          other,
          other,
          tag
        )
      );
      queries.push(
        q(
          'DELETE FROM invites WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)',
          tag,
          other,
          other,
          tag
        )
      );
    } else if (action === 'dismiss') {
      queries.push(q('DELETE FROM invites WHERE sender=? AND recipient=?', other, tag));
    } else if (action === 'invite') {
      if (typeof code !== 'string' || typeof token !== 'string') return reject('Create a lobby first');
      queries.push(
        q(
          `INSERT OR REPLACE INTO invites(sender,recipient,code,stamp)
 SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM friends WHERE accepted=1 AND
 ((sender=? AND recipient=?) OR (sender=? AND recipient=?))) AND EXISTS(
 SELECT 1 FROM members WHERE code=? AND token=? AND host=1 AND stage='lobby' AND seen>=?)`,
          tag,
          other,
          code,
          now,
          tag,
          other,
          other,
          tag,
          code,
          token,
          fresh
        )
      );
    } else return reject('Unknown action');
  }
  queries.push(
    q(
      'SELECT sender,recipient,accepted FROM friends WHERE sender=? OR recipient=? ORDER BY accepted,stamp DESC',
      tag,
      tag
    )
  );
  queries.push(
    q(
      "SELECT sender,i.code FROM invites i JOIN members m ON m.code=i.code WHERE i.recipient=? AND m.host=1 AND m.stage='lobby' AND m.seen>=? AND i.stamp>=? ORDER BY i.stamp DESC",
      tag,
      fresh,
      now - 600000
    )
  );
  const batches = await db.batch(queries);
  if (action !== 'friends' && !batches[0].meta.changes)
    return reject(
      action === 'add'
        ? 'Check the code, your requests and friend list.'
        : 'The invitation or request is no longer available.',
      409
    );
  return reply({
    tag,
    people: batches.at(-2).results.map((f) => ({
      tag: f.sender === tag ? f.recipient : f.sender,
      status: f.accepted ? 'friend' : f.sender === tag ? 'sent' : 'pending',
    })),
    invites: batches.at(-1).results,
  });
}

const pagesOrigin = 'https://iceyballs34-jpg.github.io';
const pagesUrl = pagesOrigin + '/faultline/';
export async function relay(req, db) {
  if (req.method !== 'POST') return reject('Use POST', 405);
  const pages = req.headers.get('origin') === pagesOrigin;
  const type = req.headers.get('content-type')?.split(';')[0];
  if (
    (type !== 'application/json' && !(pages && type === 'text/plain')) ||
    (!pages && req.headers.get('sec-fetch-site') === 'cross-site')
  )
    return reject('Unsupported request', 403);
  const limit = 49152;
  if (Number(req.headers.get('content-length')) > limit) return reject('Packet too large', 413);
  let p;
  try {
    const stream = req.body.getReader(),
      decode = new TextDecoder();
    let raw = '',
      bytes = 0;
    while (true) {
      const part = await stream.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > limit) {
        await stream.cancel();
        return reject('Packet too large', 413);
      }
      raw += decode.decode(part.value, { stream: true });
    }
    p = JSON.parse(raw + decode.decode());
  } catch {
    return reject('Invalid packet');
  }
  if (!p || typeof p !== 'object') return reject('Invalid request');
  let { code, op, token, action } = p;
  const now = Date.now(),
    cut = now - 25000;
  const q = (sql, ...values) => db.prepare(sql).bind(...values);
  if (['friends', 'add', 'remove', 'accept', 'invite', 'dismiss', 'register'].includes(action))
    return social(p, db, q, now);
  if (action === 'peek') {
    if (typeof code !== 'string' || !/^[A-Z2-9]{8}$/.test(code)) return reject('Check the room code.');
    const [rows] = await db.batch([
      q("SELECT arena,host,slot,role FROM members WHERE code=? AND stage='lobby' AND seen>=?", code, cut),
    ]);
    const h = rows.results.find((r) => r.host);
    if (!h) return reject('No open lobby with that code.', 404);
    return reply({
      arena: h.arena,
      used: rows.results.map((r) => r.role),
      sizes: [rows.results.filter((r) => r.slot < 5).length, rows.results.filter((r) => r.slot >= 5).length],
    });
  }
  if (action === 'create' || action === 'join') {
    const kit = p.kit ?? 0,
      arena = p.arena ?? 0,
      entry = p.entry ?? 0;
    if (!Number.isInteger(entry) || entry < 0 || entry > 3) return reject('Choose an entry');
    if (
      !Number.isInteger(kit) ||
      kit < 0 ||
      kit >= 360 ||
      !Number.isInteger(arena) ||
      arena < 0 ||
      arena > 31
    )
      return reject('Invalid loadout');
    if (!Number.isInteger(op) || op < 0 || op > 83) return reject('Choose an operator');
    token = crypto.randomUUID();
    const start = op % 6 < 3 ? 0 : 5;
    if (action === 'create') {
      code = newCode();
      const [, , insert] = await db.batch([
        q('DELETE FROM invites WHERE stamp < ?', now - 600000),
        q(
          'DELETE FROM members WHERE seen < ? AND code NOT IN (SELECT code FROM members WHERE host=1 AND seen>=?)',
          now - 1800000,
          cut
        ),
        q(
          'INSERT INTO members(code,slot,token,role,kit,arena,entry,host,seen) SELECT ?,?,?,?,?,?,?,1,? WHERE NOT EXISTS (SELECT 1 FROM members WHERE code=?)',
          code,
          start,
          token,
          op,
          kit,
          arena,
          entry,
          now,
          code
        ),
      ]);
      if (!insert.meta.changes) return reject('Please try a new room', 409);
      return reply({ code, token, slot: start, host: true });
    }
    if (typeof code !== 'string' || !/^[A-Z2-9]{8}$/.test(code))
      return reject('Enter the eight-character room code');
    const [_, add, owner] = await db.batch([
      q(
        "DELETE FROM members WHERE code=? AND host=0 AND seen<? AND EXISTS(SELECT 1 FROM members WHERE code=? AND host=1 AND stage='lobby')",
        code,
        cut,
        code
      ),
      q(
        "INSERT INTO members(code,slot,token,role,kit,entry,host,seen) SELECT ?,n+?, ?,?,?,?,0,? FROM (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4) WHERE EXISTS(SELECT 1 FROM members WHERE code=? AND host=1 AND stage='lobby' AND seen>=?) AND NOT EXISTS (SELECT 1 FROM members WHERE code=? AND (slot=n+? OR role=?)) ORDER BY n LIMIT 1 RETURNING slot",
        code,
        start,
        token,
        op,
        kit,
        entry,
        now,
        code,
        cut,
        code,
        start,
        op
      ),
      q('SELECT stage FROM members WHERE code=? AND host=1 AND seen>=?', code, cut),
    ]);
    const row = add.results[0];
    if (!row) {
      if (!owner.results.length)
        return reject('Room unavailable. Check the code or ask for a new invite.', 404);
      if (owner.results[0].stage !== 'lobby') return reject('This round has already started.', 409);
      return reject('Operator taken or team full. Join again to choose an open spot.', 409);
    }
    return reply({ token, code, slot: row.slot, host: false });
  }
  if (typeof token !== 'string' || token.length !== 36 || typeof code !== 'string' || code.length !== 8)
    return reject('Missing session', 403);
  if (action === 'leave') {
    await db.batch([
      q(
        "DELETE FROM members WHERE code=? AND EXISTS(SELECT 1 FROM members WHERE code=? AND token=? AND host=1 AND stage!='done')",
        code,
        code,
        token
      ),
      q(
        "DELETE FROM members WHERE code=? AND token=? AND host=0 AND EXISTS(SELECT 1 FROM members WHERE code=? AND host=1 AND stage='lobby')",
        code,
        token,
        code
      ),
      q('UPDATE members SET seen=0,packet=NULL WHERE code=? AND token=? AND host=0', code, token),
    ]);
    return reply({ ok: true });
  }
  const commands = [];
  if (action === 'start') {
    commands.push(
      q(
        "DELETE FROM members WHERE code=? AND host=0 AND seen<? AND EXISTS(SELECT 1 FROM members WHERE code=? AND host=1 AND token=? AND stage='lobby')",
        code,
        cut,
        code,
        token
      )
    );
    commands.push(
      q(
        "UPDATE members SET stage='live',seen=? WHERE code=? AND token=? AND host=1 AND stage IN ('lobby','live') AND seen>=? AND EXISTS (SELECT 1 FROM members WHERE code=? AND slot<5 AND seen>=?) AND EXISTS(SELECT 1 FROM members WHERE code=? AND slot>=5 AND seen>=?)",
        now,
        code,
        token,
        cut,
        code,
        cut,
        code,
        cut
      )
    );
  } else if (action === 'state' || action === 'input') {
    if (!Number.isSafeInteger(p.seq) || p.seq < 1) return reject('Invalid sequence');
    if (action === 'state') {
      if (
        !Array.isArray(p.data?.units) ||
        p.data.units.length !== 10 ||
        !['prep', 'action', 'linked', 'end'].includes(p.data.phase)
      )
        return reject('Invalid frame');
      commands.push(
        q(
          "UPDATE members SET seen=?,packet=?,seq=?,stage=? WHERE code=? AND token=? AND host=1 AND stage='live' AND seq<? AND seen>=?",
          now,
          JSON.stringify(p.data),
          p.seq,
          p.data.phase === 'end' && !p.data.series?.more ? 'done' : 'live',
          code,
          token,
          p.seq,
          cut
        )
      );
    } else {
      const data = input(p.data);
      if (!data) return reject('Invalid controls');
      commands.push(
        q(
          'UPDATE members SET seen=?,packet=?,seq=? WHERE code=? AND token=? AND host=0 AND seq<? AND seen>=?',
          now,
          JSON.stringify(data),
          p.seq,
          code,
          token,
          p.seq,
          cut
        )
      );
    }
  } else if (action === 'poll') {
    commands.push(q('UPDATE members SET seen=? WHERE code=? AND token=? AND seen>=?', now, code, token, cut));
  } else return reject('Unknown request');
  // Only the host reads input mailboxes. Guests see the roster and latest world state.
  commands.push(
    q(
      `SELECT slot,role,kit,arena,entry,host,seen,stage,seq,slot=me.own AS local,
 CASE WHEN host!=me.is_host THEN packet END AS frame
 FROM members CROSS JOIN (SELECT host AS is_host,slot AS own FROM members WHERE code=? AND token=? AND seen>=?) me
 WHERE code=? ORDER BY slot`,
      code,
      token,
      cut,
      code
    )
  );
  const batch = await db.batch(commands),
    rows = batch.at(-1).results;
  const host = rows.find((r) => r.host);
  if (!host || host.seen < cut) return reject('Room closed or the host went offline.', 410);
  if (action === 'start' && !batch.at(-2).meta.changes && host.local)
    return reject('Both teams need a player.', 409);
  if (action === 'start' && !batch.at(-2).meta.changes)
    return reject('Only the host can start the round.', 403);
  const roster = Array(10).fill(null),
    kits = Array(10).fill(0),
    entries = Array(10).fill(0),
    inputs = [];
  let state = null;
  for (const r of rows) {
    if (host.stage === 'lobby' && r.seen < cut) continue;
    roster[r.slot] = r.role;
    kits[r.slot] = r.kit;
    entries[r.slot] = r.entry;
    if (r.host) {
      if (r.frame) state = JSON.parse(r.frame);
    } else if (action === 'state')
      inputs.push([r.slot, r.seq, now - r.seen, r.frame ? JSON.parse(r.frame) : null]);
  }
  return reply({
    roster,
    kits,
    entries,
    arena: host.arena,
    host: host.slot,
    stage: host.stage,
    inputs,
    state,
    seq: host.seq,
    age: Math.max(0, now - host.seen),
  });
}
export function app(page) {
  return {
    async fetch(req, env) {
      const path = new URL(req.url).pathname;
      if (path === '/api/room' || path === '/rooms') {
        const allowed = req.headers.get('origin') === pagesOrigin;
        if (!page && !allowed) return reject('Open the game on GitHub Pages.', 403);
        const cors = {
          'Access-Control-Allow-Origin': pagesOrigin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        };
        if (allowed && req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
        let res;
        try {
          res = await relay(req, env.DB);
        } catch (e) {
          console.error(e.message);
          res = reject('Room service temporarily unavailable.', 503);
        }
        if (allowed)
          return new Response(res.body, {
            status: res.status,
            headers: { ...Object.fromEntries(res.headers), ...cors },
          });
        return res;
      }
      if (path !== '/' && path !== '/index.html') return new Response('Not found', { status: 404 });
      if (!page) return Response.redirect(pagesUrl, 302);
      return new Response(
        req.method === 'HEAD'
          ? null
          : page.replace('<head>', '<head><meta name="faultline-relay" content="1">'),
        {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Referrer-Policy': 'no-referrer',
            'Cache-Control': 'no-cache',
            'X-Content-Type-Options': 'nosniff',
          },
        }
      );
    },
  };
}
