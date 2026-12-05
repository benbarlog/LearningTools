// Runs many (setup, statements) cases through a local PostgreSQL in one psql session.
// Each case runs in a fresh schema. Returns, per case, per statement: {ok, cols, rows} or {ok:false, error}.
// Needs a running server; set PGPORT (default 55432) and PGUSER (default tester), trust auth.
const { spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PSQL = process.env.PSQL || 'C:/Program Files/PostgreSQL/18/bin/psql.exe';
function runCases(cases) {
  // cases: [{ setup: 'sql;...', stmts: ['sql', ...] }]
  let sql = "\\set ON_ERROR_STOP off\n\\pset footer off\n\\pset null @NULL@\nSET client_min_messages = error;\nSET timezone = 'UTC';\n";
  cases.forEach((c, i) => {
    sql += `DROP SCHEMA IF EXISTS c CASCADE;\nCREATE SCHEMA c;\nSET search_path = c;\n`;
    if (c.setup) sql += c.setup.trim().replace(/;?\s*$/, ';') + '\n';
    c.stmts.forEach((s, j) => { sql += `\\echo @@S ${i} ${j}\n` + s.trim().replace(/;?\s*$/, ';') + `\n\\echo @@E ${i} ${j}\n`; });
  });
  const file = path.join(os.tmpdir(), 'dblab_pg_' + process.pid + '.sql');
  fs.writeFileSync(file, sql);
  const r = spawnSync(PSQL, ['-h', 'localhost', '-p', process.env.PGPORT || '55432', '-U', process.env.PGUSER || 'tester', '-d', 'postgres', '-X', '-q', '--csv', '-f', file], { encoding: 'utf8', maxBuffer: 1 << 28 });
  // errors go to stderr with "psql:file:LINE: ERROR:" — map line numbers to statements
  const lines = sql.split('\n'); const lineOf = {}; // statement id -> [startLine, endLine]
  let cur = null;
  lines.forEach((ln, k) => { const m = ln.match(/^\\echo @@([SE]) (\d+) (\d+)$/); if (m) { if (m[1] === 'S') cur = { id: m[2] + ' ' + m[3], a: k + 2 }; else { lineOf[cur.id] = [cur.a, k]; cur = null; } } });
  const errs = {};
  (r.stderr || '').split(/\r?\n/).forEach(ln => { const m = ln.match(/:(\d+): ERROR:\s+(.*)$/); if (!m) return; const L = +m[1]; for (const [id, [a, b]] of Object.entries(lineOf)) if (L >= a && L <= b) { errs[id] = errs[id] || m[2]; } });
  const out = cases.map(c => c.stmts.map(() => null));
  const blocks = (r.stdout || '').split(/\r?\n/);
  let id = null, buf = [];
  blocks.forEach(ln => {
    const m = ln.match(/^@@([SE]) (\d+) (\d+)$/);
    if (m && m[1] === 'S') { id = [+m[2], +m[3]]; buf = []; return; }
    if (m && m[1] === 'E') { const key = m[2] + ' ' + m[3]; out[+m[2]][+m[3]] = errs[key] ? { ok: false, error: errs[key] } : parseCsv(buf); id = null; return; }
    if (id) buf.push(ln);
  });
  return out;
}
function parseCsv(lines) {
  const text = lines.join('\n').trim();
  if (!text) return { ok: true, cols: [], rows: [] };
  const recs = []; let row = [], f = '', q = false, i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i += 2; continue; } q = false; i++; continue; } f += ch; i++; continue; }
    if (ch === '"') { q = true; i++; f = f || ''; row.quoted = row.quoted || []; row.quoted[row.length] = true; continue; }
    if (ch === ',') { row.push(f); f = ''; i++; continue; }
    if (ch === '\n') { row.push(f); recs.push(row); row = []; f = ''; i++; continue; }
    f += ch; i++;
  }
  row.push(f); recs.push(row);
  const cols = recs[0];
  const rows = recs.slice(1).map(r => r.map((v, k) => v === '@NULL@' ? null : v));
  return { ok: true, cols, rows };
}
module.exports = { runCases };
