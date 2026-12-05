/* =====================================================================
   DBLIB: example databases, table rendering, the "Write SQL" checker,
   and functional-dependency algorithms shared by several units.
   ===================================================================== */
const DB = (() => {
  const fv = v => v === null ? 'NULL' : SQL.fmtVal(v);
  const NAMES = ['Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kai', 'Lu', 'Max', 'Nia', 'Oz', 'Pat'];
  const CITIES = ['Butte', 'Helena', 'Bozeman', 'Missoula'];
  const sq = s => s === null ? 'NULL' : typeof s === 'number' ? String(s) : `'${String(s).replace(/'/g, "''")}'`;
  const day = (base, k) => SQL.fromDay(SQL.dayNum(base) + k);
  const ins = (t, rows) => rows.length ? `INSERT INTO ${t} VALUES ${rows.map(r => '(' + r.map(sq).join(', ') + ')').join(', ')};\n` : '';

  /* ---------- scenarios: schema + random data ---------- */
  const SCEN = {
    library: {
      title: 'Library', tables: ['member', 'item', 'checkout'],
      schema: `CREATE TABLE member (
  member_id integer PRIMARY KEY,
  name text NOT NULL,
  city text
);
CREATE TABLE item (
  item_id integer PRIMARY KEY,
  label text NOT NULL,
  category text
);
CREATE TABLE checkout (
  checkout_id integer PRIMARY KEY,
  member_id integer NOT NULL REFERENCES member(member_id),
  item_id integer NOT NULL REFERENCES item(item_id),
  checked_out_on date NOT NULL,
  returned_on date
);`,
      data(o = {}) {
        const nm = R.int(o.minM || 4, o.maxM || 6), ni = R.int(4, 5);
        const names = R.sample(NAMES.slice(0, 10), nm); if (nm >= 5 && R.chance(0.5)) names[nm - 1] = names[0]; // a repeated name (two different Anas)
        const members = names.map((n, i) => [i + 1, n, R.chance(0.2) ? null : R.pick(CITIES.slice(0, 3))]);
        const labels = R.sample([['Camera', 'Tech'], ['Tripod', 'Tech'], ['Laptop', 'Tech'], ['Atlas', 'Book'], ['Novel', 'Book'], ['Cookbook', 'Book'], ['Puzzle', 'Game'], ['Chess set', 'Game']], ni);
        const items = labels.map((l, i) => [i + 7, l[0], R.chance(0.15) ? null : l[1]]);
        const nc = R.int(o.minC || 5, o.maxC || 8), co = [];
        const used = new Set();
        for (let k = 0; k < nc * 3 && co.length < nc; k++) {
          const m = R.pick(members)[0], it = R.pick(items)[0]; if (used.has(m + ':' + it) && R.chance(0.7)) continue; used.add(m + ':' + it);
          const out = day('2026-10-01', R.int(0, 12)); const ret = R.chance(0.45) ? null : day(out, R.int(1, 6));
          co.push([co.length + 1, m, it, out, ret]);
        }
        return ins('member', members) + ins('item', items) + ins('checkout', co);
      },
    },
    school: {
      title: 'School', tables: ['student', 'course', 'enrollment'],
      schema: `CREATE TABLE student (
  student_id integer PRIMARY KEY,
  name text NOT NULL,
  year text NOT NULL CHECK (year IN ('Freshman', 'Sophomore', 'Junior', 'Senior'))
);
CREATE TABLE course (
  course_id text PRIMARY KEY,
  title text NOT NULL,
  dept text NOT NULL,
  credits integer NOT NULL CHECK (credits BETWEEN 1 AND 5)
);
CREATE TABLE enrollment (
  student_id integer REFERENCES student(student_id) ON DELETE CASCADE,
  course_id text REFERENCES course(course_id),
  grade text,
  PRIMARY KEY (student_id, course_id)
);`,
      data() {
        const ns = R.int(4, 6);
        const st = R.sample(NAMES, ns).map((n, i) => [100 + i * 3 + R.int(0, 2), n, R.pick(['Freshman', 'Sophomore', 'Junior', 'Senior'])]);
        const cs = R.sample([['CS101', 'Intro Programming', 'CS', 4], ['CS340', 'Database Design', 'CS', 3], ['CS332', 'Algorithms', 'CS', 3], ['MA201', 'Linear Algebra', 'MATH', 3], ['MA101', 'Calculus I', 'MATH', 4], ['PH110', 'Physics', 'PHYS', 4], ['EN105', 'Writing', 'ENGL', 2]], R.int(3, 5));
        const en = []; st.forEach(s => R.sample(cs, R.int(0, 3)).forEach(c => en.push([s[0], c[0], R.chance(0.25) ? null : R.pick(['A', 'A', 'B', 'B', 'C', 'D'])])));
        if (!en.length) en.push([st[0][0], cs[0][0], 'B']);
        return ins('student', st) + ins('course', cs) + ins('enrollment', en);
      },
    },
    shop: {
      title: 'Shop', tables: ['customer', 'product', 'orders', 'order_line'],
      schema: `CREATE TABLE customer (
  customer_id integer PRIMARY KEY,
  name text NOT NULL,
  city text
);
CREATE TABLE product (
  product_id integer PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  price numeric(6,2) NOT NULL CHECK (price >= 0)
);
CREATE TABLE orders (
  order_id integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customer(customer_id),
  ordered_on date NOT NULL
);
CREATE TABLE order_line (
  order_id integer REFERENCES orders(order_id) ON DELETE CASCADE,
  product_id integer REFERENCES product(product_id),
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id)
);`,
      data() {
        const cu = R.sample(NAMES, R.int(4, 5)).map((n, i) => [i + 1, n, R.chance(0.2) ? null : R.pick(CITIES)]);
        const pr = R.sample([['Mug', 'Kitchen'], ['Kettle', 'Kitchen'], ['Lamp', 'Home'], ['Rug', 'Home'], ['Pen', 'Office'], ['Stapler', 'Office'], ['Notebook', 'Office']], R.int(4, 6)).map((p, i) => [20 + i, p[0], p[1], R.int(2, 40) + R.pick([0, 0.5, 0.99])]);
        const od = []; const nOrd = R.int(4, 6); for (let k = 0; k < nOrd; k++) od.push([500 + k, R.pick(cu)[0], day('2026-11-01', R.int(0, 20))]);
        const ol = []; od.forEach(o => R.sample(pr, R.int(1, 3)).forEach(p => ol.push([o[0], p[0], R.int(1, 4)])));
        return ins('customer', cu) + ins('product', pr) + ins('orders', od) + ins('order_line', ol);
      },
    },
    sales: {
      title: 'Daily sales', tables: ['daily_sales'],
      schema: `CREATE TABLE daily_sales (
  store_id integer,
  sale_date date,
  units integer NOT NULL,
  coupon_code text,
  PRIMARY KEY (store_id, sale_date)
);`,
      data(o = {}) {
        const stores = R.sample([1, 2, 3, 4], o.stores || R.int(2, 3)).sort((a, b) => a - b); const rows = [];
        stores.forEach(s => { let d = R.int(0, 1); const n = o.perStore || R.int(3, 5); for (let k = 0; k < n; k++) { rows.push([s, day('2026-03-01', d), R.int(0, 9), R.chance(0.35) ? R.pick(['SPRING', 'VIP']) : null]); d += R.pick([1, 1, 1, 2, 3]); } });
        return ins('daily_sales', rows);
      },
    },
    games: {
      title: 'Game scores', tables: ['player', 'score'],
      schema: `CREATE TABLE player (
  player_id integer PRIMARY KEY,
  username text NOT NULL UNIQUE,
  country text
);
CREATE TABLE score (
  score_id integer PRIMARY KEY,
  player_id integer NOT NULL REFERENCES player(player_id),
  game text NOT NULL,
  points integer NOT NULL,
  played_on date NOT NULL
);`,
      data() {
        const pl = R.sample(['ace', 'byte', 'cobra', 'dash', 'echo', 'flux'], R.int(3, 5)).map((u, i) => [i + 1, u, R.chance(0.2) ? null : R.pick(['US', 'CA', 'MX'])]);
        const sc = []; const n = R.int(6, 9);
        for (let k = 0; k < n; k++) sc.push([k + 1, R.pick(pl)[0], R.pick(['Tetris', 'Snake', 'Pong']), R.int(1, 9) * 10, day('2026-09-01', R.int(0, 9))]);
        return ins('player', pl) + ins('score', sc);
      },
    },
  };
  function build(key, o) {
    const S = SCEN[key]; const E = SQL.Engine();
    const data = S.data(o);
    const res = E.run(S.schema + '\n' + data);
    const bad = res.find(r => !r.ok); if (bad) throw new Error(`scenario ${key} data failed: ${bad.error.message}`);
    E.dataSql = data; E.scen = key;
    return E;
  }
  function fromSql(src) { const E = SQL.Engine(); const res = E.run(src); const bad = res.find(r => !r.ok); if (bad) throw new Error('setup failed: ' + bad.error.message + ' in ' + bad.src); return E; }

  /* ---------- rendering ---------- */
  function relHTML(name, cols, rows, o = {}) {
    const pk = o.pk || [];
    const rn = o.rowNums;
    return `<table class="rel">${name ? `<caption>${esc(name)}</caption>` : ''}<tr>${rn ? '<th class="rn"></th>' : ''}${cols.map(c => `<th class="${pk.includes(c) ? 'pk' : ''}">${esc(c)}</th>`).join('')}</tr>${rows.length ? rows.map((r, i) => `<tr class="${(o.rowCls && o.rowCls(i, r)) || ''}"${o.rowAttr ? ' ' + o.rowAttr(i) : ''}>${rn ? `<td class="rn">${typeof rn === 'function' ? rn(i) : i + 1}</td>` : ''}${r.map((v, j) => `<td class="${v === null ? 'null ' : ''}${(o.cellCls && o.cellCls(i, j, v)) || ''}">${v === null ? 'NULL' : esc(fv(v))}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length + (rn ? 1 : 0)}" class="null">(no rows)</td></tr>`}</table>`;
  }
  function tableHTML(E, name, o = {}) { const t = E.table(name); return relHTML(name, t.cols.map(c => c.name), t.rows, Object.assign({ pk: t.pkCols || [] }, o)); }
  function dbHTML(E, names, o) { return `<div class="rels">${(names || [...E.db.tables.keys()]).map(n => tableHTML(E, n, o)).join('')}</div>`; }
  function resultHTML(res, o = {}) { return relHTML(o.name || '', res.cols, res.rows, o); }
  // Run a script on a CLONE of E (so practice data never changes) and render every statement's outcome
  function runHTML(E, src, o = {}) {
    if (!String(src).trim()) return '<p class="muted">Type a query first.</p>';
    const C = o.inPlace ? E : E.clone();
    const out = C.run(src, false);
    return out.map(r => {
      if (!r.ok) return `<div class="sqlerr">ERROR:  ${esc(r.error.message)}${r.error.detail ? `\nDETAIL:  ${esc(r.error.detail)}` : ''}</div>`;
      const x = r.result;
      if (x.kind === 'rows') return relHTML('', x.cols, x.rows) + `<div class="muted small">(${x.rows.length} row${x.rows.length === 1 ? '' : 's'})</div>`;
      return `<div class="sqlok">${esc(x.msg)}</div>` + (x.ret ? relHTML('', x.ret.cols, x.ret.rows) : '');
    }).join('');
  }

  /* ---------- result comparison ---------- */
  const TOL = 0.006;
  function sameVal(a, b) {
    if (a === null || b === null) return a === null && b === null;
    if (typeof a === 'number' || typeof b === 'number') { const x = typeof a === 'number' ? a : parseFloat(a), y = typeof b === 'number' ? b : parseFloat(b); return isFinite(x) && isFinite(y) && Math.abs(x - y) <= TOL; }
    return String(a) === String(b);
  }
  const sameRow = (r, s) => r.length === s.length && r.every((v, i) => sameVal(v, s[i]));
  // compare a student result to the reference; returns null when they match, else an html reason
  function compare(got, want, ordered) {
    if (got.cols.length !== want.cols.length) return `Your result has <b>${got.cols.length}</b> column${got.cols.length === 1 ? '' : 's'} (${got.cols.map(esc).join(', ')}); the question asks for <b>${want.cols.length}</b>, in the order listed.`;
    if (got.rows.length !== want.rows.length) return `Your result has <b>${got.rows.length}</b> row${got.rows.length === 1 ? '' : 's'}; the correct result has <b>${want.rows.length}</b>.`;
    const left = want.rows.slice();
    for (const r of got.rows) { const k = left.findIndex(s => sameRow(r, s)); if (k < 0) return `Your row <code>(${r.map(fv).map(esc).join(', ')})</code> is not in the correct result.`; left.splice(k, 1); }
    if (ordered) for (let i = 0; i < got.rows.length; i++) if (!sameRow(got.rows[i], want.rows[i])) return `The right rows, but in the wrong order: row ${i + 1} should be <code>(${want.rows[i].map(fv).map(esc).join(', ')})</code>. Check your ORDER BY.`;
    return null;
  }

  /* ---------- "Write SQL" task ----------
     spec: { scen | setup(): engine, ref: sql, ordered?, variants = 3, mode: 'query' | 'script', probe?: sql (for scripts: query whose result is compared) }
     The student's SQL runs on the shown database AND on `variants` other random databases of the same scenario. */
  function sqlTask(spec) {
    const mk = () => spec.setup ? spec.setup() : build(spec.scen, spec.opts);
    let shown, dbs, refs;
    for (let t = 0; t < 30; t++) {
      shown = mk(); dbs = [shown]; for (let k = 0; k < (spec.variants == null ? 3 : spec.variants); k++) dbs.push(mk());
      refs = dbs.map(E => evalOn(E, spec.ref, spec));
      if (refs.some(r => r.error)) throw new Error('reference failed: ' + refs.find(r => r.error).error + ' :: ' + spec.ref);
      if (!spec.accept || spec.accept(refs[0], shown)) break;
    }
    const ordered = spec.ordered != null ? spec.ordered : /\border\s+by\b/i.test(spec.ref.replace(/over\s*\((?:[^()]|\([^()]*\))*\)/gi, ''));
    const check = text => {
      if (!String(text).trim()) return { ok: false, msg: 'Type a query first.' };
      if (spec.mode !== 'script' && /;\s*\S/.test(String(text).replace(/'[^']*'/g, ''))) return { ok: false, msg: 'Enter a single SELECT statement.' };
      for (let i = 0; i < dbs.length; i++) {
        const got = evalOn(dbs[i], text, spec);
        if (got.error) return { ok: false, msg: `<div class="sqlerr">ERROR:  ${esc(got.error)}</div>` };
        const d = compare(got, refs[i], ordered);
        if (d) return { ok: false, msg: i === 0 ? d : `It is right on the shown data, but not on a variation of it with different rows, so it is not right in general. On this variation: ${d}<details><summary>Show that variation</summary>${dbHTML(dbs[i], spec.tables)}<p>Expected:</p>${resultHTML(refs[i])}</details>` };
      }
      return { ok: true, msg: dbs.length > 1 ? `Also matched on ${dbs.length - 1} hidden variations of the data.` : '' };
    };
    return {
      E: shown, ref: spec.ref, refRes: refs[0], ordered,
      part: (q, extra = {}) => Object.assign({ type: 'sql', q, answer: spec.ref, check, run: text => runHTML(shown, text), rows: spec.mode === 'script' ? 8 : 5 }, extra),
    };
  }
  /* behaviour-test a CREATE TABLE: T = {parent, ref, tests: [[script, probe|null, description]]} */
  function ddlCheck(T) {
    const base = () => fromSql(T.parent || 'SELECT 1');
    const runTest = (ddl, [script, probe]) => {
      const E = base(); const r1 = E.run(ddl); const bad = r1.find(x => !x.ok); if (bad) return { ddlError: bad.error.message };
      const out = E.run(script); const ok = out.every(x => x.ok);
      let res = null; if (probe && ok) { try { res = E.query(probe); } catch (e) { res = { error: e.message }; } }
      return { ok, res, err: ok ? null : out.find(x => !x.ok).error.message };
    };
    const want = T.tests.map(t => runTest(T.ref, t));
    return text => {
      if (!/create\s+table/i.test(text)) return { ok: false, msg: 'Write a CREATE TABLE statement.' };
      const fails = [];
      for (let i = 0; i < T.tests.length; i++) {
        const got = runTest(text, T.tests[i]);
        if (got.ddlError) return { ok: false, msg: `<div class="sqlerr">ERROR:  ${esc(got.ddlError)}</div>` };
        const w = want[i];
        let bad = got.ok !== w.ok;
        if (!bad && w.res) bad = !!(got.res.error || compare(got.res, w.res, false));
        if (bad) fails.push(`<li>${T.tests[i][2]}: expected <b>${w.ok ? 'accepted' : 'rejected'}</b>${w.res ? ` with ${w.res.rows.map(r => '(' + r.map(fv).join(', ') + ')').join(' ')}` : ''}, but your table ${got.ok ? (got.res && !got.res.error ? `gave ${got.res.rows.map(r => '(' + r.map(fv).join(', ') + ')').join(' ')}` : 'accepted it') : `rejected it (${esc(got.err)})`}.<div class="small muted"><code>${esc(T.tests[i][0])}</code></div></li>`);
      }
      return fails.length ? { ok: false, msg: `${T.tests.length - fails.length}/${T.tests.length} behaviour tests pass. Failing:<ul>${fails.slice(0, 4).join('')}</ul>${fails.length > 4 ? `<p class="small">…and ${fails.length - 4} more.</p>` : ''}` } : { ok: true, msg: `All ${T.tests.length} behaviour tests pass.` };
    };
  }

  function evalOn(E, text, spec) {
    try {
      if (spec.mode === 'script') {
        const C = E.clone(); const out = C.run(text); const bad = out.find(r => !r.ok);
        if (bad) return { error: bad.error.message };
        const r = C.query(spec.probe); return r;
      }
      return E.query(text);
    } catch (e) { return { error: e.message }; }
  }

  /* ---------- functional dependencies ----------
     attributes are single letters or names; an FD is [lhs array, rhs array] */
  function closure(X, F) {
    const c = new Set(X); let changed = true; const steps = [];
    while (changed) { changed = false; for (const [l, r] of F) if (l.every(a => c.has(a)) && r.some(a => !c.has(a))) { const add = r.filter(a => !c.has(a)); add.forEach(a => c.add(a)); steps.push({ fd: [l, r], add }); changed = true; } }
    return { set: c, steps };
  }
  const subsets = A => { const out = []; const n = A.length; for (let m = 1; m < (1 << n); m++) out.push(A.filter((_, i) => m & (1 << i))); return out.sort((a, b) => a.length - b.length); };
  function candidateKeys(A, F) {
    const keys = [];
    for (const S of subsets(A)) { if (keys.some(k => k.every(a => S.includes(a)))) continue; if (closure(S, F).set.size === A.length) keys.push(S); }
    return keys;
  }
  const isSuper = (X, A, F) => A.every(a => closure(X, F).set.has(a));
  // classify a relation: returns { keys, prime, nf: 1|2|3|'BCNF', viol2: [...], viol3: [...] }
  function normalForm(A, F) {
    const keys = candidateKeys(A, F); const prime = new Set(keys.flat());
    const fds = []; // split RHS into single attributes, nontrivial
    F.forEach(([l, r]) => r.forEach(a => { if (!l.includes(a)) fds.push([l, [a]]); }));
    const viol2 = [], viol3 = [], violB = [];
    fds.forEach(fd => {
      const [l, [a]] = fd; const sup = isSuper(l, A, F);
      if (!sup) violB.push(fd);
      if (!sup && !prime.has(a)) viol3.push(fd);
      if (!prime.has(a) && keys.some(k => l.every(x => k.includes(x)) && l.length < k.length)) viol2.push(fd);
    });
    // a partial dependency can also be implied (e.g. A→B, B→C with key AD: A→C is partial); check all proper subsets of keys
    keys.forEach(k => subsets(k).filter(s => s.length < k.length).forEach(s => { const cl = closure(s, F).set; A.filter(a => !prime.has(a) && cl.has(a) && !s.includes(a)).forEach(a => { if (!viol2.some(([l, [b]]) => b === a && l.join() === s.join())) viol2.push([s, [a], true]); }); }));
    const nf = viol2.length ? 1 : viol3.length ? 2 : violB.length ? 3 : 'BCNF';
    return { keys, prime, nf, viol2, viol3, violB, fds };
  }
  // minimal cover (for 3NF synthesis)
  function minCover(F) {
    let G = []; F.forEach(([l, r]) => r.forEach(a => { if (!l.includes(a)) G.push([l.slice(), [a]]); }));
    // remove extraneous LHS attributes
    G = G.map(([l, r]) => { let L = l.slice(); for (const a of l) { if (L.length < 2) break; const L2 = L.filter(x => x !== a); if (closure(L2, G).set.has(r[0])) L = L2; } return [L, r]; });
    // remove redundant FDs
    for (let i = G.length - 1; i >= 0; i--) { const rest = G.filter((_, j) => j !== i); if (closure(G[i][0], rest).set.has(G[i][1][0])) G = rest; }
    // dedupe
    const seen = new Set(); return G.filter(([l, r]) => { const k = l.slice().sort().join('') + '>' + r[0]; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  function synth3NF(A, F) {
    const G = minCover(F); const groups = new Map();
    G.forEach(([l, r]) => { const k = l.slice().sort().join(','); if (!groups.has(k)) groups.set(k, new Set(l)); r.forEach(a => groups.get(k).add(a)); });
    let rels = [...groups.values()].map(s => A.filter(a => s.has(a)));
    const keys = candidateKeys(A, F);
    if (!rels.some(R => keys.some(k => k.every(a => R.includes(a))))) rels.push(keys[0].slice());
    rels = rels.filter((R, i) => !rels.some((S, j) => j !== i && R.every(a => S.includes(a)) && (S.length > R.length || j < i)));
    return rels;
  }
  // lossless test for a binary split R1, R2: the common attributes determine R1 or R2
  function losslessBinary(R1, R2, F) { const c = R1.filter(a => R2.includes(a)); if (!c.length) return false; const cl = closure(c, F).set; return R1.every(a => cl.has(a)) || R2.every(a => cl.has(a)); }
  // does X → Y hold in an instance? returns null or a violating pair of row indexes
  function fdViolation(rows, xi, yi) {
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
      if (xi.every(k => rows[i][k] === rows[j][k]) && yi.some(k => rows[i][k] !== rows[j][k])) return [i, j];
    }
    return null;
  }
  const fdStr = ([l, r], sep = '') => `${l.join(sep)} → ${r.join(sep)}`;
  const setStr = (a, sep = '') => a.join(sep);
  // parse a list of attribute groups such as "AB, CD" or "{A,B} {C}" given known attribute names
  function parseGroups(s, attrs) {
    const single = attrs.every(a => a.length === 1);
    const parts = String(s).split(single ? /[;,|\n]+|\}\s*\{?/ : /[;|\n]+|\}\s*,?\s*\{?/).map(x => x.replace(/[{}()]/g, '').trim()).filter(Boolean);
    return parts.map(p => single ? [...p.toUpperCase().replace(/[^A-Z]/g, '')] : p.split(/[\s,]+/).filter(Boolean).map(x => x.toLowerCase()));
  }
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x)) && new Set(a).size === a.length;
  const sameGroups = (got, want) => got.length === want.length && want.every(w => got.some(g => sameSet(g, w))) && got.every(g => want.some(w => sameSet(g, w)));

  return { NAMES, CITIES, SCEN, build, fromSql, relHTML, tableHTML, dbHTML, resultHTML, runHTML, compare, sameVal, sqlTask, ddlCheck, closure, candidateKeys, isSuper, normalForm, minCover, synth3NF, losslessBinary, fdViolation, fdStr, setStr, parseGroups, sameSet, sameGroups, subsets, sq, day, fv };
})();
