'use strict';
(() => {
  const seat = (i, flip) => (flip ? (i + 5) % 10 : i);
  const reversed = (n) => (n >= 4 && n <= 6) || n === 8;
  const role = (id, team) => (FL.roster[id]?.side === team ? id : id + (team ? 3 : -3));
  const team = (s, i) => Number(i >= 5) ^ Number(s.flip);
  function newSet(m) {
    const roster = Array(10).fill(null);
    for (const a of m.units) roster[a.id] = a.op.id;
    return {
      n: 1,
      flip: false,
      wins: [0, 0],
      history: [],
      roster,
      stats: roster.map(() => [0, 0]),
      more: false,
    };
  }
  function settle(m) {
    const s = m.series;
    if (s.history.length >= s.n) return;
    const victor = m.winner ^ Number(s.flip);
    s.history.push(victor);
    s.wins[victor]++;
    for (const u of m.units) {
      const row = s.stats[seat(u.id, s.flip)];
      row[0] += u.kills;
      row[1] += Number(!u.hp);
    }
    s.more = s.wins[victor] < (s.n <= 6 ? 4 : 5) && !m.forfeit;
  }
  function preferred(s, id) {
    const side = Number(id >= 5) ^ Number(reversed(s.n + 1));
    return role(s.roster[id], side);
  }
  function advance(s, choices = {}, left = []) {
    const used = new Set(),
      n = s.n + 1,
      flip = reversed(n);
    const roster = s.roster.map((id, slot) => {
      if (id == null || left.includes(slot)) return null;
      const side = Number(slot >= 5) ^ Number(flip);
      const requested = choices[slot];
      const pick = [requested, preferred(s, slot), ...FL.roster.map((o) => o.id)].find(
        (v) => Number.isInteger(v) && FL.roster[v]?.side === side && !used.has(v)
      );
      used.add(pick);
      return pick;
    });
    return { ...s, n, flip, roster, more: false };
  }
  function oriented(room, s) {
    const map = (arr) => Array.from({ length: 10 }, (_, i) => arr?.[seat(i, s.flip)] ?? 0);
    return {
      ...room,
      roster: s.roster.map((_, i) => s.roster[seat(i, s.flip)]),
      kits: map(room.kits),
      entries: map(room.entries),
      host: seat(room.host, s.flip),
    };
  }
  function board(m) {
    const s = m.series;
    if (!s) return '';
    return [0, 1]
      .map((side) => {
        const rows = m.units
          .filter((u) => u.side === side)
          .map((u) => {
            const id = seat(u.id, s.flip),
              stat = s.stats[id],
              playing = s.history.length < s.n;
            return (
              (u === m.player ? '▶ ' : '  ') +
              (u.hp ? '● ' : '× ') +
              u.name.padEnd(17) +
              '   ' +
              (stat[0] + (playing ? u.kills : 0)) +
              '   ' +
              (stat[1] + (playing && !u.hp ? 1 : 0))
            );
          });
        return (
          (side ? 'DEFENSE' : 'ATTACK ') +
          '   ' +
          s.wins[side ^ Number(s.flip)] +
          '             K   D\n' +
          rows.join('\n')
        );
      })
      .join('\n\n');
  }
  Object.assign(FL, { seat, reversed, teamIndex: team, newSet, settle, preferred, advance, oriented, board });
})();
