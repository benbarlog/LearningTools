/* UNIT 8 — Whatever-first search, BFS */
const NM = (() => {
  // number maze: grid of positive ints; moves by exactly the cell value in 4 directions
  function make(n) { const M = range(n).map(() => range(n).map(() => R.int(1, n - 1))); M[n - 1][n - 1] = 0; return M; }
  const DIRS = [[-1, 0, 'V', 'up'], [1, 0, 'V', 'down'], [0, -1, 'H', 'left'], [0, 1, 'H', 'right']];
  function solve(M, variant = 'basic') {
    const n = M.length, key = s => s.join(',');
    const start = variant === 'basic' ? [0, 0] : variant === 'alt' ? [0, 0, 'N'] : [0, 0, 0];
    const dist = new Map([[key(start), 0]]), par = new Map(), Q = [start]; let edges = 0;
    while (Q.length) {
      const s = Q.shift(), [r, c] = s, k = M[r][c];
      if (r === n - 1 && c === n - 1 && (variant !== 'mod5' || s[2] === 0)) {
        const path = []; let x = key(s); while (x) { path.unshift(x); x = par.get(x); }
        return { d: dist.get(key(s)), states: dist.size, edges, path: path.map(p => p.split(',')) };
      }
      if (k === 0) continue;
      for (const [dr, dc, ax] of DIRS) {
        const nr = r + dr * k, nc = c + dc * k; if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
        if (variant === 'alt' && s[2] === ax) continue;
        const t = variant === 'basic' ? [nr, nc] : variant === 'alt' ? [nr, nc, ax] : [nr, nc, (s[2] + 1) % 5];
        edges++;
        if (!dist.has(key(t))) { dist.set(key(t), dist.get(key(s)) + 1); par.set(key(t), key(s)); Q.push(t); }
      }
    }
    return { d: -1, states: dist.size, edges, path: [] };
  }
  function gen(n, variant, wantSolvable = R.chance(0.85)) {
    for (let t = 0; t < 300; t++) { const M = make(n); const s = solve(M, variant); if ((s.d >= 0) === wantSolvable && (s.d !== 1)) return { M, s }; }
    const M = make(n); return { M, s: solve(M, variant) };
  }
  function html(M, o = {}) {
    const n = M.length, on = new Set((o.path || []).map(p => p[0] + ',' + p[1]));
    return `<table class="grid">${M.map((row, r) => `<tr>${row.map((v, c) => `<td class="${r === 0 && c === 0 ? 's' : ''} ${r === n - 1 && c === n - 1 ? 't' : ''} ${on.has(r + ',' + c) && !(r === 0 && c === 0) && !(r === n - 1 && c === n - 1) ? 'r' : ''} ${o.click ? 'click' : ''}" data-r="${r}" data-c="${c}">${v === 0 ? '★' : v}${o.lab && o.lab[r][c] != null ? `<div style="font-size:.65rem;color:var(--muted);line-height:1">${o.lab[r][c]}</div>` : ''}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  return { make, solve, gen, html };
})();
const SNL = (() => {
  function gen() {
    for (let t = 0; t < 500; t++) {
      const n = 5, N = 25, k = R.pick([3, 4]);
      const rowOf = x => Math.floor((x - 1) / n);
      const used = new Set([1, N]); const jumps = {};
      const nL = R.int(2, 3), nS = R.int(2, 3); let ok = true;
      for (let i = 0; i < nL + nS; i++) {
        let a, b, tries = 0;
        do { a = R.int(2, N - 1); b = R.int(2, N - 1); tries++; } while ((used.has(a) || used.has(b) || rowOf(a) === rowOf(b) || (i < nL ? b < a : b > a)) && tries < 200);
        if (tries >= 200) { ok = false; break; }
        used.add(a); used.add(b); jumps[a] = b;
      }
      if (!ok) continue;
      const dist = { 1: 0 }, Q = [1], par = {};
      while (Q.length) { const x = Q.shift(); for (let j = 1; j <= k; j++) { let y = x + j; if (y > N) break; if (jumps[y]) y = jumps[y]; if (dist[y] === undefined) { dist[y] = dist[x] + 1; par[y] = [x, x + j]; Q.push(y); } } }
      if (dist[N] === undefined || dist[N] < 3) continue;
      const moves = []; let y = N; while (y !== 1) { moves.unshift(par[y]); y = par[y][0]; }
      return { n, N, k, jumps, d: dist[N], moves };
    }
  }
  function html(S) {
    const { n, jumps } = S; let s = '<table class="grid">';
    for (let row = n - 1; row >= 0; row--) {
      s += '<tr>';
      const cells = range(n).map(c => row * n + c + 1); if (row % 2 === 1) cells.reverse();
      cells.forEach(x => { const j = jumps[x]; s += `<td style="width:52px;height:44px" class="${x === 1 ? 's' : x === S.N ? 't' : ''}">${x}${j ? `<div style="font-size:.68rem;color:${j > x ? 'var(--good)' : 'var(--bad)'}">${j > x ? '🪜→' : '🐍→'}${j}</div>` : ''}</td>`; });
      s += '</tr>';
    }
    return s + '</table>';
  }
  return { gen, html };
})();

(() => {
  const BAGS = { stack: 'stack (push neighbors alphabetically; take the most recently added)', queue: 'queue (take the oldest entry)', alpha: 'bag that removes the alphabetically first vertex', pq: 'priority queue keyed by path length (ties: alphabetical)' };
  const WFS_CODE = `WFS(s):
  put s into the bag                (0)
  while the bag is not empty:
    take v from the bag             (3)
    if v is unmarked:
      mark v                        (2)
      for each edge {v, w}:
        put w into the bag          (1)`;
  const CONCEPTS = [
    ['WFS with a <b>queue</b> as the bag is', 'breadth-first search: it marks vertices in order of their number of edges from s', ['depth-first search', "Dijkstra's algorithm", "Prim's algorithm"]],
    ['WFS with a <b>stack</b> as the bag behaves like', 'depth-first search', ['breadth-first search', "Dijkstra's algorithm", 'topological sort']],
    ['WFS with a <b>priority queue keyed by total path weight</b> is', "Dijkstra's algorithm (shortest paths, non-negative weights)", ["Prim's MST algorithm", 'BFS', 'DFS']],
    ['WFS with a priority queue keyed by <b>the weight of the edge used to reach w</b> is', "Prim's minimum spanning tree algorithm", ["Dijkstra's algorithm", 'BFS', 'widest-path search']],
    ['WFS with a <b>max</b>-priority queue keyed by <b>the smallest edge weight along the path</b> finds', 'maximum-bottleneck (widest) paths', ['shortest paths', 'minimum spanning trees', 'strongly connected components']],
    ['With a stack or queue, WFS on a graph with V vertices and E edges runs in', 'O(V + E)', ['O(V²)', 'O(E log V)', 'O(V·E)']],
    ['With a binary-heap priority queue, WFS runs in', 'O(E log E) = O(E log V)', ['O(V + E)', 'O(V log V)', 'O(E²)']],
    ['WFS(s) marks exactly', 'the vertices reachable from s', ['all vertices', 'the neighbors of s', 'the vertices on a shortest path']],
    ['Counting the number of times WFSAll calls WFS gives', 'the number of connected components', ['the number of edges', 'the diameter', 'the number of cycles']],
    ['BFS correctly finds shortest paths in graphs with arbitrary positive edge weights.', 'False: BFS minimizes the number of edges, not the total weight', ['True', 'True if the weights are distinct', 'True for undirected graphs']],
    ['In WFS, line (0) “put s into the bag” runs', 'O(1) times', ['O(V) times', 'O(E) times', 'O(V + E) times']],
    ['In WFS, line (2) “mark v” runs', 'O(V) times (each vertex is marked at most once)', ['O(E) times', 'O(1) times', 'O(V·E) times']],
    ['In WFS, line (1) “put w into the bag” runs', 'O(E) times (each edge {v,w} is scanned at most twice)', ['O(V) times', 'O(V²) times', 'O(1) times']],
    ['In WFS, line (3) “take v from the bag” runs', 'O(E) times: one take per put, and there are O(E) puts', ['O(V) times', 'O(1) times', 'O(V²) times']],
  ];
  function wfsPrompt(g, bag, weighted) {
    return `<p>Run <b>WFS(A)</b> with a ${BAGS[bag]}. Neighbors are processed in alphabetical order.</p><div class="vis">${G.svg(g, { weights: weighted })}</div>`;
  }
  defUnit({
    id: 'wfs', num: 8, exam: 2, title: 'Whatever-first search & BFS', sub: 'The generic bag algorithm, traces, runtime, components, BFS for fewest moves',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Trace WFS: which vertex is taken, the bag contents, and the marked set after each iteration (handout). (2) Give the order vertices get marked with a priority-queue bag (Quiz 6). (3) Bound how many times each line runs and give the total runtime (HW8). (4) Model a game as a graph and use BFS for the fewest moves (Snakes and Ladders, number maze).</div>
<h2>The algorithm</h2>
${code(WFS_CODE)}
<p>Every vertex reachable from s gets marked exactly once. Marked vertices can still be put into the bag again; they're just skipped when taken.</p>
<table><tr><th>Bag</th><th>Becomes</th><th>Use</th></tr>
<tr><td>Queue</td><td>BFS</td><td>Fewest edges from s; layer-by-layer</td></tr>
<tr><td>Stack</td><td>DFS-like</td><td>Reachability, deep exploration</td></tr>
<tr><td>PQ: path weight</td><td>Dijkstra</td><td>Shortest weighted paths (weights ≥ 0)</td></tr>
<tr><td>PQ: edge weight</td><td>Prim</td><td>Minimum spanning tree</td></tr>
<tr><td>Max-PQ: bottleneck</td><td>Widest path</td><td>Maximum-capacity route</td></tr></table>
<h2>Runtime (HW8)</h2>
<p>(0) runs O(1) times. (2) “mark v” runs ≤ V times. (1) “put w” runs ≤ 2E times in undirected graphs, since each edge is scanned once from each endpoint (≤ E times if directed). (3) “take v” runs once per put, so O(E). Total: <b>O(V + E)</b> for a stack or queue, and O(E log E) for a priority queue.</p>
<h2>Trace technique (fast and exact)</h2>
<ol><li>Write a table: iteration · took · bag after · marked.</li><li>When you take an <i>unmarked</i> vertex, mark it and add <b>all</b> of its neighbors (marked ones too!) in alphabetical order.</li><li>When you take a marked vertex, nothing happens except the bag shrinks.</li><li>PQ: each entry is (vertex, total path weight). Always take the smallest; ties go to the alphabetically earlier vertex.</li></ol>
<h2>Modeling: fewest moves = BFS</h2>
<p>Snakes and Ladders: one vertex per square. Edges go from x to the landing square of x + j for j = 1..k (after following any snake or ladder). BFS from square 1 gives the minimum number of moves, with V = n², E ≤ k·n², so O(n²) for constant k. In a number maze, vertices are cells and edges are the legal jumps. Here O(n²).</p>`,
    explore: [
      {
        title: 'WFS stepper (any bag)', desc: 'Choose a bag type and step. Blue = just taken, green = marked, highlighted edges = the edge that first reached each vertex (the WFS tree). The trace table builds as you go.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="bag">${Object.keys(BAGS).map(b => `<option value="${b}">${b === 'pq' ? 'priority queue (Dijkstra)' : b}</option>`).join('')}</select><button class="btn sm newg">🎲 New graph</button><button class="btn sm primary step">Step ▶</button><button class="btn sm all">Run all</button><button class="btn sm reset">Reset</button></div><div class="row"><div class="vis"></div><div class="grow tr"></div></div>`;
          let g, res, k = 0;
          const draw = () => {
            const bag = $('.bag', el).value; const rows = res.rows.slice(0, k + 1); const last = rows[rows.length - 1];
            const marked = new Set(last.marked.map(x => g.names.indexOf(x)));
            const vcls = {}; marked.forEach(v => vcls[v] = 'h4'); if (last.v != null) vcls[last.v] = (vcls[last.v] || '') + ' cur';
            const ecls = {}; g.edges.forEach((e, i) => { const tree = (marked.has(e.v) && res.parent[e.v] === e.u) || (marked.has(e.u) && res.parent[e.u] === e.v); if (tree) ecls[i] = 'tree'; });
            $('.vis', el).innerHTML = G.svg(g, { vcls, ecls, weights: bag === 'pq', vsub: bag === 'pq' ? range(g.n).map(v => marked.has(v) ? 'd=' + res.dist[v] : '') : null });
            $('.tr', el).innerHTML = `<table class="tbl"><tr><th>iter</th><th>took</th><th>bag after</th><th>marked</th></tr>${rows.map(r => `<tr><td>${r.it}</td><td>${r.took}</td><td class="mono">${r.bag.join(' ') || '∅'}</td><td>${r.marked.join(' ')}</td></tr>`).join('')}</table><p class="small">${last.note || ''}</p>${k === res.rows.length - 1 ? `<p class="good">Done. Mark order: ${res.order.map(v => g.names[v]).join(' ')} · total puts: ${res.puts} (= 1 + 2|E| = ${1 + 2 * g.edges.length} for a connected undirected graph)</p>` : ''}`;
          };
          const reset = () => { res = G.wfs(g, 0, $('.bag', el).value); k = 0; draw(); };
          const fresh = () => { g = G.random({ n: R.int(5, 7), extra: 0.35, weighted: true, wmin: 1, wmax: 9 }); reset(); };
          $('.bag', el).onchange = reset; $('.newg', el).onclick = fresh; $('.reset', el).onclick = reset;
          $('.step', el).onclick = () => { if (k < res.rows.length - 1) k++; draw(); };
          $('.all', el).onclick = () => { k = res.rows.length - 1; draw(); };
          fresh();
        }
      },
      {
        title: 'Number maze: BFS layers', desc: 'Each cell shows its BFS distance from the start (blank = unreachable). The highlighted path is a shortest solution. Click a cell to change its number.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="n"><option>4</option><option selected>5</option><option>6</option></select><button class="btn sm primary go">🎲 New maze</button></div><div class="row"><div class="g"></div><div class="grow out"></div></div>`;
          let M;
          const draw = () => {
            const n = M.length; const lab = range(n).map(() => range(n).map(() => null));
            const dist = { '0,0': 0 }, Q = [[0, 0]];
            while (Q.length) { const [r, c] = Q.shift(), k = M[r][c]; if (!k) continue; for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const nr = r + dr * k, nc = c + dc * k; if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue; if (dist[nr + ',' + nc] === undefined) { dist[nr + ',' + nc] = dist[r + ',' + c] + 1; Q.push([nr, nc]); } } }
            Object.entries(dist).forEach(([k, d]) => { const [r, c] = k.split(',').map(Number); lab[r][c] = 'd=' + d; });
            const s = NM.solve(M);
            $('.g', el).innerHTML = NM.html(M, { path: s.path, lab, click: true });
            $('.out', el).innerHTML = `<p>${s.d >= 0 ? `Minimum moves: <b>${s.d}</b>` : '<b class="bad">No solution</b>: ★ is unreachable.'}</p><p class="small muted">Graph: V = n² = ${n * n} cells, each with ≤ 4 out-edges, so BFS is O(n²).</p>`;
            $$('td', el).forEach(td => td.onclick = () => { const r = +td.dataset.r, c = +td.dataset.c; if (r === n - 1 && c === n - 1) return; M[r][c] = M[r][c] % (n - 1) + 1; draw(); });
          };
          $('.go', el).onclick = () => { M = NM.gen(+$('.n', el).value, 'basic').M; draw(); }; $('.n', el).onchange = $('.go', el).onclick; $('.go', el).onclick();
        }
      },
    ],
    practice: [
      {
        id: 'order', title: 'WFS mark order (stack / queue / alphabetical)', gen() {
          const bag = R.pick(['stack', 'queue', 'alpha']); const g = G.random({ n: R.int(5, 7), extra: 0.35 }); const res = G.wfs(g, 0, bag);
          const ans = res.order.map(v => g.names[v]).join(' ');
          return { prompt: wfsPrompt(g, bag, false), parts: [{ type: 'fields', q: 'In what order are the vertices marked?', format: 'letters, e.g. A C B D', fields: [{ label: '', w: 16, answer: ans, check: ck.seq(ans) }] }], solution: `<table class="tbl"><tr><th>iter</th><th>took</th><th>bag after</th><th>marked</th></tr>${res.rows.map(r => `<tr><td>${r.it}</td><td>${r.took}</td><td class="mono">${r.bag.join(' ') || '∅'}</td><td>${r.marked.join(' ')}</td></tr>`).join('')}</table>` };
        }
      },
      {
        id: 'pq', title: 'WFS with a priority queue (Quiz 6)', gen() {
          let g, res;
          for (let t = 0; t < 50; t++) { g = G.random({ n: R.int(5, 7), extra: 0.4, weighted: true, wmin: 1, wmax: 15 }); res = G.wfs(g, 0, 'pq'); const dj = G.dijkstra(g, 0); if (dj.tight.every((c, v) => v === 0 || c === 1)) break; }
          const ans = res.order.map(v => g.names[v]).join(' ');
          return { prompt: `<p>Run WFS(A) where the bag is a priority queue: remove the entry with the smallest priority first. A neighbor's priority is the total weight of the path used to reach it. A starts with priority 0. Ties go to the alphabetically earliest vertex.</p><div class="vis">${G.svg(g, { weights: true })}</div>`, parts: [{ type: 'fields', q: 'In what order are the vertices marked?', format: 'letters', fields: [{ label: '', w: 16, answer: ans, check: ck.seq(ans) }] }, { type: 'fields', q: 'With what priority (distance from A) is each vertex marked?', fields: g.names.map((nm, v) => ({ label: nm, w: 3, answer: String(res.dist[v]), check: ck.int(res.dist[v]) })) }], solution: `<table class="tbl"><tr><th>iter</th><th>took</th><th>bag after (vertex:priority)</th><th>marked</th></tr>${res.rows.map(r => `<tr><td>${r.it}</td><td>${r.took}</td><td class="mono">${r.bag.join(' ') || '∅'}</td><td>${r.marked.join(' ')}</td></tr>`).join('')}</table>` };
        }
      },
      {
        id: 'trace', title: 'Trace table: bag and marked set after iteration k', gen() {
          const bag = R.pick(['stack', 'queue', 'alpha']); const g = G.random({ n: R.int(4, 6), extra: 0.4 }); const res = G.wfs(g, 0, bag);
          const k = R.int(2, Math.min(res.rows.length - 2, 6)); const row = res.rows[k];
          return { prompt: wfsPrompt(g, bag, false), parts: [{ type: 'fields', q: `After iteration <b>${k}</b> (iteration 1 takes A out), what did that iteration take out, what is in the bag (as a multiset), and which vertices are marked?`, format: 'letters; the bag may contain repeats like B C C', fields: [{ label: 'took', w: 3, answer: row.took, check: ck.seq(row.took) }, { label: 'bag', w: 18, answer: row.bag.join(' ') || 'empty', check: s => row.bag.length ? ck.set(row.bag.join(''))(s) : /^\s*(empty|∅|-|none)?\s*$/i.test(s) }, { label: 'marked', w: 12, answer: row.marked.join(' '), check: ck.set(row.marked.join('')) }] }], solution: `<table class="tbl"><tr><th>iter</th><th>took</th><th>bag after</th><th>marked</th></tr>${res.rows.map((r, i) => `<tr style="${i === k ? 'font-weight:700' : ''}"><td>${r.it}</td><td>${r.took}</td><td class="mono">${r.bag.join(' ') || '∅'}</td><td>${r.marked.join(' ')}</td></tr>`).join('')}</table>` };
        }
      },
      {
        id: 'runtime', title: 'WFS runtime and bag facts', gen() { const qs = R.sample(CONCEPTS, 2); return { prompt: code(WFS_CODE), parts: qs.map(([q, a, d]) => mcPart(q, a, d)) }; }
      },
      {
        id: 'puts', title: 'Count the puts', gen() {
          const g = G.random({ n: R.int(5, 8), extra: 0.4, connected: R.chance(0.7) });
          const reach = G.reach(g, 0); const deg = new Array(g.n).fill(0); g.edges.forEach(e => { deg[e.u]++; deg[e.v]++; });
          const puts = 1 + sum(range(g.n).filter(v => reach[v]).map(v => deg[v]));
          return { prompt: `<div class="vis">${G.svg(g)}</div>${code(WFS_CODE)}`, parts: [{ type: 'fields', q: 'Running WFS(A), how many times is something put into the bag in total (lines (0) and (1) combined)?', fields: [{ label: '', w: 4, answer: String(puts), check: ck.int(puts) }] }], solution: `<p>1 for s, plus deg(v) for each marked vertex v: 1 + ${range(g.n).filter(v => reach[v]).map(v => deg[v]).join(' + ')} = ${puts}. For a connected undirected graph that's 1 + 2|E|.</p>` };
        }
      },
      {
        id: 'comps', title: 'Count connected components (WFSAll)', gen() {
          const c = R.int(1, 3); const g = G.random({ n: R.int(6, 9), extra: 0.3, connected: false, components: c });
          return { prompt: `<div class="vis">${G.svg(g)}</div>`, parts: [{ type: 'fields', q: 'How many connected components does this graph have?', fields: [{ label: '', w: 3, answer: String(c), check: ck.int(c) }] }], solution: `<p>WFSAll calls WFS once per component: ${c}.</p>` };
        }
      },
      {
        id: 'maze', title: 'Number maze: minimum moves (BFS)', gen() {
          const n = R.pick([4, 5, 5]); const { M, s } = NM.gen(n, 'basic');
          return { prompt: `<p>The token starts top-left and must reach ★ (bottom-right). From a square labeled k you move exactly k squares up, down, left, or right, staying on the board.</p>${NM.html(M)}`, parts: [{ type: 'fields', q: 'Minimum number of moves (or “none”):', fields: [{ label: '', w: 5, answer: s.d < 0 ? 'none' : String(s.d), check: ck.intOrNone(s.d) }] }], solution: s.d >= 0 ? `${NM.html(M, { path: s.path })}<p>A shortest path: ${s.path.map(p => `(${+p[0] + 1},${+p[1] + 1})`).join(' → ')}. That's ${s.d} moves.</p>` : '<p>BFS from the start never reaches ★.</p>' };
        }
      },
      {
        id: 'snl', title: 'Snakes and Ladders: fewest moves (HW8)', gen() {
          const S = SNL.gen();
          return { prompt: `<p>Each move advances the token 1 to <b>${S.k}</b> squares. Landing on the bottom of a ladder 🪜 climbs it, and landing on the head of a snake 🐍 slides down. Start on 1; reach ${S.N}.</p>${SNL.html(S)}`, parts: [{ type: 'fields', q: 'Fewest moves:', fields: [{ label: '', w: 3, answer: String(S.d), check: ck.int(S.d) }] }], solution: `<p>BFS over squares. One optimal sequence: ${S.moves.map(([a, b]) => `${a}→${b}${S.jumps[b] ? `⇒${S.jumps[b]}` : ''}`).join(', ')}.</p>` };
        }
      },
    ],
  });
})();
