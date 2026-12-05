/* UNIT 10 — Storage and indexes */
(() => {
  /* ---------- heap model: pages of CAP slots; slot = {id, pts, st: 'live'|'dead'|'free'} ---------- */
  const CAP = 4;
  const fmtN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const ctidOf = (p, s) => `(${p},${s + 1})`;
  function heapInsert(H, row, prefPage) {
    if (prefPage != null) { const s = H[prefPage].findIndex(x => x.st === 'free'); if (s >= 0) { H[prefPage][s] = Object.assign({ st: 'live' }, row); return [prefPage, s]; } if (H[prefPage].length < CAP) { H[prefPage].push(Object.assign({ st: 'live' }, row)); return [prefPage, H[prefPage].length - 1]; } }
    for (let p = 0; p < H.length; p++) { const s = H[p].findIndex(x => x.st === 'free'); if (s >= 0) { H[p][s] = Object.assign({ st: 'live' }, row); return [p, s]; } }
    let last = H[H.length - 1]; if (!last || last.length >= CAP) { last = []; H.push(last); }
    last.push(Object.assign({ st: 'live' }, row)); return [H.length - 1, last.length - 1];
  }
  const findLive = (H, id) => { for (let p = 0; p < H.length; p++) for (let s = 0; s < H[p].length; s++) if (H[p][s].st === 'live' && H[p][s].id === id) return [p, s]; return null; };
  const liveRows = H => { const out = []; H.forEach((pg, p) => pg.forEach((x, s) => { if (x.st === 'live') out.push([ctidOf(p, s), x.id, x.pts]); })); return out; };
  function heapHTML(H, o = {}) {
    return `<div class="pages">${H.map((pg, p) => `<div class="page ${o.read && o.read.has(p) ? 'read' : ''}"><div class="ph">page ${p}</div>${range(CAP).map(s => { const x = pg[s]; if (!x) return `<div class="slot free">${s + 1}: (empty)</div>`; const cls = x.st + (o.hit && o.hit.has(p + ':' + s) ? ' hit' : '') + (o.sel && o.sel === p + ':' + s ? ' sel' : '') + (o.click && x.st === 'live' ? ' click' : '') + (o.isNew && o.isNew(p, s) ? ' new' : ''); return `<div class="slot ${cls}" data-p="${p}" data-s="${s}">${s + 1}: ${x.st === 'free' ? '(free)' : `id ${x.id}, ${x.pts} pts${x.st === 'dead' ? ' (dead)' : ''}`}</div>`; }).join('')}</div>`).join('')}</div>`;
  }
  function randomHeap() {
    const n = R.int(7, 9); const ids = R.shuffle(range(1, n + 1)); const H = []; const log = [];
    ids.forEach(id => heapInsert(H, { id, pts: R.int(1, 9) * 10 }));
    log.push(`INSERT ${n} rows (score_id order: ${ids.join(', ')})`);
    const del = R.pick(ids.slice(1)); const d = findLive(H, del); H[d[0]][d[1]].st = 'dead'; log.push(`DELETE FROM score WHERE score_id = ${del}`);
    const up = R.pick(ids.filter(x => x !== del)); const u = findLive(H, up); const old = H[u[0]][u[1]]; old.st = 'dead';
    const nw = heapInsert(H, { id: up, pts: old.pts + 10 }); log.push(`UPDATE score SET points = points + 10 WHERE score_id = ${up}`);
    return { H, log, del, up, oldCtid: ctidOf(u[0], u[1]), newCtid: ctidOf(nw[0], nw[1]) };
  }

  /* ---------- B-tree model over (key, ctid) ---------- */
  function buildBT(entries, leafCap = 4, fan = 3) {
    const sorted = entries.slice().sort((a, b) => a.k - b.k || a.p - b.p || a.s - b.s);
    let level = []; for (let i = 0; i < sorted.length; i += leafCap) level.push({ leaf: true, e: sorted.slice(i, i + leafCap) });
    const levels = [level];
    const minKey = n => n.leaf ? n.e[0].k : minKey(n.c[0]);
    while (level.length > 1) {
      // split the level into ceil(n / fan) parents of nearly equal size, so no parent has a single child
      const g = Math.max(1, Math.min(Math.ceil(level.length / fan), Math.floor(level.length / 2))), up = []; let i = 0;
      for (let k = 0; k < g; k++) { const size = Math.floor(level.length / g) + (k < level.length % g ? 1 : 0); const c = level.slice(i, i + size); i += size; up.push({ c, sep: c.slice(1).map(minKey) }); }
      levels.unshift(up); level = up;
    }
    levels[levels.length - 1].forEach((n, i) => n.idx = i);
    return { levels, root: levels[0][0], leaves: levels[levels.length - 1] };
  }
  // search [lo, hi]: path of internal nodes, leaves scanned, matching entries
  function searchBT(T, lo, hi) {
    const path = []; let n = T.root;
    while (!n.leaf) { path.push(n); const i = n.sep.filter(s => s < lo).length; n = n.c[i]; }
    const leaves = []; const hits = []; let i = n.idx;
    for (; i < T.leaves.length; i++) { const L = T.leaves[i]; leaves.push(L); L.e.forEach(e => { if (e.k >= lo && e.k <= hi) hits.push(e); }); if (L.e[L.e.length - 1].k > hi) break; }
    return { path, leaves, hits };
  }
  function btHTML(T, S) {
    const vis = S ? new Set([...S.path, ...S.leaves]) : new Set(); const hit = S ? new Set(S.hits) : new Set();
    return `<div class="bt">${T.levels.map(lv => `<div class="lvl">${lv.map(n => `<div class="nd ${n.leaf ? 'leaf' : ''} ${vis.has(n) ? 'vis' : ''}">${n.leaf ? n.e.map(e => `<span class="${hit.has(e) ? 'hit' : ''}">${e.k}→(${e.p},${e.s + 1})</span>`).join('') : (n.sep.length ? n.sep.map(s => `<span>${s}</span>`).join('') : '<span>·</span>')}</div>`).join('')}</div>`).join('')}</div>`;
  }
  function heapForIndex(n) {
    const H = []; range(1, n + 1).forEach(id => heapInsert(H, { id, pts: R.int(2, 9) * 10 }));
    const entries = []; H.forEach((pg, p) => pg.forEach((x, s) => entries.push({ k: x.pts, p, s, id: x.id })));
    return { H, entries };
  }

  /* ---------- index matching ---------- */
  const IDX = [['player_id'], ['points'], ['played_on'], ['player_id', 'played_on'], ['played_on', 'player_id'], ['points', 'player_id']];
  const PRED = [
    ['player_id = 7', ['player_id'], 'an equality on player_id'],
    ['points = 90', ['points'], 'an equality on points'],
    ['points > 80', ['points'], 'a range on points'],
    ["played_on BETWEEN DATE '2026-09-01' AND DATE '2026-09-07'", ['played_on'], 'a narrow range on played_on'],
    ['player_id = 7 AND points > 50', ['player_id', 'points'], 'conditions on player_id and points (ANDed)'],
    ["player_id = 7 AND played_on >= DATE '2026-09-05'", ['player_id', 'played_on'], 'conditions on player_id and played_on (ANDed)'],
    ['player_id = 7 OR points = 90', [], 'an OR across two different columns: one B-tree on one search key can\'t find both sets of rows'],
    ['points + 10 = 100', [], 'an expression on points: the index stores points, not points + 10 (rewrite as points = 90)'],
    ['player_id <> 7', [], 'an inequality (<>): it matches almost everything and is not a B-tree search condition'],
  ];
  const usable = (idx, pred) => pred[1].includes(idx[0]);

  const FACTS = [
    ['A heap table keeps its rows sorted by primary key.', false, 'A heap is unordered: rows go wherever there is free space. Use ORDER BY (or an index) for order.'],
    ['ctid = (page, slot) gives a tuple\'s physical location.', true, 'It points to a line pointer in a page.'],
    ['A row\'s ctid can change when the row is updated.', true, 'In PostgreSQL an UPDATE writes a new tuple version, possibly in another slot or page.'],
    ['ctid is a good column for a foreign key to reference.', false, 'It is physical and can change (UPDATE, VACUUM FULL). Reference a logical key such as the primary key.'],
    ['A page header and the slot (line-pointer) array help locate tuples inside a page.', true, 'The line pointer gives the tuple\'s offset and length in the page.'],
    ['A cache hit means the needed page is already in a shared buffer in memory.', true, 'No disk read is needed for it.'],
    ['A B-tree index keeps its search keys in sorted order.', true, 'That is what allows equality lookups, narrow ranges, and ordered traversal.'],
    ['An index on player_id helps find the rows with points = 90.', false, 'The index search key is player_id; it says nothing about where points = 90 rows are.'],
    ['An index lookup ends at the index: the rows\' other columns are read from the index leaves.', false, 'A (plain) index entry holds the key and a tuple pointer; the rest of the row is fetched from the heap.'],
    ['When a query returns most of a table\'s rows, a sequential heap scan can be cheaper than an index.', true, 'It reads each page once in order instead of jumping to scattered heap pages per matching row.'],
    ['Every index makes INSERT, UPDATE and DELETE slightly more expensive.', true, 'Each index must be maintained as data changes, and it takes storage.'],
    ['An index on (player_id, played_on) can narrow a search on played_on alone.', false, 'Entries are sorted by player_id first; played_on values are scattered across all player_ids.'],
    ['An index on (player_id, played_on) can narrow a search on player_id alone.', true, 'player_id is the leading column.'],
    ['An index can supply rows in key order, which helps ORDER BY … LIMIT stop early.', true, 'The scan walks the sorted leaves and can stop after LIMIT rows.'],
    ['If an index exists, PostgreSQL always uses it.', false, 'The planner picks the cheapest access path; for unselective predicates a sequential scan often wins.'],
    ['Two rows with the same indexed key value get two separate index entries.', true, 'Each entry points to its own tuple (unless the index is UNIQUE, which forbids the duplicate).'],
    ['Deleting a row immediately frees its space for reuse.', false, 'The old tuple stays as a dead tuple until VACUUM reclaims its space.'],
    ['A ctid never changes once a row is inserted.', false, 'An UPDATE writes a new version, and VACUUM FULL or CLUSTER rewrite the table: ctids change.'],
    ['A B-tree lookup reads every leaf page of the index.', false, 'It descends from the root to the first relevant leaf and scans only as far as matches continue.'],
    ['Adding more indexes always makes a workload faster.', false, 'Reads may speed up, but every write must update every index, and indexes take space.'],
    ['An index on points can answer WHERE player_id = 7.', false, 'The index search key must match the column in the predicate.'],
    ['Heap fetches after an index lookup may each land on a different page.', true, 'The heap is not ordered by the indexed key, so matching tuples can be scattered.'],
    ['A sequential scan without ORDER BY usually returns rows in their physical order.', true, 'That order is an accident of storage, not something to rely on.'],
  ];

  defUnit({
    id: 'storage', num: 10, exam: 2, title: 'Storage and indexes', sub: 'Heap pages, slots and ctid, B-tree lookups, heap fetches, when a sequential scan wins, matching an index to a predicate, index costs',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Describe heap pages, slots (line pointers) and ctid, and why ctid is not a logical key. (2) Explain how a <b>B-tree</b> helps an equality lookup or narrow range, and why retrieving most rows may favour a <b>sequential scan</b>. (3) <b>Match</b> an index's search key to a predicate. (4) Account for index traversal, heap fetches, and the cost of maintaining an index.</div>
<h2>Heap pages</h2>
<p>A table is a <b>heap</b>: a sequence of fixed-size pages (8 kB in PostgreSQL; this tool shows 4 tuples per page). Each page has a header and an array of <b>slots</b> (line pointers) that locate its tuples. <b>ctid = (page, slot)</b> is a tuple's physical address.</p>
<div class="box warn"><b>ctid is not a key.</b> The heap is not ordered by the primary key, and an UPDATE writes a new version of the row (often at a new ctid), leaving the old one dead until VACUUM. Reference rows by a logical key.</div>
<p>Pages are read into memory <b>buffers</b>; a <b>cache hit</b> means the page is already there.</p>
<h2>B-tree index</h2>
<p>A B-tree stores (search key, ctid) entries in sorted leaves, with internal pages that guide the search. A lookup walks root → leaf (a few pages), scans the matching leaf entries, then <b>fetches each matching tuple from the heap</b>, which may be on a different page each time.</p>
<table><tr><th>Access path</th><th>Good when</th><th>Costs</th></tr>
<tr><td>Sequential heap scan</td><td>A large fraction of rows qualifies</td><td>Reads every page once, in order</td></tr>
<tr><td>B-tree index lookup</td><td>Selective equality or narrow range on the indexed key</td><td>Tree traversal + one heap fetch per match (scattered)</td></tr>
<tr><td>Ordered index traversal</td><td>ORDER BY the key, especially with LIMIT</td><td>Can stop early</td></tr>
<tr><td>Any index</td><td>—</td><td>Storage, and maintenance on every INSERT / UPDATE / DELETE</td></tr></table>
<div class="box good"><b>Does the index match?</b> The predicate must constrain the index's <b>leading</b> column directly: <code>col = v</code>, <code>&lt;</code>, <code>&gt;</code>, <code>BETWEEN</code>. An index on (player_id, played_on) helps <code>player_id = 7</code> and <code>player_id = 7 AND played_on &gt;= …</code>, not <code>played_on = …</code> alone. An index on player_id does not locate <code>points = 90</code>. Expressions such as <code>points + 10 = 100</code> and ORs across different columns don't match a single B-tree.</div>`,
    explore: [
      {
        title: 'Heap pages and ctid', desc: 'Insert, update and delete rows and watch their slots. Click a live tuple to select it. VACUUM turns dead tuples into free slots.',
        mount(el) {
          let H, sel = null, next, lastNew = null;
          el.innerHTML = `<div class="controls"><button class="btn sm reset">↺ Reset</button><button class="btn sm ins">INSERT a row</button><button class="btn sm up">UPDATE selected</button><button class="btn sm del">DELETE selected</button><button class="btn sm vac">VACUUM</button></div><div class="out"></div>`;
          const draw = (msg) => {
            $('.out', el).innerHTML = heapHTML(H, { sel, click: true, isNew: (p, s) => lastNew && lastNew[0] === p && lastNew[1] === s }) + `<div class="stepnote">${msg || 'Select a tuple, then UPDATE or DELETE it.'}</div><p><code>SELECT ctid, score_id, points FROM score;</code></p>` + DB.relHTML('', ['ctid', 'score_id', 'points'], liveRows(H));
            $$('.slot.click', el).forEach(d => d.onclick = () => { sel = d.dataset.p + ':' + d.dataset.s; draw(); });
          };
          const reset = () => { H = []; R.shuffle(range(1, 7)).forEach(id => heapInsert(H, { id, pts: R.int(2, 9) * 10 })); next = 7; sel = null; lastNew = null; draw('Rows were inserted in random score_id order: the heap is not sorted by the key.'); };
          $('.reset', el).onclick = reset;
          $('.ins', el).onclick = () => { lastNew = heapInsert(H, { id: next++, pts: R.int(2, 9) * 10 }); sel = null; draw(`New row stored at ctid ${ctidOf(...lastNew)}: the first free slot, or the end of the table.`); };
          $('.up', el).onclick = () => { if (!sel) return draw('Select a live tuple first.'); const [p, s] = sel.split(':').map(Number); const x = H[p][s]; x.st = 'dead'; lastNew = heapInsert(H, { id: x.id, pts: x.pts + 10 }, p); sel = null; draw(`UPDATE wrote a new version of score ${x.id} at ${ctidOf(...lastNew)}; the old version at ${ctidOf(p, s)} is now dead. Same row, different ctid.`); };
          $('.del', el).onclick = () => { if (!sel) return draw('Select a live tuple first.'); const [p, s] = sel.split(':').map(Number); H[p][s].st = 'dead'; sel = null; lastNew = null; draw(`DELETE marks the tuple dead; its space is not reused until VACUUM.`); };
          $('.vac', el).onclick = () => { let n = 0; H.forEach(pg => pg.forEach(x => { if (x.st === 'dead') { x.st = 'free'; n++; } })); sel = null; lastNew = null; draw(`VACUUM freed ${n} dead slot(s); later inserts can reuse them.`); };
          reset();
        }
      },
      {
        title: 'B-tree lookup and heap fetches', desc: 'Search the index on points. Highlighted: the index pages visited, the matching entries, and the heap pages those entries point to.',
        mount(el) {
          let D, T;
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><label class="inline">points from <select class="lo"></select></label><label class="inline">to <select class="hi"></select></label></div><div class="out"></div>`;
          const vals = range(2, 10).map(x => x * 10);
          $('.lo', el).innerHTML = vals.map(v => `<option ${v === 50 ? 'selected' : ''}>${v}</option>`).join(''); $('.hi', el).innerHTML = vals.map(v => `<option ${v === 50 ? 'selected' : ''}>${v}</option>`).join('');
          const draw = () => {
            const lo = +$('.lo', el).value, hi = Math.max(lo, +$('.hi', el).value);
            const S = searchBT(T, lo, hi); const pages = new Set(S.hits.map(e => e.p)); const hit = new Set(S.hits.map(e => e.p + ':' + e.s));
            $('.out', el).innerHTML = `<p><code>SELECT * FROM score WHERE points ${lo === hi ? `= ${lo}` : `BETWEEN ${lo} AND ${hi}`};</code></p>${btHTML(T, S)}${heapHTML(D.H, { read: pages, hit })}<div class="stepnote">Index: ${S.path.length} internal page(s) + ${S.leaves.length} leaf page(s). ${S.hits.length} matching entr${S.hits.length === 1 ? 'y' : 'ies'} → heap fetches from <b>${pages.size}</b> of ${D.H.length} heap pages. A sequential scan would read all ${D.H.length} pages and test every row.</div>`;
          };
          const fresh = () => { D = heapForIndex(R.int(14, 18)); T = buildBT(D.entries, 4, 3); draw(); };
          $$('select', el).forEach(s => s.onchange = draw);
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'Index or sequential scan?', desc: 'A table of 10,000 rows on 100 pages, with a 3-level B-tree. Slide the fraction of rows that match and compare rough page counts. Then check whether an index matches a predicate.',
        mount(el) {
          const FR = [0.0001, 0.0005, 0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1];
          el.innerHTML = `<div class="controls">${slider('fraction step', 0, FR.length - 1, 2)}</div><div class="cost"></div><h4>Does the index match?</h4><div class="controls"><label class="inline">index on <select class="ix">${IDX.map((x, i) => `<option value="${i}">(${x.join(', ')})</option>`).join('')}</select></label><label class="inline">WHERE <select class="pr">${PRED.map((p, i) => `<option value="${i}">${esc(p[0])}</option>`).join('')}</select></label></div><div class="out"></div>`;
          const drawCost = k => {
            const f = FR[k], rows = Math.round(10000 * f), idx = 3 + Math.ceil(rows / 200) + rows, seq = 100;
            const mx = Math.max(idx, seq);
            $('.cost', el).innerHTML = `<p>Matching rows: <b>${fmtN(rows)}</b> (${(f * 100).toFixed(f < 0.01 ? 2 : 0)}%).</p><div class="bars" style="max-width:280px"><div class="bar" style="height:${Math.max(2, 100 * idx / mx)}%"><span>${fmtN(idx)}</span></div><div class="bar" style="height:${100 * seq / mx}%;background:var(--good)"><span>${seq}</span></div></div><div class="barlabels" style="max-width:280px"><div>index path</div><div>seq scan</div></div><p class="small muted">Rough worst case: index = 3 tree levels + leaf pages + one heap fetch per matching row (scattered); sequential = every page once. Real planners also weigh caching, physical correlation and bitmap scans. Cheaper here: <b>${idx < seq ? 'index' : 'sequential scan'}</b>.</p>`;
          };
          const drawMatch = () => {
            const ix = IDX[+$('.ix', el).value], pr = PRED[+$('.pr', el).value]; const ok = usable(ix, pr);
            $('.out', el).innerHTML = `<div class="stepnote">${ok ? `<b class="good">Matches.</b> The predicate constrains the leading column ${ix[0]} (${pr[2]}).${ix.length > 1 && pr[1].includes(ix[1]) ? ` The second column ${ix[1]} narrows it further.` : ''}` : `<b class="bad">Does not match.</b> The predicate is ${pr[2]}${pr[1].length ? `, but the index's leading column is ${ix[0]}` : ''}. The index can't narrow the search; at best it is read in full.`}</div>`;
          };
          bindSlider($('label.inline', el), drawCost); drawCost(2);
          $$('.ix, .pr', el).forEach(s => s.onchange = drawMatch); drawMatch();
        }
      },
    ],
    practice: [
      {
        id: 'ctid', title: 'Read the heap pages', gen() {
          const X = randomHeap(); const live = liveRows(X.H); const other = R.pick(live.filter(r => r[1] !== X.up));
          const order = live.map(r => r[1]);
          return {
            prompt: `<p>Table score(score_id, points). Statements run in this order:</p>${code(X.log.join(';\n') + ';')}${heapHTML(X.H)}`,
            parts: [{ type: 'fields', q: 'Give the current ctid of each row, as (page,slot).', fields: [[X.up, X.newCtid], [other[1], other[0]]].map(([id, c]) => ({ label: `score_id ${id}`, w: 6, answer: c, check: s => String(s).replace(/\s/g, '').replace(/^\(?(\d+),(\d+)\)?$/, '($1,$2)') === c })) },
              { type: 'fields', q: '<code>SELECT score_id FROM score;</code> (no ORDER BY) scans the heap in physical order. In what order are the score_ids returned?', format: 'numbers separated by commas', fields: [{ label: '', w: 16, answer: order.join(', '), check: s => (String(s).match(/\d+/g) || []).join(',') === order.join(',') }] }],
            solution: `<p>The UPDATE wrote a new version of score ${X.up} at <b>${X.newCtid}</b> and left the old one at ${X.oldCtid} dead: ctid is physical and changes, so it is not a logical key. A sequential scan returns live tuples page by page, slot by slot: <b>${order.join(', ')}</b> — not sorted by score_id.</p>`
          };
        }
      },
      {
        id: 'btree', title: 'Trace a B-tree lookup', gen() {
          const D = heapForIndex(R.int(13, 16)); const T = buildBT(D.entries, 4, 8);
          const vals = [...new Set(D.entries.map(e => e.k))].sort((a, b) => a - b);
          let lo, hi; if (R.chance(0.5)) { lo = hi = R.pick(vals); } else { lo = R.pick(vals); hi = R.pick(vals.filter(v => v >= lo && v <= lo + 20)); }
          const S = searchBT(T, lo, hi); const pages = new Set(S.hits.map(e => e.p));
          const pred = lo === hi ? `points = ${lo}` : `points BETWEEN ${lo} AND ${hi}`;
          return {
            prompt: `<p>An index on score(points). Leaf entries are <code>key→(page,slot)</code>.</p>${btHTML(T)}${heapHTML(D.H)}<p><code>SELECT * FROM score WHERE ${pred};</code></p>`,
            parts: [{ type: 'fields', q: 'Using the index:', layout: 'col', fields: [
              { label: 'matching index entries', w: 3, answer: String(S.hits.length), check: ck.int(S.hits.length) },
              { label: 'leaf pages read (the search starts at the first leaf that can hold a match and continues right)', w: 3, answer: String(S.leaves.length), check: ck.int(S.leaves.length) },
              { label: 'distinct heap pages fetched', w: 3, answer: String(pages.size), check: ck.int(pages.size) }] }],
            solution: `${btHTML(T, S)}<p>Root → the first leaf that can hold ${lo}, then right while keys ≤ ${hi}: ${S.leaves.length} leaf page(s), ${S.hits.length} match(es). Their ctids point into heap page(s) ${[...pages].sort().join(', ')}: <b>${pages.size}</b> heap page(s), versus all ${D.H.length} for a sequential scan.</p>`
          };
        }
      },
      {
        id: 'match', title: 'Does the index match the predicate?', gen() {
          const want = R.chance(0.5); let ix, pr;
          for (let t = 0; t < 50; t++) { ix = R.pick(IDX); pr = R.pick(PRED); if (usable(ix, pr) === want) break; }
          const ok = usable(ix, pr);
          return {
            prompt: `<p>score(score_id, player_id, points, played_on) has a B-tree index on <b>(${ix.join(', ')})</b>.</p><p><code>SELECT * FROM score WHERE ${esc(pr[0])};</code></p>`,
            parts: [YN('Can the index narrow the search to the matching entries (its search key matches the predicate)?', ok)],
            solution: `<p><b>${ok ? 'Yes' : 'No'}.</b> The predicate is ${pr[2]}. ${ok ? `It constrains the index's leading column ${ix[0]}, so the search can start at the first matching entry.` : pr[1].length ? `The index is sorted by ${ix[0]} first, and the predicate does not constrain ${ix[0]}: matching entries are spread over the whole index.` : 'No single B-tree search key handles it.'}</p>`
          };
        }
      },
      {
        id: 'path', title: 'Index lookup or sequential scan?', gen() {
          const N = R.pick([20000, 50000, 100000]), perPage = R.pick([50, 100]), P = N / perPage;
          const v = R.int(0, 2);
          let q, rows, ans, why;
          if (v === 0) { rows = R.pick([1, 3, 12, 40]); q = `WHERE customer_id = 4711 (about ${rows} matching rows)`; ans = 0; why = `About 3 index pages + ${rows} heap fetches is far fewer than ${fmtN(P)} pages.`; }
          else if (v === 1) { const f = R.pick([0.4, 0.6, 0.9]); rows = Math.round(N * f); q = `WHERE status = 'shipped' (${Math.round(f * 100)}% of rows match)`; ans = 1; why = `${fmtN(rows)} scattered heap fetches would revisit pages many times; reading all ${fmtN(P)} pages once in order is cheaper.`; }
          else { q = 'ORDER BY created_at DESC LIMIT 10 (index on created_at)'; ans = 0; why = 'The index supplies rows in key order, so the scan can stop after 10 entries instead of sorting the whole table.'; }
          return {
            prompt: `<p>A table with ${fmtN(N)} rows on ${fmtN(P)} heap pages has a B-tree index on the column used below.</p><p><code>SELECT * FROM orders ${esc(q)};</code></p>`,
            parts: [mcFixed('Which access path is likely cheaper?', ['B-tree index lookup', 'Sequential heap scan'], ans, { inline: true })],
            solution: `<p><b>${ans ? 'Sequential scan' : 'Index'}.</b> ${why}</p>`
          };
        }
      },
      {
        id: 'facts', title: 'True or false: storage and indexes', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
