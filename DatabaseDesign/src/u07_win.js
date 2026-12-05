/* UNIT 7 — Window functions */
(() => {
  const salesSchema = '<p class="small muted">daily_sales(<u>store_id</u>, <u>sale_date</u>, units, coupon_code): one row per store per <b>recorded</b> day. Some calendar days are missing.</p>';
  const r2 = v => v === null ? 'NULL' : typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);
  const ckVal = v => v === null ? (s => /^\s*null\s*$/i.test(s)) : typeof v === 'number' ? ck.num(v, Number.isInteger(v) ? 0.001 : 0.011) : (s => String(s).trim().replace(/^'(.*)'$/, '$1') === String(v));

  const FRAMES = [
    ['run', 'ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW', 'every row from the start of the partition through the current row'],
    ['r2', 'ROWS BETWEEN 2 PRECEDING AND CURRENT ROW', 'the current row and the 2 recorded rows before it'],
    ['r1', 'ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING', 'the previous, current and next recorded rows'],
    ['g2', "RANGE BETWEEN INTERVAL '2 days' PRECEDING AND CURRENT ROW", 'rows whose date is within 2 calendar days before the current date (missing dates simply contribute nothing)'],
    ['def', '', 'no frame clause with ORDER BY: RANGE UNBOUNDED PRECEDING to CURRENT ROW (a running total; ties on the order key are included together)'],
    ['all', null, 'no ORDER BY: the whole partition'],
  ];
  const overOf = (f, part = true) => `OVER (${part ? 'PARTITION BY store_id' : ''}${f[1] === null ? '' : `${part ? ' ' : ''}ORDER BY sale_date${f[1] ? ' ' + f[1] : ''}`})`;
  // indices (within the ordered partition rows P) that form row i's frame
  function frameIdx(f, P, i) {
    const d = P.map(r => SQL.dayNum(r[1]));
    switch (f[0]) {
      case 'run': case 'def': return range(0, i + 1);
      case 'r2': return range(Math.max(0, i - 2), i + 1);
      case 'r1': return range(Math.max(0, i - 1), Math.min(P.length, i + 2));
      case 'g2': return range(0, P.length).filter(j => d[j] >= d[i] - 2 && d[j] <= d[i]);
      default: return range(0, P.length);
    }
  }
  const salesE = (stores, per) => DB.build('sales', { stores, perStore: per });

  function contestDB() {
    const names = R.sample(['Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal'], R.int(6, 7)).sort();
    const pts = names.map(() => R.pick([40, 50, 50, 60, 70, 70, 80]));
    if (new Set(pts).size === pts.length) pts[1] = pts[0];
    const src = `CREATE TABLE contest (name text PRIMARY KEY, points integer NOT NULL);\nINSERT INTO contest VALUES ${names.map((n, i) => `('${n}', ${pts[i]})`).join(', ')};`;
    const E = DB.fromSql(src); E.dataSql = src; return E;
  }

  function writeTask() {
    return R.pick([
      () => ({ q: 'For every row: <b>store_id, sale_date, units</b> and the store\'s <b>running total of units</b> through that date. Order by store_id, sale_date.', ref: 'SELECT store_id, sale_date, units,\n  SUM(units) OVER (PARTITION BY store_id ORDER BY sale_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)\nFROM daily_sales ORDER BY store_id, sale_date;' }),
      () => ({ q: 'For every row: <b>store_id, sale_date</b> and the <b>average units over the current and 2 previous recorded days</b> of that store, rounded to 2 decimals. Order by store_id, sale_date.', ref: 'SELECT store_id, sale_date,\n  ROUND(AVG(units) OVER (PARTITION BY store_id ORDER BY sale_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2)\nFROM daily_sales ORDER BY store_id, sale_date;' }),
      () => ({ q: 'For every row: <b>store_id, sale_date, units</b>, the <b>units of the previous recorded day</b> of the same store (NULL for the first), and the <b>change</b> (units minus previous units). Order by store_id, sale_date.', ref: 'SELECT store_id, sale_date, units,\n  LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date),\n  units - LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date)\nFROM daily_sales ORDER BY store_id, sale_date;' }),
      () => ({ q: 'For every row: <b>store_id, sale_date</b>, the <b>previous recorded sale_date</b> of the same store, and the <b>number of days since</b> that date (NULL for each store\'s first row). Order by store_id, sale_date.', ref: 'SELECT store_id, sale_date,\n  LAG(sale_date) OVER (PARTITION BY store_id ORDER BY sale_date),\n  sale_date - LAG(sale_date) OVER (PARTITION BY store_id ORDER BY sale_date)\nFROM daily_sales ORDER BY store_id, sale_date;' }),
      () => ({ q: 'For every row: <b>store_id, sale_date, units</b> and the <b>store\'s total units over all its days</b> (the same value on each of its rows). Order by store_id, sale_date.', ref: 'SELECT store_id, sale_date, units, SUM(units) OVER (PARTITION BY store_id)\nFROM daily_sales ORDER BY store_id, sale_date;' }),
      () => ({ q: 'Rank each store\'s days by units, highest first, with <b>RANK</b> (ties share a rank, gaps after ties). Show <b>store_id, sale_date, units, rank</b>, ordered by store_id, rank, sale_date.', ref: 'SELECT store_id, sale_date, units, RANK() OVER (PARTITION BY store_id ORDER BY units DESC) AS rk\nFROM daily_sales ORDER BY store_id, rk, sale_date;' }),
      () => ({ q: 'Use a WITH query and a window function: show the <b>store_id, sale_date and units</b> of each store\'s <b>best day(s)</b> (highest units; keep all ties). Order by store_id, sale_date.', ref: 'WITH r AS (\n  SELECT store_id, sale_date, units, RANK() OVER (PARTITION BY store_id ORDER BY units DESC) AS rk\n  FROM daily_sales\n)\nSELECT store_id, sale_date, units FROM r WHERE rk = 1 ORDER BY store_id, sale_date;' }),
      () => ({ q: 'Show the <b>store_id, sale_date and units</b> of every day whose units are <b>higher than on that store\'s previous recorded day</b>. (A window function can\'t go in WHERE: compute it in a WITH query first.) Order by store_id, sale_date.', ref: 'WITH p AS (\n  SELECT store_id, sale_date, units, LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date) AS prev\n  FROM daily_sales\n)\nSELECT store_id, sale_date, units FROM p WHERE units > prev ORDER BY store_id, sale_date;', accept: r => r.rows.length > 0 }),
      () => ({ q: 'For every row: <b>store_id, sale_date</b> and the store\'s <b>total units over the last 3 calendar days</b> (the current date and the 2 days before it; missing dates count as nothing). Order by store_id, sale_date.', ref: "SELECT store_id, sale_date,\n  SUM(units) OVER (PARTITION BY store_id ORDER BY sale_date RANGE BETWEEN INTERVAL '2 days' PRECEDING AND CURRENT ROW)\nFROM daily_sales ORDER BY store_id, sale_date;" }),
      () => ({ q: 'Number each store\'s recorded days 1, 2, 3, … in date order. Show <b>store_id, sale_date</b> and the number. Order by store_id, sale_date.', ref: 'SELECT store_id, sale_date, ROW_NUMBER() OVER (PARTITION BY store_id ORDER BY sale_date)\nFROM daily_sales ORDER BY store_id, sale_date;' }),
      () => ({ q: 'Split <b>all rows</b> into <b>2 buckets</b> with NTILE by units, highest first (break ties by store_id, then sale_date). Show <b>store_id, sale_date, units, bucket</b>, ordered by bucket, units DESC, store_id, sale_date.', ref: 'SELECT store_id, sale_date, units, NTILE(2) OVER (ORDER BY units DESC, store_id, sale_date) AS b\nFROM daily_sales ORDER BY b, units DESC, store_id, sale_date;' }),
      () => ({ scen: 'games', q: 'For every score: <b>score_id, player_id, points</b> and the player\'s <b>best points so far</b> (by played_on, then score_id). Order by player_id, played_on, score_id.', ref: 'SELECT score_id, player_id, points,\n  MAX(points) OVER (PARTITION BY player_id ORDER BY played_on, score_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)\nFROM score ORDER BY player_id, played_on, score_id;' }),
      () => ({ scen: 'games', q: 'Rank all scores by points, highest first, with <b>DENSE_RANK</b>. Show <b>score_id, points, dense rank</b>, ordered by points DESC, score_id.', ref: 'SELECT score_id, points, DENSE_RANK() OVER (ORDER BY points DESC)\nFROM score ORDER BY points DESC, score_id;' }),
    ])();
  }

  const FACTS = [
    ['A window function keeps one output row per input row.', true, 'Unlike GROUP BY, which collapses each group into one row.'],
    ['PARTITION BY restarts the calculation for each partition.', true, 'Each store gets its own running total, LAG chain, ranks, …'],
    ['The ORDER BY inside OVER also sorts the query\'s output.', false, 'Window ORDER BY sets the sequence for the calculation only. Use an outer ORDER BY to sort the display.'],
    ['ROWS BETWEEN 2 PRECEDING AND CURRENT ROW covers the last 3 calendar days.', false, 'It covers the last 3 <b>recorded rows</b>. If dates are missing, they can span more days. A RANGE frame with INTERVAL measures calendar distance.'],
    ["RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW can include fewer than 7 rows.", true, 'It includes only the rows whose dates fall in the window; missing dates contribute nothing.'],
    ['LAG(units) uses the window frame.', false, 'LAG uses the partition and its ORDER BY, but not the frame.'],
    ['LAG returns NULL for the first row of each partition (unless a default is given).', true, 'There is no previous row.'],
    ['With ORDER BY but no frame clause, SUM(…) OVER gives a running total.', true, 'The default frame is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW (rows tied on the order key are included together).'],
    ['Without ORDER BY in OVER, SUM(units) OVER (PARTITION BY store_id) is the store\'s total on every row.', true, 'The frame is then the whole partition.'],
    ['RANK leaves gaps after ties; DENSE_RANK does not.', true, '50, 50, 40 → RANK 1, 1, 3 and DENSE_RANK 1, 1, 2.'],
    ['ROW_NUMBER gives tied rows the same number.', false, 'ROW_NUMBER numbers rows 1, 2, 3, …; with ties, which tied row gets which number is arbitrary unless the order is made unique.'],
    ['ROW_NUMBER, RANK and NTILE only make sense with a stated order.', true, 'Their results depend on the ORDER BY inside OVER (and the partition).'],
    ['A window function may be used directly in WHERE.', false, 'Window functions are computed after WHERE. Compute them in a CTE (or subquery) and filter in the outer query.'],
    ['NTILE(4) puts rows into 4 buckets whose sizes differ by at most one.', true, 'Earlier buckets get the extra rows when the count does not divide evenly.'],
    ['A GROUP BY query and a window query over the same table always return the same number of rows.', false, 'GROUP BY returns one row per group; a window query keeps every input row.'],
    ['LAG(units) OVER (ORDER BY sale_date) returns the units of the previous calendar day.', false, 'It returns the previous <b>recorded row</b>; if a date is missing, that row may be several days earlier. Compare with LAG(sale_date).'],
    ['NTILE(3) over 7 rows gives buckets of sizes 2, 2, 3.', false, 'The extra rows go to the earlier buckets: 3, 2, 2.'],
    ['RANK() OVER (ORDER BY points DESC) on points 80, 70, 70, 60 gives 1, 2, 2, 3.', false, 'RANK leaves a gap after ties: 1, 2, 2, 4. DENSE_RANK gives 1, 2, 2, 3.'],
    ['Adding PARTITION BY store_id makes a window query return one row per store.', false, 'Partitions restart the calculation; every input row is still returned.'],
    ['SUM(units) OVER (PARTITION BY store_id ORDER BY sale_date) with ROWS UNBOUNDED PRECEDING and with the default frame differ when two rows tie on sale_date.', true, 'The default RANGE frame includes all peers (ties) of the current row; ROWS stops at the current row.'],
  ];

  defUnit({
    id: 'win', num: 7, exam: 2, title: 'Window functions', sub: 'OVER, PARTITION BY, window ORDER BY, ROWS vs RANGE frames, running totals and moving averages, LAG, ROW_NUMBER / RANK / NTILE',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Tell a grouped summary (fewer rows) from a window result (every row kept). (2) Read and <b>write</b> OVER with PARTITION BY, ORDER BY and a ROWS frame: running totals, recent-row averages. (3) LAG for the previous recorded row. (4) ROWS vs a date RANGE frame when dates are missing. (5) ROW_NUMBER, RANK, NTILE depend on the stated order. (6) Filter on a window result with a CTE.</div>
<h2>Syntax</h2>
${code(`SUM(units) OVER (
  PARTITION BY store_id          -- restart for each store
  ORDER BY sale_date             -- sequence inside the partition
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW   -- the frame
) AS running_units

AVG(units) OVER (PARTITION BY store_id ORDER BY sale_date
                 ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS last_three_recorded_avg

LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date)   -- previous recorded row`)}
<table><tr><th>Piece</th><th>Meaning</th></tr>
<tr><td>PARTITION BY</td><td>Split rows into independent groups (no collapsing)</td></tr>
<tr><td>ORDER BY (inside OVER)</td><td>Sequence within the partition, for frames, LAG and ranking. It does <b>not</b> sort the output.</td></tr>
<tr><td>ROWS … PRECEDING</td><td>Counts <b>recorded rows</b></td></tr>
<tr><td>RANGE INTERVAL '…' PRECEDING</td><td>Measures <b>elapsed date distance</b>: missing dates contribute nothing</td></tr>
<tr><td>No frame clause, with ORDER BY</td><td>RANGE UNBOUNDED PRECEDING to CURRENT ROW: running total (ties included together)</td></tr>
<tr><td>No ORDER BY</td><td>The whole partition</td></tr>
<tr><td>LAG / LEAD</td><td>Previous / next row in the window order; uses no frame; NULL when there is none</td></tr>
<tr><td>ROW_NUMBER / RANK / DENSE_RANK / NTILE(n)</td><td>1,2,3,… / ties share, gaps after / ties share, no gaps / n nearly equal buckets</td></tr></table>
<div class="box warn"><b>ROWS vs RANGE with missing dates.</b> Dates 3/1, 3/2, 3/5: at 3/5, ROWS 2 PRECEDING covers all three rows, but RANGE INTERVAL '2 days' PRECEDING covers only 3/3–3/5, so only the 3/5 row.</div>
<div class="box good"><b>Filtering on a window value.</b> Window functions run after WHERE, so compute them in a WITH query, then filter outside:${code(`WITH r AS (SELECT store_id, sale_date, units,
                  RANK() OVER (PARTITION BY store_id ORDER BY units DESC) AS rk
           FROM daily_sales)
SELECT * FROM r WHERE rk = 1;`)}</div>`,
    explore: [
      {
        title: 'Frame visualizer', desc: 'Pick a function and a frame, then click a row: its frame is shaded. Notice how ROWS and RANGE differ where dates are missing.',
        mount(el) {
          const FN = ['SUM', 'AVG', 'COUNT', 'MAX'];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><label class="inline">function <select class="fn">${FN.map(f => `<option>${f}</option>`).join('')}</select></label><label class="inline">frame <select class="fr">${FRAMES.map((f, i) => `<option value="${i}">${f[1] === null ? '(no ORDER BY)' : f[1] || '(ORDER BY, no frame clause)'}</option>`).join('')}</select></label></div><div class="sqlv"></div><div class="out"></div>`;
          let E, cur = 2;
          const draw = () => {
            const fn = $('.fn', el).value, f = FRAMES[+$('.fr', el).value];
            const sql = `SELECT store_id, sale_date, units,\n  ${fn}(units) ${overOf(f)} AS w\nFROM daily_sales ORDER BY store_id, sale_date;`;
            $('.sqlv', el).innerHTML = code(esc(sql));
            const r = E.query(sql); const rows = r.rows;
            const cs = rows[cur][0]; const P = rows.filter(x => x[0] === cs); const off = rows.indexOf(P[0]);
            const fr = new Set(frameIdx(f, P, cur - off).map(j => j + off));
            $('.out', el).innerHTML = `<div class="stepnote">Row ${cur + 1} (store ${cs}, ${rows[cur][1]}): the frame is ${f[2]}. ${fn}(units) over ${fr.size} row(s) = <b>${DB.fv(rows[cur][3])}</b>.</div>` + DB.relHTML('', r.cols, rows, { rowNums: true, rowCls: (i) => (i === cur ? 'cur ' : '') + (fr.has(i) ? 'frame' : '') + (rows[i][0] !== cs ? ' gone' : ''), rowAttr: i => `data-i="${i}" style="cursor:pointer"` });
            $$('tr[data-i]', el).forEach(tr => tr.onclick = () => { cur = +tr.dataset.i; draw(); });
          };
          const fresh = () => { E = salesE(2, R.int(5, 6)); cur = 3; draw(); };
          $$('select', el).forEach(s => s.onchange = draw);
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'ROW_NUMBER, RANK, DENSE_RANK, NTILE', desc: 'The same ordering with ties, four ways. Change the number of NTILE buckets.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button>${slider('NTILE buckets', 2, 4, 3)}</div><div class="sqlv"></div><div class="out"></div>`;
          let E, n = 3;
          const draw = () => {
            const sql = `SELECT name, points,\n  ROW_NUMBER() OVER (ORDER BY points DESC, name) AS row_number,\n  RANK()       OVER (ORDER BY points DESC) AS rank,\n  DENSE_RANK() OVER (ORDER BY points DESC) AS dense_rank,\n  NTILE(${n})     OVER (ORDER BY points DESC, name) AS ntile\nFROM contest ORDER BY points DESC, name;`;
            $('.sqlv', el).innerHTML = code(esc(sql));
            const r = E.query(sql);
            $('.out', el).innerHTML = DB.resultHTML(r, { rowCls: (i, row) => i > 0 && r.rows[i - 1][1] === row[1] ? 'hl1' : (i + 1 < r.rows.length && r.rows[i + 1][1] === row[1] ? 'hl1' : '') }) + '<p class="small muted">Shaded rows are tied on points. ROW_NUMBER breaks ties by name only because <code>name</code> is in its ORDER BY.</p>';
          };
          const fresh = () => { E = contestDB(); draw(); };
          bindSlider($('label.inline', el), v => { n = v; draw(); });
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'GROUP BY vs window, LAG, and filtering', desc: 'Run each example on the same data. Compare row counts, see LAG, and see why a window value needs a CTE before you filter on it.',
        mount(el) {
          const EX = [
            ['GROUP BY: one row per store', 'SELECT store_id, SUM(units) AS total\nFROM daily_sales GROUP BY store_id ORDER BY store_id;'],
            ['Window: every row kept', 'SELECT store_id, sale_date, units,\n  SUM(units) OVER (PARTITION BY store_id) AS store_total\nFROM daily_sales ORDER BY store_id, sale_date;'],
            ['LAG', 'SELECT store_id, sale_date, units,\n  LAG(sale_date) OVER (PARTITION BY store_id ORDER BY sale_date) AS prev_date,\n  LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date) AS prev_units\nFROM daily_sales ORDER BY store_id, sale_date;'],
            ['Window in WHERE (error)', 'SELECT store_id, sale_date, units\nFROM daily_sales\nWHERE RANK() OVER (PARTITION BY store_id ORDER BY units DESC) = 1;'],
            ['CTE, then filter', 'WITH r AS (\n  SELECT store_id, sale_date, units,\n    RANK() OVER (PARTITION BY store_id ORDER BY units DESC) AS rk\n  FROM daily_sales\n)\nSELECT store_id, sale_date, units FROM r WHERE rk = 1 ORDER BY store_id;'],
            ['Window order ≠ output order', 'SELECT store_id, sale_date, units,\n  SUM(units) OVER (PARTITION BY store_id ORDER BY sale_date) AS running\nFROM daily_sales ORDER BY units DESC, store_id, sale_date;'],
          ];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button>${EX.map((x, i) => `<button class="btn sm ex" data-i="${i}">${x[0]}</button>`).join('')}</div><div class="dbv"></div><textarea class="sqlin" rows="6" spellcheck="false"></textarea><div class="controls"><button class="btn primary run">▶ Run</button></div><div class="out"></div>`;
          let E; const ta = $('textarea', el);
          const run = () => { $('.out', el).innerHTML = DB.runHTML(E, ta.value); };
          const fresh = () => { E = salesE(2, R.int(3, 4)); $('.dbv', el).innerHTML = DB.dbHTML(E); run(); };
          $$('.ex', el).forEach(b => b.onclick = () => { ta.value = EX[+b.dataset.i][1]; run(); });
          $('.run', el).onclick = run; ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
          ta.value = EX[0][1]; $('.newg', el).onclick = fresh; fresh();
        }
      },
    ],
    practice: [
      {
        id: 'frame', title: 'Compute a window value', gen() {
          const E = salesE(2, R.int(4, 6));
          const f = R.pick(FRAMES), fn = R.pick(['SUM', 'SUM', 'AVG', 'COUNT', 'MAX']);
          const sql = `SELECT store_id, sale_date, units,\n  ${fn}(units) ${overOf(f)} AS w\nFROM daily_sales ORDER BY store_id, sale_date;`;
          const r = E.query(sql); const idx = R.sample(range(r.rows.length), 3).sort((a, b) => a - b);
          return {
            prompt: salesSchema + DB.tableHTML(E, 'daily_sales', { rowNums: true }) + code(esc(sql)),
            parts: [{ type: 'fields', q: 'Give w for these rows (numbered as in the table above; round to 2 decimals).', fields: idx.map(i => ({ label: `row ${i + 1}`, w: 5, answer: r2(r.rows[i][3]), check: ckVal(r.rows[i][3]) })) }],
            solution: `<p>The frame is ${f[2]}, within each store.</p>${DB.resultHTML(r, { rowNums: true, rowCls: i => idx.includes(i) ? 'hl1' : '' })}`
          };
        }
      },
      {
        id: 'rowsrange', title: 'ROWS vs RANGE with missing dates', gen() {
          let E, rows, i, a, b, k;
          for (let t = 0; t < 60; t++) {
            E = salesE(1, R.int(5, 6)); k = R.int(1, 2);
            a = E.query(`SELECT sale_date, units, SUM(units) OVER (ORDER BY sale_date ROWS BETWEEN ${k} PRECEDING AND CURRENT ROW) FROM daily_sales ORDER BY sale_date`).rows;
            b = E.query(`SELECT SUM(units) OVER (ORDER BY sale_date RANGE BETWEEN INTERVAL '${k} days' PRECEDING AND CURRENT ROW) FROM daily_sales ORDER BY sale_date`).rows;
            const diff = range(k, a.length).filter(j => a[j][2] !== b[j][0]);
            if (diff.length) { i = R.pick(diff); break; }
            if (t > 40) { i = R.int(k, a.length - 1); break; }
          }
          rows = a;
          return {
            prompt: salesSchema + DB.tableHTML(E, 'daily_sales', { rowNums: true }) + `<p>A: <code>SUM(units) OVER (ORDER BY sale_date ROWS BETWEEN ${k} PRECEDING AND CURRENT ROW)</code><br>B: <code>SUM(units) OVER (ORDER BY sale_date RANGE BETWEEN INTERVAL '${k} days' PRECEDING AND CURRENT ROW)</code></p>`,
            parts: [{ type: 'fields', q: `Values on row ${i + 1} (${rows[i][0]}):`, fields: [{ label: 'A (ROWS)', w: 4, answer: String(rows[i][2]), check: ck.int(rows[i][2]) }, { label: 'B (RANGE)', w: 4, answer: String(b[i][0]), check: ck.int(b[i][0]) }] }],
            solution: `<p>ROWS ${k} PRECEDING: the current row and the ${k} recorded row(s) before it, whatever their dates. RANGE INTERVAL '${k} days': only rows dated ${SQL.fromDay(SQL.dayNum(rows[i][0]) - k)} through ${rows[i][0]}.</p>${DB.relHTML('', ['sale_date', 'units', 'A (ROWS)', 'B (RANGE)'], rows.map((r, j) => [r[0], r[1], r[2], b[j][0]]), { rowNums: true, rowCls: j => j === i ? 'hl1' : '' })}`
          };
        }
      },
      {
        id: 'rank', title: 'ROW_NUMBER, RANK, DENSE_RANK, NTILE', gen() {
          const E = contestDB(); const n = R.int(2, 3);
          const sql = `SELECT name, points,\n  ROW_NUMBER() OVER (ORDER BY points DESC, name) AS rn,\n  RANK() OVER (ORDER BY points DESC) AS rk,\n  DENSE_RANK() OVER (ORDER BY points DESC) AS dr,\n  NTILE(${n}) OVER (ORDER BY points DESC, name) AS nt\nFROM contest;`;
          const r = E.query(sql + ''); const sorted = r.rows.slice().sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
          const tied = sorted.filter(x => sorted.filter(y => y[1] === x[1]).length > 1);
          const row = R.chance(0.7) && tied.length ? R.pick(tied.filter(x => x !== sorted[0]).length ? tied.filter(x => x !== sorted[0]) : tied) : R.pick(sorted);
          return {
            prompt: DB.tableHTML(E, 'contest') + code(esc(sql)),
            parts: [{ type: 'fields', q: `Values for <b>${row[0]}</b>:`, fields: [['rn', 2], ['rk', 3], ['dr', 4], ['nt', 5]].map(([l, j]) => ({ label: l, w: 3, answer: String(row[j]), check: ck.int(row[j]) })) }],
            solution: `${DB.relHTML('', r.cols, sorted, { rowCls: (i, x) => x === row ? 'hl1' : '' })}<p>RANK: 1 + the number of rows with more points. DENSE_RANK: the position of the distinct points value. NTILE(${n}) splits ${sorted.length} rows into ${n} buckets of sizes ${range(n).map(k => Math.floor(sorted.length / n) + (k < sorted.length % n ? 1 : 0)).join(', ')}.</p>`
          };
        }
      },
      {
        id: 'lag', title: 'LAG and LEAD', gen() {
          const E = salesE(2, R.int(3, 5));
          const [expr, what] = R.pick([['LAG(units)', 'units of the previous recorded row'], ['LAG(sale_date)', 'date of the previous recorded row'], ['LEAD(units)', 'units of the next recorded row'], ['units - LAG(units)', 'change from the previous recorded row'], ['LAG(units, 2)', 'units two recorded rows back']]);
          const part = R.chance(0.75);
          const sql = `SELECT store_id, sale_date, units,\n  ${expr.replace(/(LAG|LEAD)\(([^)]*)\)/, `$1($2) OVER (${part ? 'PARTITION BY store_id ' : ''}ORDER BY ${part ? 'sale_date' : 'store_id, sale_date'})`)} AS x\nFROM daily_sales ORDER BY store_id, sale_date;`;
          const r = E.query(sql); const per = r.rows.length; const firstOf2 = r.rows.findIndex(x => x[0] !== r.rows[0][0]);
          const idx = R.shuffle([firstOf2, ...R.sample(range(per).filter(i => i !== firstOf2), 2)]).slice(0, 3).sort((a, b) => a - b);
          return {
            prompt: salesSchema + DB.tableHTML(E, 'daily_sales', { rowNums: true }) + code(esc(sql)),
            parts: [{ type: 'fields', q: 'Give x for these rows (write NULL when there is no value; dates as YYYY-MM-DD).', fields: idx.map(i => ({ label: `row ${i + 1}`, w: 8, answer: r.rows[i][3] === null ? 'NULL' : DB.fv(r.rows[i][3]), check: ckVal(r.rows[i][3]) })) }],
            solution: `<p>x is the ${what}${part ? ' within the same store (PARTITION BY restarts the chain, so each store\'s first row has no previous row)' : ' with <b>no PARTITION BY</b>: the sequence runs across stores, so store 2\'s first row sees store 1\'s last row'}.</p>${DB.resultHTML(r, { rowNums: true, rowCls: i => idx.includes(i) ? 'hl1' : '' })}`
          };
        }
      },
      {
        id: 'rowcount', title: 'Grouped vs window: how many rows?', gen() {
          const E = salesE(R.int(2, 3), R.int(3, 5));
          const Q = R.shuffle([
            'SELECT store_id, SUM(units) FROM daily_sales GROUP BY store_id',
            'SELECT store_id, SUM(units) OVER (PARTITION BY store_id) FROM daily_sales',
            'SELECT DISTINCT store_id, SUM(units) OVER (PARTITION BY store_id) FROM daily_sales',
            'SELECT COUNT(*) FROM daily_sales',
            'SELECT COUNT(*) OVER () FROM daily_sales',
            'SELECT store_id, coupon_code, COUNT(*) FROM daily_sales GROUP BY store_id, coupon_code',
          ]).slice(0, 3);
          const n = Q.map(q => E.query(q).rows.length);
          return {
            prompt: salesSchema + DB.tableHTML(E, 'daily_sales'),
            parts: [{ type: 'fields', q: 'How many rows does each query return?', layout: 'col', fields: Q.map((q, i) => ({ label: `<code>${esc(q)}</code>`, w: 3, answer: String(n[i]), check: ck.int(n[i]) })) }],
            solution: `<ul>${Q.map((q, i) => `<li><code>${esc(q)}</code>: <b>${n[i]}</b>. ${/OVER/.test(q) ? (/DISTINCT/.test(q) ? 'The window keeps every row; DISTINCT then removes the repeated (store, total) rows.' : 'A window keeps every input row.') : /GROUP BY/.test(q) ? 'One row per group.' : 'Aggregate without GROUP BY: one row.'}</li>`).join('')}</ul>`
          };
        }
      },
      {
        id: 'write', title: 'Write SQL: window functions', gen() {
          const T = writeTask(); const scen = T.scen || 'sales';
          const task = DB.sqlTask({ scen, ref: T.ref, tables: DB.SCEN[scen].tables, opts: scen === 'sales' ? { stores: R.int(2, 3), perStore: R.int(4, 5) } : undefined, accept: r => r.rows.length > 0 && (!T.accept || T.accept(r)) });
          return { prompt: (scen === 'sales' ? salesSchema : '') + DB.dbHTML(task.E), parts: [task.part(T.q)], solution: `<p>Reference query:</p>${code(esc(T.ref))}<p>Result on the shown data:</p>${DB.resultHTML(task.refRes)}` };
        }
      },
      {
        id: 'facts', title: 'True or false: window functions', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
