// Generator-driven check: run every practice generator, record each statement the evaluator
// executes (with the statements that built its database), replay them in PostgreSQL and compare.
// Usage: node test/gen_vs_pg.js [repsPerGenerator=10] [unitId]
const { UNITS, SQL } = require('./load')();
const { runCases } = require('./pg');
const { compareRel } = require('./compare');
const reps = +process.argv[2] || 10, only = process.argv[3];

let records = [];
const orig = SQL.Engine;
function wrap(E, log) {
  const W = {
    get db() { return E.db; },
    run(src, keepGoing) {
      const res = E.run(src, keepGoing);
      records.push({ kind: 'run', setup: log.slice(), stmts: res.map(r => r.src), res });
      res.forEach(r => { if (r.ok) log.push(r.src); });
      return res;
    },
    query(src) {
      let res, error = null;
      try { res = E.query(src); } catch (e) { error = e; }
      records.push({ kind: 'query', setup: log.slice(), stmts: [src], res: [error ? { ok: false, error } : { ok: true, result: Object.assign({ kind: 'rows' }, res) }] });
      if (error) throw error;
      return res;
    },
    clone() { return wrap(E.clone(), log.slice()); },
    table(n) { return E.table(n); },
  };
  return W;
}
SQL.Engine = db => wrap(orig(db), []);

const all = []; const perGen = {};
for (const u of UNITS) {
  if (only && u.id !== only) continue;
  for (const g of u.practice) {
    records = [];
    for (let i = 0; i < reps; i++) {
      const p = g.gen();
      p.parts.forEach(pt => { if (pt.type === 'sql') { pt.check(pt.answer); } });
    }
    const seen = new Set(); let n = 0;
    for (const r of records) {
      const key = r.setup.join(';') + '##' + r.stmts.join(';');
      if (seen.has(key) || !r.stmts.length) continue; seen.add(key); r.gen = g.id; all.push(r); n++;
    }
    perGen[g.id] = n;
  }
}
console.log(`${all.length} distinct recorded executions from ${Object.keys(perGen).filter(k => perGen[k]).length} generators`);

const BATCH = 400; let bad = 0, msgs = 0, names = 0, n = 0; const badBy = {};
for (let b = 0; b < all.length; b += BATCH) {
  const chunk = all.slice(b, b + BATCH);
  const pg = runCases(chunk.map(r => ({ setup: r.setup.map(s => s.trim().replace(/;?\s*$/, ';')).join('\n'), stmts: r.stmts })));
  chunk.forEach((r, ci) => r.res.forEach((e, si) => {
    n++; const p = pg[ci][si]; const tag = `[${r.gen}] ${String(r.stmts[si]).replace(/\s+/g, ' ').slice(0, 140)}`;
    const fail = why => { bad++; badBy[r.gen] = (badBy[r.gen] || 0) + 1; if (badBy[r.gen] <= 3) console.log(`MISMATCH ${tag}\n   ${why}`); };
    if (!p) return fail('no PostgreSQL result');
    if (!e.ok || !p.ok) {
      if (e.ok !== p.ok) return fail(`engine: ${e.ok ? 'ok' : e.error.message} | pg: ${p.ok ? 'ok ' + JSON.stringify(p.rows).slice(0, 80) : p.error}`);
      if (e.error.message !== p.error) { msgs++; if (msgs <= 15) console.log(`msg diff ${tag}\n   engine: ${e.error.message}\n   pg:     ${p.error}`); }
      return;
    }
    const res = e.result.kind === 'rows' ? e.result : (e.result.ret || null);
    if (!res) return;
    const ordered = res.ordered != null ? res.ordered : /order\s+by/i.test(String(r.stmts[si]).replace(/over\s*\((?:[^()]|\([^()]*\))*\)/gi, ''));
    const d = compareRel(res, p, ordered);
    if (d && d.startsWith('names:')) { names++; if (names <= 10) console.log(`name diff ${tag}\n   ${d}`); return; }
    if (d) fail(d);
  }));
}
console.log(`${n} statements checked: ${bad} mismatches, ${msgs} error-message differences, ${names} column-name differences`);
if (bad) console.log('mismatches by generator:', badBy);
process.exit(bad ? 1 : 0);
