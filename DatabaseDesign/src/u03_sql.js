/* UNIT 3 — Basic SQL queries */
(() => {
  const q3 = v => v === null ? 'NULL' : v ? 'TRUE' : 'FALSE';
  const and3 = (a, b) => a === false || b === false ? false : a === null || b === null ? null : true;
  const or3 = (a, b) => a === true || b === true ? true : a === null || b === null ? null : false;
  const not3 = a => a === null ? null : !a;
  const memberTbl = E => DB.tableHTML(E, 'member');
  const libSchema = `<p class="small muted">member(<u>member_id</u>, name, city) · item(<u>item_id</u>, label, category) · checkout(<u>checkout_id</u>, member_id → member, item_id → item, checked_out_on, returned_on)</p>`;
  const lit = v => typeof v === 'string' ? `'${v}'` : v;

  /* WHERE clauses with the classic traps; each returns {sql, why} over member(member_id, name, city) */
  function randWhere(E) {
    const t = E.table('member'); const cities = [...new Set(t.rows.map(r => r[2]).filter(Boolean))];
    const c1 = R.pick(cities.length ? cities : DB.CITIES), c2 = R.pick(DB.CITIES.filter(c => c !== c1));
    const k = R.int(2, 4);
    return R.pick([
      { sql: `city <> '${c1}'`, why: `Rows with city = NULL are <b>not</b> returned: NULL <> '${c1}' is unknown, and WHERE keeps only true.` },
      { sql: `NOT (city = '${c1}')`, why: 'NOT unknown is still unknown, so NULL cities are dropped here too.' },
      { sql: `city = '${c1}' OR city = '${c2}' AND member_id > ${k}`, why: `AND binds tighter than OR: this means city = '${c1}' OR (city = '${c2}' AND member_id > ${k}).` },
      { sql: `(city = '${c1}' OR city = '${c2}') AND member_id > ${k}`, why: 'The parentheses make the OR happen first, then the member_id test applies to both cities.' },
      { sql: `city IN ('${c1}', '${c2}')`, why: 'IN is a shorthand for = … OR = …; NULL cities never match.' },
      { sql: `city NOT IN ('${c1}', NULL)`, why: `x NOT IN ('${c1}', NULL) means x <> '${c1}' AND x <> NULL, and x <> NULL is unknown, so <b>no row</b> can be true.` },
      { sql: `city IS NULL OR member_id <= ${k}`, why: 'IS NULL is the only test that is true for a missing value.' },
      { sql: `city = NULL`, why: '= NULL is never true (it is unknown), so no rows. Use IS NULL.' },
      { sql: `member_id BETWEEN ${k - 1} AND ${k + 1} AND city IS NOT NULL`, why: 'BETWEEN includes both endpoints.' },
      { sql: `name LIKE '${R.pick(['A', 'B', 'C', 'D', 'E'])}%' OR city = '${c1}'`, why: "LIKE 'A%' matches names starting with A." },
    ]);
  }
  /* "Write SQL" templates: { scen, q, ref } built with parameters that exist in the shown data */
  function writeTask() {
    const T = R.pick([
      () => { const city = R.pick(DB.CITIES.slice(0, 3)); return { scen: 'library', q: `List the <b>name</b> of each member who lives in ${city}, in alphabetical order (break ties by member_id).`, ref: `SELECT name FROM member WHERE city = '${city}' ORDER BY name, member_id;` }; },
      () => ({ scen: 'library', q: 'List the <b>member_id and name</b> of members with no city recorded, ordered by member_id.', ref: 'SELECT member_id, name FROM member WHERE city IS NULL ORDER BY member_id;', accept: r => r.rows.length > 0 }),
      () => { const id = R.int(1, 4); return { scen: 'library', q: `List the <b>checkout_id and item_id</b> of the checkouts by member ${id} that have <b>not been returned</b>, ordered by checkout_id.`, ref: `SELECT checkout_id, item_id FROM checkout WHERE member_id = ${id} AND returned_on IS NULL ORDER BY checkout_id;` }; },
      () => { const lab = R.pick(['Camera', 'Tripod', 'Laptop', 'Atlas', 'Novel', 'Puzzle']); return { scen: 'library', q: `List the <b>member_id and name</b> of every member who has checked out an item labeled '${lab}'. Each member should appear once (any order).`, ref: `SELECT DISTINCT m.member_id, m.name FROM member AS m JOIN checkout AS c ON c.member_id = m.member_id JOIN item AS i ON i.item_id = c.item_id WHERE i.label = '${lab}';`, accept: r => r.rows.length > 0 }; },
      () => ({ scen: 'library', q: 'For every checkout that has not been returned, show the member\'s <b>name</b> and the item\'s <b>label</b>. Sort by name A–Z, then label Z–A, then checkout_id.', ref: 'SELECT m.name, i.label FROM checkout c JOIN member m ON m.member_id = c.member_id JOIN item i ON i.item_id = c.item_id WHERE c.returned_on IS NULL ORDER BY m.name ASC, i.label DESC, c.checkout_id;' }),
      () => ({ scen: 'library', q: 'List the <b>member_id and name</b> of members who have <b>never</b> checked anything out, ordered by member_id.', ref: 'SELECT m.member_id, m.name FROM member m LEFT JOIN checkout c ON c.member_id = m.member_id WHERE c.checkout_id IS NULL ORDER BY m.member_id;', opts: { maxC: 6 } }),
      () => { const cat = R.pick(['Tech', 'Book']); return { scen: 'library', q: `List the distinct <b>labels</b> of items in category '${cat}' that have been checked out at least once (any order).`, ref: `SELECT DISTINCT i.label FROM item i JOIN checkout c ON c.item_id = i.item_id WHERE i.category = '${cat}';` }; },
      () => { const d = DB.day('2026-10-01', R.int(3, 8)); return { scen: 'library', q: `List the <b>checkout_id, member_id and checked_out_on</b> of checkouts made on or after ${d} that are still out (not returned). Newest first, then by checkout_id.`, ref: `SELECT checkout_id, member_id, checked_out_on FROM checkout WHERE checked_out_on >= '${d}' AND returned_on IS NULL ORDER BY checked_out_on DESC, checkout_id;` }; },
      () => { const [a, b] = R.sample(['Junior', 'Senior', 'Sophomore'], 2); const lo = 100 + 3 * R.int(0, 2); return { scen: 'school', q: `List the <b>name and year</b> of students who are ${a}s or ${b}s <b>and</b> whose student_id is at least ${lo}. Order by student_id.`, ref: `SELECT name, year FROM student WHERE (year = '${a}' OR year = '${b}') AND student_id >= ${lo} ORDER BY student_id;` }; },
      () => ({ scen: 'school', q: 'List the <b>name</b> of each student who has at least one enrollment with <b>no grade yet</b> (grade is NULL). Each name once, alphabetical.', ref: 'SELECT DISTINCT s.name FROM student s JOIN enrollment e ON e.student_id = s.student_id WHERE e.grade IS NULL ORDER BY s.name;' }),
      () => ({ scen: 'school', q: 'Show the <b>student name, course title and grade</b> for every enrollment in a CS course (dept = \'CS\'). Order by title, then name.', ref: "SELECT s.name, c.title, e.grade FROM enrollment e JOIN student s ON s.student_id = e.student_id JOIN course c ON c.course_id = e.course_id WHERE c.dept = 'CS' ORDER BY c.title, s.name;" }),
      () => { const cat = R.pick(['Kitchen', 'Home', 'Office']); const p = R.pick([15, 20, 25]); return { scen: 'shop', q: `List the <b>name and price</b> of products in category '${cat}' that cost <b>less than ${p}</b>, most expensive first (break ties by product_id).`, ref: `SELECT name, price FROM product WHERE category = '${cat}' AND price < ${p} ORDER BY price DESC, product_id;` }; },
      () => { const d = DB.day('2026-11-01', R.int(4, 14)); return { scen: 'shop', q: `Show the customer <b>name</b> and <b>order_id</b> of every order placed on or after ${d}, ordered by order_id.`, ref: `SELECT c.name, o.order_id FROM orders o JOIN customer c ON c.customer_id = o.customer_id WHERE o.ordered_on >= '${d}' ORDER BY o.order_id;` }; },
    ])();
    return T;
  }

  const ROWMEAN = [
    ['SELECT m.name, c.checkout_id FROM member m JOIN checkout c ON c.member_id = m.member_id', 'one checkout, together with its member', ['one member', 'one item', 'one member–item pair, listed once']],
    ['SELECT DISTINCT m.member_id FROM member m JOIN checkout c ON c.member_id = m.member_id', 'one member who has at least one checkout', ['one checkout', 'one member, including members with no checkouts', 'one item that was checked out']],
    ['SELECT * FROM member, item', 'one (member, item) pair: every member paired with every item', ['one checkout', 'one member', 'one item that the member checked out']],
    ['SELECT i.label, c.returned_on FROM item i JOIN checkout c ON c.item_id = i.item_id', 'one checkout of an item', ['one item', 'one label', 'one member']],
    ['SELECT m.name FROM member m LEFT JOIN checkout c ON c.member_id = m.member_id', 'one checkout with its member, or one member with no checkouts', ['one member, exactly once', 'one checkout only', 'one item']],
    ['SELECT DISTINCT m.name, i.label FROM member m JOIN checkout c ON c.member_id = m.member_id JOIN item i ON i.item_id = c.item_id', 'one distinct (name, label) combination that occurs in some checkout', ['one checkout', 'one member', 'every member paired with every item']],
  ];
  const FACTS = [
    ['WHERE keeps the rows for which the condition is true; rows where it is unknown are dropped.', true, 'Only TRUE passes a WHERE.'],
    ['city = NULL is true for rows whose city is missing.', false, 'Comparing with NULL gives unknown. Use city IS NULL.'],
    ['AND binds more tightly than OR.', true, 'a OR b AND c means a OR (b AND c). Use parentheses.'],
    ['Without ORDER BY, SQL returns rows in primary-key order.', false, 'Row order is unspecified without ORDER BY.'],
    ['ORDER BY sorts ascending by default.', true, 'Write DESC for descending.'],
    ['DISTINCT removes duplicates of the whole selected row, not of the first column only.', true, 'SELECT DISTINCT name, city keeps two rows for Ana/Butte and Ana/Helena.'],
    ['Adding a record ID to the SELECT list can make otherwise identical rows distinct.', true, 'Two different members named Ana become two rows once member_id is selected.'],
    ['Joining on any two columns with the same data type gives a meaningful result.', false, 'c.item_id = m.member_id runs, but pairs unrelated rows. Join on the columns that express the relationship (FK = PK).'],
    ['In PostgreSQL, NULLs sort last in ascending order.', true, 'And first in descending order, unless you write NULLS FIRST/LAST.'],
    ['NULL AND FALSE is FALSE.', true, 'FALSE wins an AND no matter what the other side is.'],
    ['NULL OR TRUE is NULL.', false, 'TRUE wins an OR: the result is TRUE.'],
    ['NOT NULL (the logical value) is TRUE.', false, 'NOT unknown is unknown.'],
    ["String literals use single quotes, as in 'Camera'.", true, 'Double quotes are for identifiers (column/table names).'],
    ['SELECT DISTINCT name FROM member returns one row per member.', false, 'It returns one row per distinct name; two members named Ana collapse into one row.'],
    ['BETWEEN 2 AND 4 includes 2 and 4.', true, 'BETWEEN is inclusive on both ends.'],
    ['An INNER JOIN keeps members that have no checkouts.', false, 'Inner joins keep only matching pairs. A LEFT JOIN keeps unmatched left rows (with NULLs).'],
    ["x NOT IN (1, 2, NULL) is true when x = 3.", false, 'It means x <> 1 AND x <> 2 AND x <> NULL; the last part is unknown, so the whole thing is unknown.'],
  ];

  defUnit({
    id: 'sql', num: 3, exam: 1, title: 'Basic SQL queries', sub: 'SELECT, WHERE with AND/OR/NOT and NULL, JOIN … ON, DISTINCT, ORDER BY; write queries that the evaluator checks',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Write</b> SELECT … FROM … JOIN … ON … WHERE … ORDER BY queries for a stated question (one or two joins). (2) Predict which rows a WHERE keeps, with NULLs and mixed AND/OR. (3) Explain duplicates: what one result row represents, what DISTINCT does, why adding an ID changes the count. (4) Pick the join columns that express the relationship. (5) Use IS NULL / IS NOT NULL.</div>
<h2>Clause order and meaning</h2>
${code(`SELECT [DISTINCT] columns      -- 5. what to show (DISTINCT: whole-row duplicates removed)
FROM a AS x                    -- 1. start table, alias x
JOIN b AS y ON y.a_id = x.id   -- 2. pair rows that match (FK = PK)
WHERE condition                -- 3. keep rows where condition is TRUE
ORDER BY col [ASC|DESC], ...   -- 6. sort output (ASC default, NULLS LAST)`)}
<div class="box good"><b>Writing recipe.</b> (1) What does one output row represent? That decides the FROM/JOIN. (2) Join along foreign keys: <code>JOIN checkout c ON c.member_id = m.member_id</code>. (3) Put every filter in WHERE, with parentheses around OR groups. (4) Missing values: <code>IS NULL</code>. (5) "Each … once" → DISTINCT. (6) ORDER BY every key the question names, in order.</div>
<h2>NULL and three-valued logic</h2>
<table><tr><th>AND</th><th>T</th><th>F</th><th>U</th></tr><tr><th>T</th><td>T</td><td>F</td><td>U</td></tr><tr><th>F</th><td>F</td><td>F</td><td>F</td></tr><tr><th>U</th><td>U</td><td>F</td><td>U</td></tr></table>
<table><tr><th>OR</th><th>T</th><th>F</th><th>U</th></tr><tr><th>T</th><td>T</td><td>T</td><td>T</td></tr><tr><th>F</th><td>T</td><td>F</td><td>U</td></tr><tr><th>U</th><td>T</td><td>U</td><td>U</td></tr></table>
<p>NOT U = U. Any comparison with NULL (=, &lt;&gt;, &lt;, …) is U. <b>WHERE keeps only TRUE</b> (CHECK constraints, in contrast, reject only FALSE).</p>
<div class="box warn"><b>Traps.</b> <code>city &lt;&gt; 'Butte'</code> silently drops rows whose city is NULL. <code>= NULL</code> never matches; use IS NULL. <code>a OR b AND c</code> is <code>a OR (b AND c)</code>. <code>NOT IN (…, NULL)</code> is never true. A join repeats a member once per checkout, so SELECT name can show duplicates; DISTINCT name merges two <i>different</i> Anas, while DISTINCT member_id, name keeps them apart. Same data type is not enough for a join: <code>c.item_id = m.member_id</code> runs but means nothing. No ORDER BY means no guaranteed order.</div>
<h2>How Write SQL is graded</h2>
<p>Your query runs on the shown database and on 3 hidden variations (same tables, different rows). It must return the same rows (and, if the question asks for an order, the same order) every time. Column names don't matter, but the columns must be in the order listed. Use <b>▶ Run</b> to see your output before checking.</p>`,
    explore: [
      {
        title: 'Query the library', desc: 'Run the study guide\'s examples or your own query. The data is random; press New data to see how the same query behaves on other rows.',
        mount(el) {
          const EX = [
            ['Unreturned for member 1', 'SELECT checkout_id, item_id\nFROM checkout\nWHERE member_id = 1 AND returned_on IS NULL\nORDER BY checkout_id;'],
            ['Who borrowed a Camera', "SELECT DISTINCT m.member_id, m.name\nFROM member AS m\nJOIN checkout AS c ON c.member_id = m.member_id\nJOIN item AS i ON i.item_id = c.item_id\nWHERE i.label = 'Camera';"],
            ['NULL trap', "SELECT name, city FROM member WHERE city <> 'Butte';"],
            ['IS NULL', 'SELECT name FROM member WHERE city IS NULL;'],
            ['Wrong join column', 'SELECT m.name, c.checkout_id\nFROM member m JOIN checkout c ON c.item_id = m.member_id;'],
            ['Never borrowed', 'SELECT m.member_id, m.name\nFROM member m LEFT JOIN checkout c ON c.member_id = m.member_id\nWHERE c.checkout_id IS NULL;'],
          ];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button>${EX.map((x, i) => `<button class="btn sm ex" data-i="${i}">${x[0]}</button>`).join('')}</div><div class="dbv"></div><textarea class="sqlin" rows="5" spellcheck="false"></textarea><div class="controls"><button class="btn primary sm run">▶ Run</button></div><div class="sqlout out"></div>`;
          let E; const ta = $('textarea', el);
          const run = () => { $('.out', el).innerHTML = DB.runHTML(E, ta.value); };
          const fresh = () => { E = DB.build('library'); $('.dbv', el).innerHTML = DB.dbHTML(E); if (ta.value) run(); };
          $$('.ex', el).forEach(b => b.onclick = () => { ta.value = EX[+b.dataset.i][1]; run(); });
          $('.run', el).onclick = run; ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
          $('.newg', el).onclick = fresh; fresh(); ta.value = EX[0][1]; run();
        }
      },
      {
        title: 'Three-valued logic', desc: 'Set a and b to TRUE, FALSE or NULL (unknown) and see every combination, plus what WHERE and CHECK do with the result.',
        mount(el) {
          const V = [true, false, null];
          el.innerHTML = `<div class="controls">a = <span class="tog ta">${V.map((v, i) => `<button class="btn sm ${i === 2 ? 'on' : ''}" data-i="${i}">${q3(v)}</button>`).join('')}</span> &nbsp; b = <span class="tog tb">${V.map((v, i) => `<button class="btn sm ${i === 0 ? 'on' : ''}" data-i="${i}">${q3(v)}</button>`).join('')}</span></div><div class="out"></div>`;
          let a = null, b = true;
          const draw = () => {
            const rows = [['a AND b', and3(a, b)], ['a OR b', or3(a, b)], ['NOT a', not3(a)], ['a IS NULL', a === null], ['a = NULL', null]];
            $('.out', el).innerHTML = `<table class="tbl"><tr><th>expression</th><th>value</th><th>WHERE keeps the row?</th><th>CHECK accepts the row?</th></tr>${rows.map(([x, v]) => `<tr><td><code>${x}</code></td><td><b>${q3(v)}</b></td><td class="${v === true ? 'good' : 'bad'}">${v === true ? 'yes' : 'no'}</td><td class="${v === false ? 'bad' : 'good'}">${v === false ? 'no (rejected)' : 'yes'}</td></tr>`).join('')}</table><p class="small">WHERE needs TRUE. CHECK only rejects FALSE, so unknown (NULL) passes a CHECK: that is why <code>CHECK (quantity BETWEEN 1 AND 4)</code> needs a separate NOT NULL.</p>`;
          };
          $$('.ta button', el).forEach(x => x.onclick = () => { a = V[+x.dataset.i]; $$('.ta button', el).forEach(y => y.classList.toggle('on', y === x)); draw(); });
          $$('.tb button', el).forEach(x => x.onclick = () => { b = V[+x.dataset.i]; $$('.tb button', el).forEach(y => y.classList.toggle('on', y === x)); draw(); });
          draw();
        }
      },
      {
        title: 'Why joins repeat rows', desc: 'A join produces one row per matching pair. Toggle what you select and DISTINCT, and watch the row count.',
        mount(el) {
          const Q = [['SELECT m.name', 'name only'], ['SELECT DISTINCT m.name', 'DISTINCT name'], ['SELECT DISTINCT m.member_id, m.name', 'DISTINCT member_id, name'], ['SELECT m.member_id, m.name, c.checkout_id', 'name + checkout_id']];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><span class="tog">${Q.map((q, i) => `<button class="btn sm qb ${i === 0 ? 'on' : ''}" data-i="${i}">${q[1]}</button>`).join('')}</span></div><div class="out"></div>`;
          let E, k = 0;
          const draw = () => {
            const sql = `${Q[k][0]} FROM member m JOIN checkout c ON c.member_id = m.member_id ORDER BY 1`;
            const r = E.query(sql); const base = E.query('SELECT m.member_id FROM member m JOIN checkout c ON c.member_id = m.member_id');
            const names = E.table('member').rows.map(x => x[1]); const dupName = names.find((n, i) => names.indexOf(n) !== i);
            $('.out', el).innerHTML = `<div class="rels">${DB.tableHTML(E, 'member')}${DB.relHTML('checkout (ids)', ['checkout_id', 'member_id'], E.table('checkout').rows.map(x => [x[0], x[1]]))}</div><p><code>${esc(sql)}</code></p>${DB.resultHTML(r)}<div class="stepnote">The join has ${base.rows.length} rows: one per checkout. ${k === 0 ? 'A member with 3 checkouts shows up 3 times.' : k === 1 ? `DISTINCT name collapses repeats${dupName ? `, and it also merges the two different members named ${dupName}` : ''}.` : k === 2 ? 'Adding member_id keeps different members with the same name apart: one row per member who has a checkout.' : 'With checkout_id every row is distinct again: one row per checkout.'} → ${r.rows.length} row${r.rows.length === 1 ? '' : 's'}.</div>`;
          };
          const fresh = () => { E = DB.build('library', { minM: 5, maxM: 6 }); draw(); };
          $$('.qb', el).forEach(b => b.onclick = () => { k = +b.dataset.i; $$('.qb', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
          $('.newg', el).onclick = fresh; fresh();
        }
      },
    ],
    practice: [
      {
        id: 'write', title: 'Write SQL: SELECT / JOIN / WHERE / ORDER BY', gen() {
          const T = writeTask();
          const task = DB.sqlTask({ scen: T.scen, ref: T.ref, opts: T.opts, tables: DB.SCEN[T.scen].tables, accept: r => r.rows.length > 0 && (!T.accept || T.accept(r)) });
          return { prompt: `${DB.dbHTML(task.E)}`, parts: [task.part(T.q)], solution: `<p>Reference query:</p>${code(esc(T.ref))}<p>Result on the shown data:</p>${DB.resultHTML(task.refRes)}` };
        }
      },
      {
        id: 'where', title: 'Which rows does WHERE keep?', gen() {
          let E, w, r;
          for (let t = 0; t < 30; t++) { E = DB.build('library', { minM: 5, maxM: 6 }); w = randWhere(E); r = E.query(`SELECT member_id FROM member WHERE ${w.sql}`); if (r.rows.length > 0 || R.chance(0.25)) break; }
          const ids = r.rows.map(x => x[0]); const all = E.table('member').rows.map(x => x[0]);
          return {
            prompt: `${memberTbl(E)}<p><code>SELECT member_id, name FROM member WHERE ${esc(w.sql)};</code></p>`,
            parts: [{ type: 'multi', q: 'Select every member_id the query returns (select none if it returns no rows).', options: all.map(String), answer: all.map((x, i) => ids.includes(x) ? i : -1).filter(i => i >= 0), inline: true }],
            solution: `<p>${w.why}</p><p>Returned: ${ids.length ? ids.join(', ') : '<b>no rows</b>'}.</p>`
          };
        }
      },
      {
        id: 'logic', title: 'Three-valued logic', gen() {
          const V = [true, false, null];
          const a = R.pick(V), b = R.pick(V), c = R.pick(V);
          const forms = [
            ['a AND b', and3(a, b)], ['a OR b', or3(a, b)], ['NOT a', not3(a)], ['a AND (b OR c)', and3(a, or3(b, c))], ['a OR b AND c', or3(a, and3(b, c))], ['NOT (a AND b)', not3(and3(a, b))], ['(a OR b) AND c', and3(or3(a, b), c)],
          ];
          // bias toward expressions involving NULL
          const pool = forms.filter(([f, v]) => v === null || [a, b, c].includes(null));
          const [f, v] = R.pick(pool.length ? pool : forms);
          return {
            prompt: `<p>Let <b>a = ${q3(a)}</b>, <b>b = ${q3(b)}</b>, <b>c = ${q3(c)}</b> (NULL means unknown).</p>`,
            parts: [mcFixed(`<code>${f}</code> =`, ['TRUE', 'FALSE', 'NULL (unknown)'], v === true ? 0 : v === false ? 1 : 2, { inline: true }), YN(`Would <code>WHERE ${f}</code> keep the row?`, v === true), YN(`Would <code>CHECK (${f})</code> accept the row?`, v !== false)],
            solution: `<p><code>${f}</code> is <b>${q3(v)}</b>${f.includes('OR b AND') ? ' (AND binds tighter: a OR (b AND c))' : ''}. WHERE keeps only TRUE; CHECK rejects only FALSE.</p>`
          };
        }
      },
      {
        id: 'distinct', title: 'Duplicates, DISTINCT and joins', gen() {
          let E; for (let t = 0; t < 30; t++) { E = DB.build('library', { minM: 5, maxM: 6, minC: 6, maxC: 8 }); const nm = E.table('member').rows.map(r => r[1]); if (new Set(nm).size < nm.length || R.chance(0.3)) break; }
          const qs = ['SELECT m.name', 'SELECT DISTINCT m.name', 'SELECT DISTINCT m.member_id, m.name'].map(s => s + ' FROM member m JOIN checkout c ON c.member_id = m.member_id');
          const n = qs.map(s => E.query(s).rows.length);
          return {
            prompt: `${DB.dbHTML(E, ['member', 'checkout'])}`,
            parts: [{ type: 'fields', q: 'How many rows does each query return?', layout: 'col', fields: qs.map((s, i) => ({ label: `<code>${esc(s)}</code>`, w: 3, answer: String(n[i]), check: ck.int(n[i]) })) }],
            solution: `<p>The join has one row per checkout: <b>${n[0]}</b>. DISTINCT name keeps one row per <i>name</i>: <b>${n[1]}</b>. DISTINCT member_id, name keeps one row per <i>member</i> with a checkout: <b>${n[2]}</b>${n[2] > n[1] ? ' (more than DISTINCT name, because two different members share a name)' : ''}.</p>`
          };
        }
      },
      {
        id: 'joincol', title: 'Pick the right join condition', gen() {
          const cases = [
            ['member m', 'checkout c', 'the checkouts of each member', 'c.member_id = m.member_id', ['c.checkout_id = m.member_id', 'c.item_id = m.member_id', 'm.member_id = m.member_id']],
            ['checkout c', 'item i', 'the item of each checkout', 'i.item_id = c.item_id', ['i.item_id = c.checkout_id', 'i.item_id = c.member_id', 'c.item_id = c.item_id']],
            ['enrollment e', 'student s', 'the student of each enrollment', 's.student_id = e.student_id', ['s.student_id = e.course_id', 'e.student_id = e.student_id', 's.name = e.grade']],
            ['enrollment e', 'course c', 'the course of each enrollment', 'c.course_id = e.course_id', ['c.title = e.course_id', 'c.course_id = e.student_id', 'c.dept = e.grade']],
            ['orders o', 'customer c', 'the customer who placed each order', 'c.customer_id = o.customer_id', ['c.customer_id = o.order_id', 'o.customer_id = o.customer_id', 'c.name = o.ordered_on']],
            ['order_line l', 'product p', 'the product on each order line', 'p.product_id = l.product_id', ['p.product_id = l.order_id', 'p.price = l.quantity', 'l.product_id = l.order_id']],
          ];
          const [a, b, what, right, wrong] = R.pick(cases);
          return { prompt: `<p>Schemas: member(member_id, name, city), item(item_id, label), checkout(checkout_id, member_id, item_id, …), student(student_id, name), course(course_id, title, dept), enrollment(student_id, course_id, grade), customer(customer_id, name), orders(order_id, customer_id, ordered_on), product(product_id, price), order_line(order_id, product_id, quantity).</p>`, parts: [mcPart(`<code>SELECT … FROM ${a} JOIN ${b} ON ____</code> should pair ${what}. Fill the blank:`, `<code>${right}</code>`, wrong.map(w => `<code>${w}</code>`))], solution: `<p><code>${right}</code>: the foreign key on one side equals the primary key it references. Columns with the same type (like ${wrong[0]}) still run, but they pair unrelated rows.</p>` };
        }
      },
      {
        id: 'order', title: 'Predict ORDER BY output', gen() {
          const E = DB.build('library', { minM: 5, maxM: 6 });
          const keys = R.pick([['city', 'name'], ['city DESC', 'name'], ['name DESC', 'city'], ['city NULLS FIRST', 'name DESC'], ['name', 'city DESC']]);
          const sql = `SELECT member_id, name, city FROM member ORDER BY ${keys.join(', ')}, member_id`;
          const r = E.query(sql); const order = r.rows.map(x => x[0]);
          return {
            prompt: `${memberTbl(E)}<p><code>${esc(sql)};</code></p>`,
            parts: [{ type: 'fields', q: 'Give the member_ids in output order.', format: 'numbers separated by commas, e.g. 3, 1, 2', fields: [{ label: '', w: 18, answer: order.join(', '), check: s => (String(s).match(/\d+/g) || []).join(',') === order.join(',') }] }],
            solution: `<p>Sort by ${keys.join(', then ')}, then member_id. ${keys.some(k => k.startsWith('city')) ? 'PostgreSQL puts NULLs <b>last</b> in ascending order and <b>first</b> in descending order (unless NULLS FIRST/LAST says otherwise).' : ''}</p>${DB.resultHTML(r)}`
          };
        }
      },
      {
        id: 'rowmeans', title: 'What does one result row represent?', gen() {
          const [sql, right, wrong] = R.pick(ROWMEAN);
          return { prompt: libSchema + `<p><code>${esc(sql)}</code></p>`, parts: [mcPart('One row of this result represents', right, wrong)], solution: `<p>${right}. Decide this first when writing a query: it tells you which tables to join and whether duplicates are expected.</p>` };
        }
      },
      {
        id: 'facts', title: 'True or false: SQL basics', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
