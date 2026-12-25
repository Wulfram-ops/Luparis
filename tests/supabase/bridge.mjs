// For tests/lore_ui.py: the real database rules behind the page. One JSON request per line on stdin, one answer per
// line on stdout: { uid, rpc, args } or { uid, table, op: 'select' | 'insert', values }. No network, no real data.
import { open } from './harness.mjs';
import { createInterface } from 'node:readline';
const { db, as, rpc } = await open();
const id = s => `"${String(s).replace(/"/g, '""')}"`;
async function run(q) {
  if (q.sql) return { data: (await db.query(q.sql, q.params || [])).rows, error: null };
  if (q.rpc) {
    const r = await rpc(q.uid, q.rpc, q.args || {}, q.client || '');
    return { data: r.data, error: r.error ? { message: r.error, code: r.code } : null };
  }
  let r;
  if (q.op === 'insert') {
    const rows = [q.values].flat(),
      k = Object.keys(rows[0]);
    r = await as(
      q.uid,
      `insert into ${id(q.table)} (${k.map(id)}) values ${rows.map((_, i) => `(${k.map((_, j) => '$' + (i * k.length + j + 1))})`)} returning *`,
      rows.flatMap(x => k.map(c => x[c])),
    );
  } else r = await as(q.uid, `select * from ${id(q.table)}`);
  return { data: r.rows, error: r.error ? { message: r.error, code: r.code } : null };
}
console.log('ready');
for await (const line of createInterface({ input: process.stdin }))
  console.log(JSON.stringify(await run(JSON.parse(line)).catch(e => ({ data: null, error: { message: e.message } }))));
