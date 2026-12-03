/* UNIT 9 — DFS, pre/post, topological sort, SCCs */
(() => {
  const DFS_CODE = `DFSAll(G):                      DFS(v, clock):
  clock = 0                       mark v
  unmark all vertices             clock = clock + 1; v.pre = clock
  for each vertex v:              for each edge v→w:
    if v is unmarked:               if w is unmarked:
      clock = DFS(v, clock)            w.parent = v
                                       clock = DFS(w, clock)
                                  clock = clock + 1; v.post = clock
                                  return clock`;
  const CLS = ['tree', 'forward', 'back', 'cross'];
  const CLS_HTML = { tree: 'tree edge', forward: 'forward edge', back: 'back edge', cross: 'cross edge' };
  const ppTable = (g, d, names = g.names) => `<table class="tbl center"><tr><th>vertex</th>${names.map(x => `<th>${x}</th>`).join('')}</tr><tr><td>pre</td>${range(g.n).map(v => `<td>${d.pre[v]}</td>`).join('')}</tr><tr><td>post</td>${range(g.n).map(v => `<td>${d.post[v]}</td>`).join('')}</tr></table>`;
  function intervals(g, d) {
    const W = 600, T = 2 * g.n, sc = (W - 40) / T; const depth = v => { let k = 0; while (d.parent[v] != null) { v = d.parent[v]; k++; } return k; };
    let s = `<svg viewBox="0 0 ${W} ${g.n * 26 + 34}" class="graph" width="${W}">`;
    for (let t = 1; t <= T; t++) s += `<text x="${20 + t * sc - sc / 2}" y="${g.n * 26 + 24}" style="font-size:10px;fill:var(--muted)">${t}</text>`;
    range(g.n).sort((a, b) => d.pre[a] - d.pre[b]).forEach((v, row) => { const x1 = 20 + (d.pre[v] - 1) * sc, x2 = 20 + d.post[v] * sc; s += `<rect x="${x1}" y="${6 + row * 26}" width="${x2 - x1}" height="18" rx="9" style="fill:var(--hl${(depth(v) % 4) + 2});opacity:.85"/><text x="${x1 + 10}" y="${15 + row * 26}" style="font-size:12px;font-weight:700;fill:var(--text)">${g.names[v]}</text>`; });
    return s + '</svg>';
  }
  /* must / might / cannot */
  function infer(pre, post, u, v) {
    const n = pre.length; let par = null;
    for (let w = 0; w < n; w++) if (pre[w] < pre[v] && post[v] < post[w] && (par == null || pre[w] > pre[par])) par = w;
    if (par === u) return 'must';
    if (post[u] < pre[v]) return 'cannot';
    return 'might';
  }
  function randDigraph(n, opt = {}) { return G.random(Object.assign({ n, directed: true, extra: 0.45 }, opt)); }
  const parseGroups = s => s.toUpperCase().split(/[,;|}\n]+/).map(x => [...x.replace(/[^A-Z]/g, '')].sort().join('')).filter(Boolean).sort();
  defUnit({
    id: 'dfs', num: 9, exam: 2, title: 'DFS, topological sort & SCCs', sub: 'Pre/post clocks, edge types, the must/might/cannot question, topological orders, strongly connected components',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Give the pre/post values (alphabetical order). (2) From a pre/post table of an unknown graph, does edge X→Y <b>must / might / cannot</b> exist? (3) Select all valid topological orders, or say which kind of graph has the most of them. (4) List the strongly connected components and draw the metagraph. (5) Reduce a problem to topological sort or cycle detection (rankings, boss fights, spreadsheets).</div>
<h2>DFS with a clock</h2>${code(DFS_CODE)}
<p><b>Parenthesis property:</b> for any u, v the intervals [pre, post] are either nested (one is an ancestor of the other) or disjoint. Never partially overlapping.</p>
<h2>Edge u→v classification by intervals</h2>
<table><tr><th>Type</th><th>Interval picture</th><th>Meaning</th></tr>
<tr><td>Tree</td><td>v directly inside u (u is v's parent)</td><td>DFS discovered v through this edge</td></tr>
<tr><td>Forward</td><td>v inside u but deeper (not a child)</td><td>to a non-child descendant</td></tr>
<tr><td>Back</td><td>u inside v</td><td>to an ancestor, so <b>there is a cycle</b></td></tr>
<tr><td>Cross</td><td>disjoint, v finished first: v.post &lt; u.pre</td><td>to an already-finished, unrelated vertex</td></tr>
<tr><td><b>Impossible</b></td><td>disjoint with u first: u.post &lt; v.pre</td><td>DFS(u) would have visited v</td></tr></table>
<div class="box good"><b>Must / might / cannot recipe:</b> (1) If v's tightest enclosing interval is u's (u is v's parent), the edge u→v <b>must</b> exist: it's the tree edge that discovered v. (2) If u.post &lt; v.pre, it <b>cannot</b> exist. (3) Everything else (forward, back, cross) <b>might</b>.</div>
<h2>Topological sort</h2>
<p>A DAG has a topological order. For every edge u→v in a DAG, u.post &gt; v.post, so <b>reverse postorder is a topological order</b>. A graph has a cycle ⇔ DFS finds a back edge ⇔ some edge u→v has u.post &lt; v.post. More edges mean fewer valid orders: n isolated vertices have n! orders, while a DAG containing a Hamiltonian path (like the complete DAG) has exactly 1.</p>
<h2>Strongly connected components</h2>
<p>u and v are in the same SCC iff each can reach the other. Contracting each SCC to a single vertex gives the <b>metagraph</b>, which is always a DAG. The vertex with the largest post-order lies in a <i>source</i> SCC. Kosaraju–Sharir: DFS on the reversed graph to get post-orders, then DFS the original graph in decreasing post order. Each DFS tree is one SCC. Total O(V + E).</p>`,
    explore: [
      {
        title: 'DFS stepper with pre/post clock', desc: 'Yellow = on the recursion stack, green = finished. Edges get classified as they are examined: tree (solid blue), back (red dashed), forward (green dotted), cross (orange). Below is the parenthesis diagram.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New graph</button><button class="btn sm primary step">Step ▶</button><button class="btn sm all">Run all</button><button class="btn sm reset">Reset</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div><div class="iv"></div>`;
          let g, d, k = 0;
          const draw = () => {
            const pre = {}, post = {}, ecls = {}; let msg = 'Press Step.';
            d.steps.slice(0, k).forEach(s => {
              if (s.t === 'pre') pre[s.v] = s.clock;
              if (s.t === 'post') post[s.v] = s.clock;
              if (s.t === 'tree') ecls[s.k] = 'tree';
              if (s.t === 'see') { ecls[s.k] = post[s.w] === undefined ? 'back' : pre[s.w] > pre[s.v] ? 'fwd' : 'cross'; }
            });
            const last = d.steps[k - 1];
            if (last) msg = last.t === 'pre' ? `clock ${last.clock}: enter ${g.names[last.v]} (pre = ${last.clock})` : last.t === 'post' ? `clock ${last.clock}: finish ${g.names[last.v]} (post = ${last.clock})` : last.t === 'tree' ? `${g.names[last.v]}→${g.names[last.w]}: ${g.names[last.w]} is unmarked, so recurse (tree edge)` : `${g.names[last.v]}→${g.names[last.w]}: ${g.names[last.w]} already marked, so this is a ${{ back: 'back edge (cycle!)', fwd: 'forward edge', cross: 'cross edge' }[ecls[last.k]]}`;
            const vcls = {}; range(g.n).forEach(v => { if (post[v] !== undefined) vcls[v] = 'h4'; else if (pre[v] !== undefined) vcls[v] = 'h1'; }); if (last && last.v != null) vcls[last.v] += ' cur';
            $('.vis', el).innerHTML = G.svg(g, { vcls, ecls, vsub: range(g.n).map(v => pre[v] !== undefined ? `${pre[v]}/${post[v] ?? '·'}` : '') });
            $('.out', el).innerHTML = `<p>${msg}</p>${k === d.steps.length ? ppTable(g, d) + `<p>${g.edges.some(e => d.post[e.u] < d.post[e.v]) ? '<span class="bad">Has a back edge, so the graph has a cycle.</span>' : `<span class="good">No back edges, so it's a DAG. Reverse postorder: ${range(g.n).sort((a, b) => d.post[b] - d.post[a]).map(v => g.names[v]).join(' ')}</span>`}</p>` : ''}`;
            $('.iv', el).innerHTML = k === d.steps.length ? intervals(g, d) : '';
          };
          const fresh = () => { g = randDigraph(R.int(5, 7)); d = G.dfsAll(g); k = 0; draw(); };
          $('.newg', el).onclick = fresh; $('.reset', el).onclick = () => { k = 0; draw(); };
          $('.step', el).onclick = () => { if (k < d.steps.length) k++; draw(); }; $('.all', el).onclick = () => { k = d.steps.length; draw(); };
          fresh();
        }
      },
      {
        title: 'SCCs and the metagraph', desc: 'Vertices are colored by strongly connected component. The metagraph (one node per SCC) is always a DAG.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New graph</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          const go = () => {
            const g = randDigraph(R.int(6, 8), { extra: 0.6 }); const S = G.scc(g);
            const vcls = {}; S.comp.forEach((c, v) => vcls[v] = 'h' + (c % 5 + 1));
            const ecls = {}; g.edges.forEach((e, k) => { if (S.comp[e.u] !== S.comp[e.v]) ecls[k] = 'dim'; });
            const nm = c => '{' + S.comps[c].map(v => g.names[v]).join('') + '}';
            $('.vis', el).innerHTML = G.svg(g, { vcls, ecls });
            $('.out', el).innerHTML = `<p><b>${S.comps.length} SCCs:</b> ${S.comps.map((c, i) => nm(i)).join(' ')}</p><p><b>Metagraph edges:</b> ${S.medges.map(([a, b]) => `${nm(a)}→${nm(b)}`).join(', ') || 'none'}</p><p>Source SCCs: ${S.comps.map((c, i) => i).filter(i => !S.inDeg[i]).map(nm).join(' ')} · Sink SCCs: ${S.comps.map((c, i) => i).filter(i => !S.outDeg[i]).map(nm).join(' ')}</p><p class="small muted">Grey edges go between components (metagraph edges). Colored edges stay inside one.</p>`;
          };
          $('.go', el).onclick = go; go();
        }
      },
    ],
    practice: [
      {
        id: 'prepost', title: 'Compute pre/post values', gen() {
          const g = randDigraph(R.int(5, 6)); const d = G.dfsAll(g);
          return { prompt: `<p>Run DFSAll on this directed graph. Both loops process vertices in <b>alphabetical order</b>.</p><div class="vis">${G.svg(g)}</div>`, parts: [{ type: 'fields', q: 'Give pre and post for every vertex.', fields: range(g.n).flatMap(v => [{ label: `${g.names[v]}.pre`, w: 2, answer: String(d.pre[v]), check: ck.int(d.pre[v]) }, { label: `${g.names[v]}.post`, w: 2, answer: String(d.post[v]), check: ck.int(d.post[v]) }]) }], solution: `${ppTable(g, d)}${intervals(g, d)}` };
        }
      },
      {
        id: 'classify', title: 'Classify edges (tree / forward / back / cross)', gen() {
          let g, d, es;
          for (let t = 0; t < 50; t++) { g = randDigraph(R.int(5, 7), { extra: 0.6 }); d = G.dfsAll(g); es = g.edges.map((e, k) => ({ e, k, c: G.classify(d.pre, d.post, d.parent, e.u, e.v) })); if (new Set(es.map(x => x.c)).size >= 3) break; }
          const pick = R.sample(es, Math.min(4, es.length));
          return { prompt: `<p>DFSAll (alphabetical) gives these values:</p><div class="row"><div class="vis">${G.svg(g, { vsub: range(g.n).map(v => `${d.pre[v]}/${d.post[v]}`) })}</div><div>${ppTable(g, d)}</div></div>`, parts: pick.map(x => mcFixed(`Edge <b>${G.edgeName(g, x.e)}</b> is a`, CLS.map(c => CLS_HTML[c]), CLS.indexOf(x.c), { inline: true })), solution: `<p>${pick.map(x => `${G.edgeName(g, x.e)}: [${d.pre[x.e.u]},${d.post[x.e.u]}] vs [${d.pre[x.e.v]},${d.post[x.e.v]}], so ${CLS_HTML[x.c]}`).join('<br>')}</p>` };
        }
      },
      {
        id: 'infer', title: 'Must / might / cannot exist (Exam 2 practice)', gen() {
          const n = R.int(4, 5); const g = randDigraph(n, { extra: 0.5 }); const d = G.dfsAll(g);
          const pairs = []; for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) if (u !== v) pairs.push([u, v]);
          let pick = R.sample(pairs, 6); if (!pick.some(([u, v]) => infer(d.pre, d.post, u, v) === 'must')) { const m = pairs.find(([u, v]) => infer(d.pre, d.post, u, v) === 'must'); if (m) pick[0] = m; }
          pick = R.shuffle(pick);
          const opts = ['must exist', 'might exist', 'cannot exist'];
          return { prompt: `<p>DFSAll was run on an <b>unknown</b> directed graph and produced:</p>${ppTable(g, d)}`, parts: pick.map(([u, v]) => mcFixed(`Edge <b>${g.names[u]} → ${g.names[v]}</b>`, opts, ['must', 'might', 'cannot'].indexOf(infer(d.pre, d.post, u, v)), { inline: true })), solution: `${intervals(g, d)}<p>${pick.map(([u, v]) => { const r = infer(d.pre, d.post, u, v); return `${g.names[u]}→${g.names[v]}: ${r === 'must' ? `${g.names[u]} is ${g.names[v]}'s parent (tightest enclosing interval), so this tree edge must exist` : r === 'cannot' ? `${g.names[u]}.post = ${d.post[u]} &lt; ${g.names[v]}.pre = ${d.pre[v]}: DFS(${g.names[u]}) would have discovered ${g.names[v]}` : (d.pre[u] < d.pre[v] && d.post[v] < d.post[u] ? 'possible forward edge' : d.pre[v] < d.pre[u] && d.post[u] < d.post[v] ? 'possible back edge' : 'possible cross edge (to an already-finished vertex)')}`; }).join('<br>')}</p>` };
        }
      },
      {
        id: 'topo', title: 'Topological orders: select / write / count', gen() {
          const g = randDigraph(R.int(5, 7), { orient: 'dag', extra: 0.35 });
          const cand = new Set(); for (let t = 0; t < 3; t++) cand.add(G.randomTopo(g).join(','));
          while (cand.size < 5) { const o = G.randomTopo(g); const i = R.int(0, o.length - 2); [o[i], o[i + 1]] = [o[i + 1], o[i]]; if (R.chance(0.3)) { const j = R.int(0, o.length - 1); o.splice(j, 1); } cand.add(o.join(',')); }
          const opts = R.shuffle([...cand]).map(s => s.split(',').map(Number));
          const cnt = G.countTopo(g);
          return { prompt: `<div class="vis">${G.svg(g)}</div>`, parts: [{ type: 'multi', q: 'Select <b>all</b> valid topological orders.', options: opts.map(o => o.map(v => g.names[v]).join(' ')), answer: opts.map((o, i) => G.isTopo(g, o) ? i : -1).filter(i => i >= 0) }, { type: 'fields', q: 'Write any valid topological order.', format: 'letters', fields: [{ label: '', w: 14, answer: G.randomTopo(g).map(v => g.names[v]).join(' '), check: s => { const o = [...L(s)].map(c => g.names.indexOf(c)); return G.isTopo(g, o); } }] }, { type: 'fields', q: 'How many topological orders does this graph have?', fields: [{ label: '', w: 4, answer: String(cnt), check: ck.int(cnt) }] }], solution: `<p>An order is valid iff every edge points forward in it (and every vertex appears exactly once). Invalid options either have an edge pointing backward or are missing a vertex.</p><p>Total orders: ${cnt}.</p>` };
        }
      },
      {
        id: 'scc', title: 'List the strongly connected components', gen() {
          let g, S; for (let t = 0; t < 60; t++) { g = randDigraph(R.int(6, 8), { extra: 0.6 }); S = G.scc(g); if (S.comps.some(c => c.length > 1) && S.comps.length >= 3) break; }
          const groups = S.comps.map(c => c.map(v => g.names[v]).join('')); const key = groups.map(x => [...x].sort().join('')).sort();
          const nm = c => '{' + S.comps[c].map(v => g.names[v]).join('') + '}';
          const srcIdx = S.comps.map((c, i) => i);
          return { prompt: `<div class="vis">${G.svg(g)}</div>`, parts: [{ type: 'fields', q: 'List the SCCs.', format: 'groups separated by commas, e.g. AEF, CD, B', fields: [{ label: '', w: 24, answer: groups.join(', '), check: s => { const p = parseGroups(s); return p.length === key.length && p.every((x, i) => x === key[i]); } }] }, { type: 'multi', q: 'Which SCCs are <b>sinks</b> in the metagraph (no outgoing metagraph edges)?', options: srcIdx.map(nm), answer: srcIdx.filter(i => !S.outDeg[i]) }], solution: `<p>SCCs: ${srcIdx.map(nm).join(' ')}. Metagraph edges: ${S.medges.map(([a, b]) => `${nm(a)}→${nm(b)}`).join(', ') || 'none'}.</p>` };
        }
      },
      {
        id: 'cycle', title: 'Cycle or DAG? (via post-order)', gen() {
          const dag = R.chance(0.5); let g; for (let t = 0; t < 100; t++) { g = randDigraph(R.int(5, 7), dag ? { orient: 'dag' } : { extra: 0.5 }); if (G.hasCycle(g) === !dag) break; } const d = G.dfsAll(g);
          const back = g.edges.filter(e => d.post[e.u] < d.post[e.v]);
          return { prompt: `<div class="vis">${G.svg(g, { vsub: range(g.n).map(v => `${d.pre[v]}/${d.post[v]}`) })}</div><p class="small">Labels are pre/post from DFSAll.</p>`, parts: [YN('Does the graph contain a directed cycle?', back.length > 0)], solution: back.length ? `<p>Back edge${back.length > 1 ? 's' : ''}: ${back.map(e => `${G.edgeName(g, e)} (post ${d.post[e.u]} &lt; ${d.post[e.v]})`).join(', ')}. A back edge means a cycle.</p>` : `<p>Every edge u→v has u.post &gt; v.post, so there are no back edges and the graph is a DAG.</p>` };
        }
      },
      {
        id: 'topofacts', title: 'Topological-order facts', gen() {
          const bank = [
            ['Which has the most distinct topological orders?', 'A directed graph with n nodes and 0 edges (n! orders)', ['A directed tree with n nodes and n − 1 edges', 'A complete DAG with n(n−1)/2 edges', 'They all have the same number']],
            ['A complete DAG on n vertices (an edge between every pair, no cycles) has how many topological orders?', 'Exactly 1', ['n', 'n!', '2ⁿ']],
            ['In a DAG, for every edge u→v, DFS guarantees', 'u.post &gt; v.post', ['u.pre &lt; v.pre', 'u.post &lt; v.post', 'u.pre &gt; v.pre']],
            ['A topological order can be computed by', 'listing vertices in decreasing post-order', ['listing vertices in increasing pre-order', 'listing vertices in increasing post-order', 'BFS from any vertex']],
            ['A directed graph has a topological order if and only if', 'it has no directed cycle', ['it is connected', 'it has a source', 'every vertex has in-degree ≤ 1']],
            ['The metagraph of SCCs is always', 'a DAG', ['a tree', 'strongly connected', 'a path']],
            ['For memoizing a recurrence, a valid evaluation order is', 'a reverse topological order of the dependency graph (dependencies first)', ['any topological order of the dependency graph', 'BFS order from the answer', 'alphabetical order']],
          ];
          const [q, a, d] = R.pick(bank); return { prompt: '', parts: [mcPart(q, a, d)] };
        }
      },
    ],
  });
})();
