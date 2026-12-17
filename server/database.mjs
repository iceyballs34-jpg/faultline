import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
// Local adapter for the two D1 methods used by the relay.
export function database(directory = new URL('../drizzle/', import.meta.url)) {
  const sqlite = new DatabaseSync(':memory:');
  for (const name of readdirSync(directory)
    .filter((x) => x.endsWith('.sql'))
    .sort())
    sqlite.exec(readFileSync(new URL(name, directory), 'utf8'));
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return () => {
            const stmt = sqlite.prepare(sql);
            const results = stmt.all(...args);
            return { results, meta: { changes: sqlite.prepare('SELECT changes() AS n').get().n } };
          };
        },
      };
    },
    batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const out = statements.map((f) => f());
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    close() {
      sqlite.close();
    },
  };
}
