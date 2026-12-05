/* UNIT 6 — Aggregates, GROUP BY, HAVING, FILTER, CTEs and views */
(() => {
  const salesSchema = '<p class="small muted">daily_sales(<u>store_id</u>, <u>sale_date</u>, units, coupon_code): one row per store per <b>recorded</b> day; coupon_code is NULL when no coupon was used.</p>';
  const r2 = v => v === null ? 'NULL' : String(Math.round(v * 100) / 100);
  const ckVal = v => v === null ? (s => /^\s*null\s*$/i.test(s)) : ck.num(v, 0.006 + (Number.isInteger(v) ? 0 : 0.005));

  /* a small table with NULLs for the COUNT/SUM/AVG drills */
  function ratingDB() {
    const n = R.int(6, 8), prods = R.sample(['lamp', 'mug', 'pen', 'rug'], R.int(2, 3)); const rows = [];
    for (let i = 1; i <= n; i++) rows.push([i, R.pick(prods), R.chance(0.3) ? null : R.int(1, 5)]);
    if (!rows.some(r => r[2] === null)) rows[R.int(0, n - 1)][2] = null;
    const src = `CREATE TABLE rating (rating_id integer PRIMARY KEY, product text NOT NULL, stars integer);\nINSERT INTO rating VALUES ${rows.map(r => `(${r[0]}, '${r[1]}', ${r[2] === null ? 'NULL' : r[2]})`).join(', ')};`;
    const E = DB.fromSql(src); E.dataSql = src; return E;
  }
  const AGG_EXPR = [
    ['COUNT(*)', 'counts every row, NULL or not'],
    ['COUNT(stars)', 'counts rows where stars is not NULL'],
    ['COUNT(DISTINCT stars)', 'counts different non-NULL values'],
    ['SUM(stars)', 'adds the non-NULL values'],
    ['AVG(stars)', 'sum of non-NULL values ÷ number of non-NULL values'],
    ['AVG(COALESCE(stars, 0))', 'turns NULL into 0 <i>before</i> averaging, so NULL rows count in the denominator'],
    ['MAX(stars) - MIN(stars)', 'range of the non-NULL values'],
    ['COUNT(*) - COUNT(stars)', 'number of rows with NULL stars'],
    ['SUM(stars) / COUNT(*)', 'integer ÷ integer is <b>integer division</b> in PostgreSQL (truncates), and NULL rows are in the denominator'],
  ];

  /* WHERE / HAVING / FILTER placement */
  const PLACE = [
    ['Ignore days with zero units completely: they should not count in any total.', 0, 'A row-level condition that should remove rows from every aggregate belongs in WHERE.'],
    ['Show only stores whose total units exceed 20.', 1, 'A condition on an aggregate (a group\'s total) belongs in HAVING.'],
    ['Next to each store\'s total units, also show how many days used a coupon, without changing the total.', 2, 'FILTER limits the input of one aggregate only; the other aggregates still see every row.'],
    ['Only consider sales made in March.', 0, 'A condition on each row\'s date: WHERE.'],
    ['Keep only stores that recorded at least three days.', 1, 'COUNT(*) per store is a group property: HAVING.'],
    ['Report total units and, in a second column, units sold on coupon days only.', 2, 'SUM(units) FILTER (WHERE coupon_code IS NOT NULL) beside a plain SUM(units).'],
    ['List members with more than two checkouts.', 1, 'The number of checkouts per member is an aggregate: HAVING COUNT(*) > 2.'],
    ['Count each member\'s checkouts, but only checkouts made after October 5.', 0, 'Rows (checkouts) are filtered before grouping. (FILTER on the one COUNT also works when it is the only aggregate, but WHERE is the plain way to drop rows everywhere.)'],
    ['For each member, show all checkouts and, separately, how many are still out.', 2, 'COUNT(*) FILTER (WHERE returned_on IS NULL) beside COUNT(*).'],
    ['Show categories whose most expensive product costs at least $30.', 1, 'MAX(price) per category is an aggregate: HAVING MAX(price) >= 30.'],
    ['Leave out products in the Office category before computing each category\'s average.', 0, 'Rows to exclude everywhere: WHERE category <> \'Office\'.'],
    ['Show each player\'s number of games and, beside it, the number of games scored 50 or more.', 2, 'COUNT(*) FILTER (WHERE points >= 50) next to COUNT(*).'],
    ['Show players whose average score is above 40.', 1, 'AVG per player is an aggregate: HAVING AVG(points) > 40.'],
    ['Only use scores from the game Snake.', 0, 'A row condition: WHERE game = \'Snake\'.'],
    ['Show orders that contain at least two different products.', 1, 'COUNT(*) of lines per order: HAVING.'],
    ['Per store, count recorded days and count days with at least 5 units in a second column.', 2, 'COUNT(*) FILTER (WHERE units >= 5) beside COUNT(*).'],
  ];
  const PLACE_OPTS = ['WHERE', 'HAVING', 'FILTER (WHERE …) on one aggregate'];

  /* is this grouped SELECT valid? The engine (checked against PostgreSQL) is the oracle. */
  const VALID = [
    ['sales', 'SELECT store_id, sale_date, SUM(units) FROM daily_sales GROUP BY store_id', 'sale_date is neither grouped nor aggregated: a store has several dates.'],
    ['sales', 'SELECT store_id, SUM(units) FROM daily_sales GROUP BY store_id', 'Every selected value is a group column or an aggregate.'],
    ['sales', 'SELECT store_id, COUNT(*) FROM daily_sales', 'No GROUP BY means one group for the whole table, and store_id is not one value per that group.'],
    ['sales', 'SELECT SUM(units), COUNT(*) FROM daily_sales', 'Aggregates only, no GROUP BY: one output row for the whole table.'],
    ['sales', 'SELECT store_id, COUNT(*) FROM daily_sales GROUP BY store_id, coupon_code', 'Extra GROUP BY columns are allowed even if not selected; you get one row per (store, coupon) combination.'],
    ['sales', 'SELECT store_id, COUNT(*) FROM daily_sales WHERE COUNT(*) > 1 GROUP BY store_id', 'Aggregates are not allowed in WHERE: WHERE runs before groups exist. Use HAVING.'],
    ['sales', 'SELECT store_id, SUM(units) FROM daily_sales GROUP BY store_id HAVING units > 2', 'HAVING sees groups; units is not one value per group.'],
    ['sales', 'SELECT store_id, MAX(units) - MIN(units) AS spread FROM daily_sales GROUP BY store_id', 'Expressions built from aggregates are fine.'],
    ['sales', 'SELECT store_id, AVG(SUM(units)) FROM daily_sales GROUP BY store_id', 'Aggregates cannot be nested directly. Use a CTE: aggregate first, then aggregate the result.'],
    ['sales', 'SELECT store_id + 100 AS code, COUNT(*) FROM daily_sales GROUP BY store_id', 'An expression on a grouped column is one value per group.'],
    ['sales', 'SELECT coupon_code, COUNT(*) FROM daily_sales GROUP BY coupon_code', 'All NULL coupon codes form one group.'],
    ['library', 'SELECT m.member_id, m.name, COUNT(*) FROM member m JOIN checkout c ON c.member_id = m.member_id GROUP BY m.member_id', 'm.member_id is member\'s primary key, so m.name is one value per group: PostgreSQL allows it.'],
    ['library', 'SELECT m.member_id, m.name, COUNT(*) FROM member m JOIN checkout c ON c.member_id = m.member_id GROUP BY m.name', 'Two members can share a name, so member_id is not one value per name group.'],
    ['library', 'SELECT c.member_id, m.name, COUNT(*) FROM member m JOIN checkout c ON c.member_id = m.member_id GROUP BY c.member_id', 'c.member_id is not member\'s primary key column (m.member_id is), so PostgreSQL cannot tell that m.name is one value per group.'],
    ['library', 'SELECT m.name, COUNT(*) FROM member m JOIN checkout c ON c.member_id = m.member_id GROUP BY m.member_id', 'Grouping by the primary key makes name one value per group; selecting only name is fine (two Anas give two rows).'],
    ['shop', 'SELECT p.category, p.name, SUM(l.quantity) FROM product p JOIN order_line l ON l.product_id = p.product_id GROUP BY p.category', 'A category has several products, so name is not one value per group.'],
    ['shop', 'SELECT p.product_id, p.name, p.price, SUM(l.quantity) FROM product p JOIN order_line l ON l.product_id = p.product_id GROUP BY p.product_id', 'Grouped by product\'s primary key: name and price depend on it.'],
    ['shop', 'SELECT o.order_id, o.ordered_on, COUNT(*) FROM orders o JOIN order_line l ON l.order_id = o.order_id GROUP BY l.order_id', 'l.order_id equals o.order_id in every joined row, but PostgreSQL does not use that: o.order_id must be grouped.'],
    ['shop', 'SELECT o.order_id, o.ordered_on, COUNT(*) FROM orders o JOIN order_line l ON l.order_id = o.order_id GROUP BY o.order_id', 'o.order_id is the primary key of orders, so ordered_on is one value per group.'],
  ];

  const ROWMEAN = [
    ['SELECT store_id, COUNT(*) FROM daily_sales GROUP BY store_id', 'one store (that has at least one recorded day)', ['one day', 'one store–day pair', 'one coupon code']],
    ['SELECT store_id, coupon_code, COUNT(*) FROM daily_sales GROUP BY store_id, coupon_code', 'one (store, coupon code) combination that occurs, with NULL as its own code', ['one store', 'one coupon code', 'one recorded day']],
    ['SELECT COUNT(*) FROM daily_sales', 'the whole table (exactly one row)', ['one store', 'one day', 'one row per input row']],
    ['SELECT m.member_id, COUNT(*) FROM member m JOIN checkout c ON c.member_id = m.member_id GROUP BY m.member_id', 'one member who has at least one checkout', ['one member, including those with no checkouts', 'one checkout', 'one item']],
    ['SELECT m.member_id, COUNT(c.checkout_id) FROM member m LEFT JOIN checkout c ON c.member_id = m.member_id GROUP BY m.member_id', 'one member, including members with no checkouts (count 0)', ['one member with at least one checkout', 'one checkout', 'one member–item pair']],
    ['SELECT c.member_id, c.item_id, COUNT(*) FROM checkout c GROUP BY c.member_id, c.item_id', 'one member–item pair that was checked out at least once', ['one member', 'one item', 'one checkout']],
    ['SELECT sale_date, SUM(units) FROM daily_sales GROUP BY sale_date', 'one date, summed over all stores that recorded it', ['one store', 'one store–day pair', 'one month']],
    ['SELECT o.customer_id, COUNT(DISTINCT l.product_id) FROM orders o JOIN order_line l ON l.order_id = o.order_id GROUP BY o.customer_id', 'one customer who has ordered something', ['one order', 'one product', 'one order line']],
  ];

  /* "Write SQL" templates */
  function writeTask() {
    return R.pick([
      () => ({ scen: 'sales', q: 'For each store: <b>store_id</b>, the <b>number of recorded days</b>, and the <b>total units</b>. Order by store_id.', ref: 'SELECT store_id, COUNT(*), SUM(units) FROM daily_sales GROUP BY store_id ORDER BY store_id;' }),
      () => { const t = R.int(8, 14); return { scen: 'sales', q: `Show the <b>store_id and total units</b> of stores whose total units are <b>at least ${t}</b>. Order by store_id.`, ref: `SELECT store_id, SUM(units) FROM daily_sales GROUP BY store_id HAVING SUM(units) >= ${t} ORDER BY store_id;`, accept: r => r.rows.length > 0 }; },
      () => ({ scen: 'sales', q: 'For each store: <b>store_id</b>, the <b>number of days a coupon was used</b>, and the <b>total units on all days</b>. Order by store_id.', ref: 'SELECT store_id, COUNT(coupon_code), SUM(units) FROM daily_sales GROUP BY store_id ORDER BY store_id;' }),
      () => ({ scen: 'sales', q: 'For each store: <b>store_id</b>, <b>total units</b>, and <b>total units on coupon days</b> (NULL if there were none). Order by store_id.', ref: 'SELECT store_id, SUM(units), SUM(units) FILTER (WHERE coupon_code IS NOT NULL) FROM daily_sales GROUP BY store_id ORDER BY store_id;' }),
      () => ({ scen: 'sales', q: 'For each <b>coupon_code</b> (days without a coupon form their own group), show the code and the <b>number of days</b>. Any order.', ref: 'SELECT coupon_code, COUNT(*) FROM daily_sales GROUP BY coupon_code;' }),
      () => ({ scen: 'sales', q: 'For each store, show <b>store_id</b> and its <b>average units per recorded day</b>, rounded to 2 decimals. Order by store_id.', ref: 'SELECT store_id, ROUND(AVG(units), 2) FROM daily_sales GROUP BY store_id ORDER BY store_id;' }),
      () => { const k = R.int(3, 5); return { scen: 'sales', q: `Consider only days with <b>at least ${k} units</b>. For each store that has <b>two or more</b> such days, show <b>store_id</b> and the <b>number of such days</b>. Order by store_id.`, ref: `SELECT store_id, COUNT(*) FROM daily_sales WHERE units >= ${k} GROUP BY store_id HAVING COUNT(*) >= 2 ORDER BY store_id;`, accept: r => r.rows.length > 0 }; },
      () => ({ scen: 'sales', q: 'Use a <b>WITH</b> query: compute each store\'s total units, then show the <b>store_id and total</b> of stores whose total is <b>above the average store total</b>. Order by store_id.', ref: 'WITH t AS (SELECT store_id, SUM(units) AS total FROM daily_sales GROUP BY store_id)\nSELECT store_id, total FROM t WHERE total > (SELECT AVG(total) FROM t) ORDER BY store_id;', accept: r => r.rows.length > 0 }),
      () => ({ scen: 'library', q: 'For <b>every member</b> (including members with no checkouts), show <b>member_id, name</b>, and the <b>number of checkouts</b>. Order by member_id.', ref: 'SELECT m.member_id, m.name, COUNT(c.checkout_id) FROM member m LEFT JOIN checkout c ON c.member_id = m.member_id GROUP BY m.member_id, m.name ORDER BY m.member_id;', accept: r => r.rows.some(x => x[2] === 0) }),
      () => ({ scen: 'library', q: 'Show the <b>member_id and name</b> of members with <b>two or more checkouts that are still out</b> (not returned), and how many. Order by member_id.', ref: 'SELECT m.member_id, m.name, COUNT(*) FROM member m JOIN checkout c ON c.member_id = m.member_id WHERE c.returned_on IS NULL GROUP BY m.member_id, m.name HAVING COUNT(*) >= 2 ORDER BY m.member_id;', opts: { minC: 7, maxC: 9 }, accept: r => r.rows.length > 0 }),
      () => ({ scen: 'library', q: 'For each <b>item label</b> that was checked out, show the label and the <b>number of different members</b> who borrowed it. Order by label.', ref: 'SELECT i.label, COUNT(DISTINCT c.member_id) FROM item i JOIN checkout c ON c.item_id = i.item_id GROUP BY i.label ORDER BY i.label;' }),
      () => ({ scen: 'shop', q: 'For each order: <b>order_id</b>, the <b>number of lines</b>, and the <b>total quantity</b>. Order by order_id.', ref: 'SELECT order_id, COUNT(*), SUM(quantity) FROM order_line GROUP BY order_id ORDER BY order_id;' }),
      () => ({ scen: 'shop', q: 'For each product <b>category</b>: the category, the <b>number of products</b>, and the <b>highest price</b>. Order by category.', ref: 'SELECT category, COUNT(*), MAX(price) FROM product GROUP BY category ORDER BY category;' }),
      () => ({ scen: 'shop', q: 'For <b>every customer</b>, show <b>customer_id, name</b> and the <b>total amount spent</b> (quantity × price over all their order lines), showing <b>0</b> for customers who ordered nothing. Order by customer_id.', ref: 'SELECT c.customer_id, c.name, COALESCE(SUM(l.quantity * p.price), 0) FROM customer c LEFT JOIN orders o ON o.customer_id = c.customer_id LEFT JOIN order_line l ON l.order_id = o.order_id LEFT JOIN product p ON p.product_id = l.product_id GROUP BY c.customer_id, c.name ORDER BY c.customer_id;' }),
      () => ({ scen: 'games', q: 'For players with <b>at least two</b> scores: <b>username</b>, the <b>number of scores</b>, and their <b>best (highest) points</b>. Order by username.', ref: 'SELECT p.username, COUNT(*), MAX(s.points) FROM player p JOIN score s ON s.player_id = p.player_id GROUP BY p.player_id, p.username HAVING COUNT(*) >= 2 ORDER BY p.username;', accept: r => r.rows.length > 0 }),
      () => { const g = R.pick(['Tetris', 'Snake', 'Pong']); return { scen: 'games', q: `For each <b>game</b>: the game, the <b>number of scores</b>, and the <b>number of scores of 50 or more</b>. Order by game.`, ref: 'SELECT game, COUNT(*), COUNT(*) FILTER (WHERE points >= 50) FROM score GROUP BY game ORDER BY game;' }; },
    ])();
  }

  const FACTS = [
    ['COUNT(*) counts rows; COUNT(col) counts only rows where col is not NULL.', true, 'This is the main difference between the two.'],
    ['AVG(x) treats NULL as 0.', false, 'AVG ignores NULLs: they are neither in the sum nor in the count. AVG(COALESCE(x, 0)) treats them as 0.'],
    ['AVG(COALESCE(x, 0)) and COALESCE(AVG(x), 0) always give the same value.', false, 'The first counts NULL rows as zeros in the average; the second only replaces an all-NULL (or empty) average by 0.'],
    ['SUM over zero rows (or only NULLs) returns 0.', false, 'It returns NULL. COUNT is the exception: it returns 0.'],
    ['WHERE filters rows before grouping; HAVING filters groups after aggregation.', true, 'That is why aggregates are allowed in HAVING but not in WHERE.'],
    ['An aggregate can be used in WHERE if it is in parentheses.', false, 'Aggregates are never allowed in WHERE. Use HAVING, or compute in a CTE and filter in the outer query.'],
    ['FILTER (WHERE p) on one aggregate removes those rows from the other aggregates in the same SELECT.', false, 'FILTER only limits that one aggregate\'s input.'],
    ['GROUP BY a, b makes one group per distinct (a, b) combination present in the input.', true, 'Combinations that never occur do not produce groups.'],
    ['All rows with NULL in the grouping column form one group.', true, 'GROUP BY treats NULLs as equal to each other (unlike =).'],
    ['The final ORDER BY decides which row of each group is used for a non-aggregated column.', false, 'ORDER BY only sorts output rows. A column that is not one value per group is an error.'],
    ['In PostgreSQL, grouping by a table\'s primary key lets you select that table\'s other columns.', true, 'They are functionally dependent on the key, so they are one value per group.'],
    ['A CTE (WITH name AS (…)) can be used in a later, separate statement.', false, 'A CTE is visible only to the statement that contains the WITH.'],
    ['An ordinary view stores a copy of its rows when it is created.', false, 'A view stores the query definition; each use runs it on the current data.'],
    ['After CREATE VIEW, new rows in the underlying table appear when the view is queried.', true, 'The view is re-evaluated every time.'],
    ['COUNT(DISTINCT x) counts NULL as one distinct value.', false, 'COUNT(DISTINCT x) counts distinct non-NULL values.'],
    ['In PostgreSQL, SUM(units) / COUNT(*) on integers truncates the result.', true, 'integer / integer is integer division. Cast or use AVG for a fractional average.'],
    ['Aggregates can be nested, e.g. AVG(SUM(units)), inside one SELECT.', false, 'Nested aggregates are an error. Aggregate in a CTE, then aggregate its result.'],
    ['A query with an aggregate and no GROUP BY returns exactly one row.', true, 'The whole input is one group, even when it is empty (unless HAVING removes it).'],
  ];

  const STAGES = ['FROM', 'WHERE', 'GROUP BY', 'aggregate', 'HAVING', 'SELECT / ORDER BY'];

  defUnit({
    id: 'agg', num: 6, exam: 2, title: 'Aggregates, GROUP BY, CTEs, views', sub: 'COUNT variants and NULLs, WHERE vs HAVING vs FILTER, what one grouped row represents, WITH queries and CREATE VIEW',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Pick COUNT(*), COUNT(col), COUNT(DISTINCT col), SUM, AVG, MIN or MAX for a summary, accounting for NULLs. (2) Put each condition in WHERE, HAVING or FILTER. (3) Say what one output row represents and spot a selected column that is not one value per group. (4) <b>Write</b> a grouped SELECT, using WITH to name an intermediate result. (5) CTE vs view.</div>
<h2>Processing order</h2>
${code(`SELECT store_id, COUNT(*) AS recorded_days,      -- 5. one row per group
       COUNT(coupon_code) AS coupon_days,
       SUM(units) AS total_units
FROM daily_sales                                  -- 1. input rows
WHERE units > 0                                   -- 2. drop rows
GROUP BY store_id                                 -- 3. form groups
HAVING COUNT(*) >= 2                              -- 4. drop groups
ORDER BY store_id;                                -- 6. sort output`)}
<table><tr><th>Construct</th><th>Meaning</th></tr>
<tr><td>COUNT(*) / COUNT(x)</td><td>all rows / rows where x is not NULL</td></tr>
<tr><td>COUNT(DISTINCT x)</td><td>distinct non-NULL x values</td></tr>
<tr><td>SUM(x), AVG(x), MIN, MAX</td><td>over non-NULL x only; NULL if there are none (COUNT gives 0)</td></tr>
<tr><td>FILTER (WHERE p)</td><td>limits the input of <b>that one</b> aggregate</td></tr>
<tr><td>COALESCE(x, fallback)</td><td>AVG(COALESCE(x, 0)) counts NULL rows as 0; COALESCE(AVG(x), 0) only replaces a NULL average</td></tr></table>
<div class="box warn"><b>The grouping rule.</b> Each selected expression must be one value per group: a GROUP BY column (or an expression of them), an aggregate, or (PostgreSQL) a column of a table whose <b>primary key</b> is grouped. ORDER BY does not pick "which row" for a non-grouped column.</div>
<div class="box good"><b>Writing recipe.</b> (1) What does one output row represent? Group by exactly the columns that identify it. (2) Row filters → WHERE. Group filters (using aggregates) → HAVING. A condition for one column only → FILTER. (3) Need everyone, including those with no rows? LEFT JOIN and COUNT(<i>child column</i>), not COUNT(*). (4) Need to filter or aggregate an aggregate? Name it in a WITH query first.</div>
<h2>CTE vs view</h2>
${code(`WITH store_summary AS (            -- exists only inside this statement
  SELECT store_id, SUM(units) AS total_units
  FROM daily_sales GROUP BY store_id
)
SELECT * FROM store_summary WHERE total_units >= 10;

CREATE VIEW store_totals AS        -- stored definition, reusable later
SELECT store_id, SUM(units) AS total_units
FROM daily_sales GROUP BY store_id;`)}
<p>A view stores the <b>query</b>, not a copy of its rows: each use runs it on the current data.</p>`,
    explore: [
      {
        title: 'GROUP BY pipeline, one step at a time', desc: 'Choose the clauses, then step through: which rows WHERE removes, how rows form groups, what the aggregates compute, and which groups HAVING removes.',
        mount(el) {
          const WH = ['', 'units > 0', 'coupon_code IS NULL', 'units >= 4'], GB = ['store_id', 'coupon_code'], HV = ['', 'COUNT(*) >= 2', 'SUM(units) >= 10'];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><label class="inline">WHERE <select class="wh">${WH.map(w => `<option value="${esc(w)}">${w || '(none)'}</option>`).join('')}</select></label><label class="inline">GROUP BY <select class="gb">${GB.map(g => `<option>${g}</option>`).join('')}</select></label><label class="inline">HAVING <select class="hv">${HV.map(w => `<option value="${esc(w)}">${w || '(none)'}</option>`).join('')}</select></label></div><div class="controls"><span class="tog stg">${STAGES.map((s, i) => `<button class="btn sm" data-i="${i}">${i + 1}. ${s}</button>`).join('')}</span></div><div class="sqlv"></div><div class="out"></div>`;
          let E, st = 0;
          const draw = () => {
            const wh = $('.wh', el).value, gb = $('.gb', el).value, hv = $('.hv', el).value;
            $$('.stg button', el).forEach(b => b.classList.toggle('on', +b.dataset.i === st));
            const sql = `SELECT ${gb}, COUNT(*), COUNT(coupon_code), SUM(units)\nFROM daily_sales${wh ? `\nWHERE ${wh}` : ''}\nGROUP BY ${gb}${hv ? `\nHAVING ${hv}` : ''}\nORDER BY ${gb};`;
            $('.sqlv', el).innerHTML = code(esc(sql));
            const all = E.query('SELECT store_id, sale_date, units, coupon_code FROM daily_sales ORDER BY store_id, sale_date');
            const keep = new Set(E.query(`SELECT store_id, sale_date FROM daily_sales${wh ? ' WHERE ' + wh : ''}`).rows.map(r => r[0] + '|' + r[1]));
            const gi = gb === 'store_id' ? 0 : 3; const keys = [...new Set(all.rows.filter(r => keep.has(r[0] + '|' + r[1])).map(r => r[gi]))];
            const colorOf = r => 'hl' + (keys.indexOf(r[gi]) % 5 + 1);
            let rows = all.rows, note = '';
            if (st >= 2) rows = rows.slice().sort((a, b) => SQL.sortCmp(a[gi], b[gi], false, null) || (a[0] - b[0]));
            const cls = (i, r) => !keep.has(r[0] + '|' + r[1]) && st >= 1 ? 'gone' : st >= 2 ? colorOf(r) : '';
            let html = DB.relHTML('daily_sales', all.cols, rows, { pk: ['store_id', 'sale_date'], rowCls: cls });
            if (st === 0) note = `FROM: all ${all.rows.length} rows.`;
            if (st === 1) note = wh ? `WHERE ${wh}: ${all.rows.length - keep.size} row(s) struck out; they are gone for every aggregate.` : 'No WHERE: every row stays.';
            if (st === 2) note = `GROUP BY ${gb}: ${keys.length} group(s), one per distinct ${gb}${gb === 'coupon_code' ? ' (all NULLs form one group)' : ''}. Colours show the groups.`;
            if (st >= 3) {
              const noH = E.query(`SELECT ${gb}, COUNT(*), COUNT(coupon_code), SUM(units) FROM daily_sales${wh ? ' WHERE ' + wh : ''} GROUP BY ${gb} ORDER BY ${gb}`);
              const fin = E.query(sql); const finK = new Set(fin.rows.map(r => String(r[0])));
              const aggCls = (i, r) => st >= 4 && !finK.has(String(r[0])) ? 'gone' : 'hl' + (keys.indexOf(r[0]) % 5 + 1);
              html += st < 5 ? DB.relHTML('one row per group', noH.cols, noH.rows, { rowCls: aggCls }) : DB.relHTML('result', fin.cols, fin.rows);
              note = st === 3 ? 'Each group collapses to one row. COUNT(*) counts the group\'s rows, COUNT(coupon_code) only those with a coupon, SUM(units) adds units.' : st === 4 ? (hv ? `HAVING ${hv} is tested on each group's row; failing groups are struck out.` : 'No HAVING: every group stays.') : 'SELECT shows the listed expressions; ORDER BY sorts the output rows.';
            }
            $('.out', el).innerHTML = `<div class="stepnote">${note}</div><div class="rels">${html}</div>`;
          };
          const fresh = () => { E = DB.build('sales', { stores: 3, perStore: R.int(3, 4) }); draw(); };
          $$('.stg button', el).forEach(b => b.onclick = () => { st = +b.dataset.i; draw(); });
          $$('select', el).forEach(s => s.onchange = draw);
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'COUNT, SUM, AVG and NULL', desc: 'The same column with NULLs, under every aggregate. Click a stars cell to cycle its value (1–5 or NULL).',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button></div><div class="out"></div>`;
          let E;
          const draw = () => {
            const t = E.table('rating');
            const res = AGG_EXPR.map(([x, why]) => { const r = E.query(`SELECT ${x} FROM rating`); return [x, r.rows[0][0], why]; });
            $('.out', el).innerHTML = `<div class="rels">${DB.relHTML('rating', t.cols.map(c => c.name), t.rows, { pk: ['rating_id'], cellCls: (i, j) => j === 2 ? 'click' : '' })}<table class="tbl"><tr><th>expression</th><th>value</th><th>why</th></tr>${res.map(([x, v, why]) => `<tr><td><code>${x}</code></td><td><b>${v === null ? 'NULL' : esc(DB.fv(v))}</b></td><td class="small">${why}</td></tr>`).join('')}</table></div>`;
            $$('table.rel tr', el).forEach((tr, i) => { const td = tr.children[2]; if (i > 0 && td) { td.style.cursor = 'pointer'; td.onclick = () => { const row = t.rows[i - 1]; const v = row[2]; const nv = v === null ? 1 : v >= 5 ? null : v + 1; E.run(`UPDATE rating SET stars = ${nv === null ? 'NULL' : nv} WHERE rating_id = ${row[0]}`); draw(); }; } });
          };
          const fresh = () => { E = ratingDB(); draw(); };
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'CTE vs view', desc: 'Run the statements in order on one database. A view keeps working in later statements and sees new rows; a CTE disappears after its statement.',
        mount(el) {
          const ST = [
            ['Create a view', 'CREATE VIEW store_totals AS\nSELECT store_id, SUM(units) AS total_units\nFROM daily_sales GROUP BY store_id;'],
            ['Query the view', 'SELECT * FROM store_totals ORDER BY store_id;'],
            ['Add a sale', "INSERT INTO daily_sales VALUES (1, DATE '2026-03-20', 50, NULL);"],
            ['Query the view again', 'SELECT * FROM store_totals ORDER BY store_id;'],
            ['A CTE', 'WITH store_summary AS (\n  SELECT store_id, SUM(units) AS total_units\n  FROM daily_sales GROUP BY store_id\n)\nSELECT * FROM store_summary WHERE total_units >= 10;'],
            ['Use the CTE later', 'SELECT * FROM store_summary;'],
          ];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">↺ Start over</button>${ST.map((s, i) => `<button class="btn sm st" data-i="${i}">${i + 1}. ${s[0]}</button>`).join('')}</div><div class="dbv"></div><div class="log out"></div>`;
          let E;
          const fresh = () => { E = DB.build('sales', { stores: 2, perStore: 3 }); $('.dbv', el).innerHTML = DB.dbHTML(E); $('.out', el).innerHTML = '<p class="muted">Run the steps in order.</p>'; };
          $$('.st', el).forEach(b => b.onclick = () => { const [t, s] = ST[+b.dataset.i]; $('.out', el).innerHTML = `${code(esc(s))}${DB.runHTML(E, s, { inPlace: true })}`; $('.dbv', el).innerHTML = DB.dbHTML(E, ['daily_sales']); });
          $('.newg', el).onclick = fresh; fresh();
        }
      },
    ],
    practice: [
      {
        id: 'count', title: 'COUNT, SUM, AVG with NULLs', gen() {
          const E = ratingDB(); const X = R.sample(AGG_EXPR, 3);
          const vals = X.map(([x]) => E.query(`SELECT ${x} FROM rating`).rows[0][0]);
          return {
            prompt: DB.tableHTML(E, 'rating'),
            parts: [{ type: 'fields', q: 'Evaluate each expression over the whole table (round to 2 decimals; write NULL for no value).', layout: 'col', fields: X.map(([x], i) => ({ label: `<code>SELECT ${x} FROM rating</code>`, w: 6, answer: r2(vals[i]), check: ckVal(vals[i]) })) }],
            solution: `<ul>${X.map(([x, why], i) => `<li><code>${x}</code> = <b>${r2(vals[i])}</b>: ${why}.</li>`).join('')}</ul>`
          };
        }
      },
      {
        id: 'grouped', title: 'Predict a grouped result', gen() {
          let E, sql, fin, all;
          for (let t = 0; t < 40; t++) {
            E = DB.build('sales', { stores: 3, perStore: R.int(3, 5) });
            const agg = R.pick(['COUNT(*)', 'SUM(units)', 'COUNT(coupon_code)', 'MAX(units)', 'SUM(units) FILTER (WHERE coupon_code IS NOT NULL)', 'COUNT(*) FILTER (WHERE units >= 5)']);
            const wh = R.pick(['', `WHERE units > ${R.int(1, 3)}`, 'WHERE coupon_code IS NULL', '']);
            const hv = R.pick(['', `HAVING COUNT(*) >= ${R.int(2, 3)}`, `HAVING SUM(units) > ${R.int(8, 15)}`, `HAVING MAX(units) >= ${R.int(5, 8)}`]);
            sql = `SELECT store_id, ${agg} AS v\nFROM daily_sales${wh ? '\n' + wh : ''}\nGROUP BY store_id${hv ? '\n' + hv : ''}\nORDER BY store_id;`;
            fin = E.query(sql); all = E.query('SELECT DISTINCT store_id FROM daily_sales ORDER BY 1').rows.map(r => r[0]);
            if ((fin.rows.length > 0 && fin.rows.length < all.length) || (fin.rows.length > 0 && R.chance(0.35))) break;
          }
          const got = fin.rows.map(r => r[0]);
          return {
            prompt: salesSchema + DB.tableHTML(E, 'daily_sales') + code(esc(sql)),
            parts: [{ type: 'multi', q: 'Which store_ids appear in the result?', options: all.map(String), answer: all.map((s, i) => got.includes(s) ? i : -1).filter(i => i >= 0), inline: true },
              { type: 'fields', q: 'Value of v for each store in the result (NULL if none):', fields: fin.rows.map(r => ({ label: `store ${r[0]}`, w: 5, answer: r2(r[1]), check: ckVal(r[1]) })) }].filter(p => p.type !== 'fields' || p.fields.length),
            solution: `<p>WHERE removes rows first, GROUP BY forms one group per store, the aggregate is computed per group${/FILTER/.test(sql) ? ' (FILTER limits that aggregate\'s rows only; it gives NULL for SUM when no rows qualify, 0 for COUNT)' : ''}, then HAVING removes groups.</p>${DB.resultHTML(fin)}`
          };
        }
      },
      {
        id: 'place', title: 'WHERE, HAVING or FILTER?', gen() {
          const [q, a, why] = R.pick(PLACE);
          return { prompt: '', parts: [mcFixed(`Requirement: <i>${q}</i> Where does the condition go?`, PLACE_OPTS, a)], solution: `<p><b>${PLACE_OPTS[a]}</b>. ${why}</p>` };
        }
      },
      {
        id: 'valid', title: 'Is this grouped query valid?', gen() {
          const [sc, sql, why] = R.pick(VALID);
          const E = DB.build(sc); let err = null; try { E.query(sql); } catch (e) { err = e.message; }
          return {
            prompt: `<p><code>${esc(sql)}</code></p>`,
            parts: [YN('Does PostgreSQL accept this query?', !err)],
            solution: `<p><b>${err ? 'No' : 'Yes'}.</b> ${why}</p>${err ? `<div class="sqlerr">ERROR:  ${esc(err)}</div>` : ''}`
          };
        }
      },
      {
        id: 'rowmeans', title: 'What does one grouped row represent?', gen() {
          const [sql, right, wrong] = R.pick(ROWMEAN);
          return { prompt: `<p><code>${esc(sql)}</code></p>`, parts: [mcPart('One output row represents', right, wrong)], solution: `<p>${right}. One group per distinct value (combination) of the GROUP BY columns present in the input.</p>` };
        }
      },
      {
        id: 'write', title: 'Write SQL: grouping and CTEs', gen() {
          const T = writeTask();
          const task = DB.sqlTask({ scen: T.scen, ref: T.ref, opts: T.opts, tables: DB.SCEN[T.scen].tables, accept: r => r.rows.length > 0 && (!T.accept || T.accept(r)) });
          return { prompt: (T.scen === 'sales' ? salesSchema : '') + DB.dbHTML(task.E), parts: [task.part(T.q)], solution: `<p>Reference query:</p>${code(esc(T.ref))}<p>Result on the shown data:</p>${DB.resultHTML(task.refRes)}` };
        }
      },
      {
        id: 'facts', title: 'True or false: aggregates, CTEs and views', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
