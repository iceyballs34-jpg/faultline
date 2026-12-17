import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { database } from './database.mjs';
import { app } from './relay.mjs';
const DB = database();
const embedded = new URL('../Faultline.html', import.meta.url);
const game = app(
  readFileSync(existsSync(embedded) ? embedded : new URL('../../Faultline.html', import.meta.url), 'utf8')
);
const flag = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const port = Number(flag('--port') || process.env.PORT || 8080);
createServer(async (req, res) => {
  try {
    const init = { method: req.method, headers: req.headers };
    if (req.method !== 'GET' && req.method !== 'HEAD') Object.assign(init, { body: req, duplex: 'half' });
    const result = await game.fetch(new Request(new URL(req.url, 'http://localhost'), init), { DB });
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    res.writeHead(400);
    res.end();
  }
}).listen(port, flag('--host') || process.env.HOST || '127.0.0.1', () =>
  console.log('Faultline running on port ' + port)
);
