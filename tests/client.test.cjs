'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const { app } = require('../server/relay.mjs'),
  { database } = require('../server/database.mjs');
// Exercise the client lobby and actual relay contract against an in-memory database.
function fakeClient(t) {
  const worker = app(),
    DB = database(),
    nodes = {},
    history = [];
  const noop = () => {},
    el = (id) =>
      (nodes[id] ??= {
        id,
        value: '',
        addEventListener: noop,
        showModal() {
          this.open = true;
        },
        close() {
          this.open = false;
        },
        append: noop,
        replaceChildren: noop,
      });
  el('arena').value = '31';
  let off = false;
  const context = {
    URL,
    Date,
    performance,
    Math,
    JSON,
    Number,
    Set,
    Map,
    localStorage: { getItem: () => null },
    document: { getElementById: el, querySelector: el, querySelectorAll: () => [], createElement: el },
    window: { addEventListener: noop },
    location: { href: 'https://iceyballs34-jpg.github.io/faultline/' },
    AbortController,
    setTimeout,
    clearTimeout,
    setInterval: noop,
    async fetch(url, opt) {
      const req = JSON.parse(opt.body);
      history.push({ url, req });
      if (off || url.endsWith('/api/room')) throw TypeError('Failed to fetch');
      assert.equal(opt.credentials, 'omit');
      return worker.fetch(
        new Request(url, {
          method: opt.method,
          headers: {
            ...opt.headers,
            Origin: 'https://iceyballs34-jpg.github.io',
            'Sec-Fetch-Site': 'cross-site',
          },
          body: opt.body,
        }),
        { DB }
      );
    },
    FL: {
      maps: Array(32).fill('Frostline'),
      roster: [{ name: 'Anvil' }],
      chosenKit: () => 359,
      spawnChoice: () => 3,
      directTransport: () => noop,
    },
  };
  vm.runInNewContext(fs.readFileSync(__dirname + '/../src/lobby.js', 'utf8'), context);
  const lobby = context.FL.lobby({
    choose: noop,
    enter: noop,
    quit: () => lobby.leave(),
    current: () => null,
    notice: noop,
    enable: noop,
    advanceHost: noop,
  });
  t.after(async () => {
    lobby.leave();
    await new Promise((resolve) => setImmediate(resolve));
    DB.close();
  });
  return { el, lobby, history, offline: (v) => (off = v) };
}
test('Pages lobby retries a failed route, creates a room and receives the first real roster', async (t) => {
  const { el, lobby, history } = fakeClient(t);
  lobby.open();
  await el('createRoom').onclick();
  await lobby.join(0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(el('roomCode').textContent, /^[A-Z2-9]{8}$/);
  assert.equal(el('occupancy').textContent, 'Frostline · 1v0');
  assert.equal(history.filter((p) => p.url.endsWith('/api/room') && p.req.action === 'poll').length, 0);
  assert(history.some((p) => p.url.endsWith('/rooms') && p.req.kit === 359 && p.req.arena === 31));
});
test('a failed room request leaves the chosen kit available for one-click retry', async (t) => {
  const { el, lobby, history, offline } = fakeClient(t);
  offline(true);
  lobby.open();
  await el('createRoom').onclick();
  await lobby.join(0);
  assert.equal(el('retryKit').hidden, false);
  assert.match(el('roomMessage').textContent, /direct room/);
  offline(false);
  el('retryKit').onclick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(el('occupancy').textContent, 'Frostline · 1v0');
  assert.equal(history.filter((p) => p.req.action === 'create' && p.req.kit === 359).length, 4);
});
