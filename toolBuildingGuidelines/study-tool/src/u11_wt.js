/* UNIT 11 — Weighted graphs: Dijkstra, MST, bottleneck paths, meeting city */
(() => {
  const wg = (n, o = {}) => G.random(Object.assign({ n, weighted: true, distinctW: true, wmin: 1, wmax: 20, extra: 0.45 }, o));
  /* Dijkstra with full trace (tentative distances per round) */
  function dijk(g, s) {
    const adj = G.adj(g), dist = new Array(g.n).fill(Infinity), par = new Array(g.n).fill(null), done = new Array(g.n).fill(false), steps = [], order = [];
    dist[s] = 0;
    for (;;) {
      let u = -1; for (let v = 0; v < g.n; v++) if (!done[v] && dist[v] < Infinity && (u < 0 || dist[v] < dist[u] || (dist[v] === dist[u] && v < u))) u = v;
      if (u < 0) break; done[u] = true; order.push(u);
      const relax = [];
      for (const { v, w, k } of adj[u]) if (!done[v] && dist[u] + w < dist[v]) { relax.push([v, dist[v], dist[u] + w, k]); dist[v] = dist[u] + w; par[v] = u; }
      steps.push({ u, relax, dist: dist.slice(), par: par.slice(), done: done.slice() });
    }
    return { dist, par, order, steps };
  }
  function uniqueSPT(g, s) { const t = G.dijkstra(g, s).tight; return t.every((c, v) => v === s || c === 1); }
  function prim(g, s = 0) {
    const inT = new Array(g.n).fill(false), tree = [], steps = []; inT[s] = true;
    for (let it = 1; it < g.n; it++) {
      let best = -1; g.edges.forEach((e, k) => { if (inT[e.u] !== inT[e.v] && (best < 0 || e.w < g.edges[best].w)) best = k; });
      if (best < 0) break; const e = g.edges[best]; inT[e.u] = inT[e.v] = true; tree.push(best); steps.push(best);
    }
    return { tree, steps };
  }
  function widest(g, s) {
    const adj = G.adj(g), best = new Array(g.n).fill(-Infinity), par = new Array(g.n).fill(null), done = new Array(g.n).fill(false); best[s] = Infinity;
    for (let it = 0; it < g.n; it++) {
      let u = -1; for (let v = 0; v < g.n; v++) if (!done[v] && best[v] > -Infinity && (u < 0 || best[v] > best[u])) u = v;
      if (u < 0) break; done[u] = true;
      for (const { v, w } of adj[u]) { const c = Math.min(best[u], w); if (!done[v] && c > best[v]) { best[v] = c; par[v] = u; } }
    }
    return { best, par };
  }
  const pathTo = (par, t) => { const p = []; for (let x = t; x != null; x = par[x]) p.unshift(x); return p; };
  const pathEdges = (g, p) => { const ks = new Set(); for (let i = 0; i + 1 < p.length; i++) ks.add(g.edges.findIndex(e => (e.u === p[i] && e.v === p[i + 1]) || (!g.directed && e.v === p[i] && e.u === p[i + 1]))); return ks; };
  const distRow = (g, d, done) => `<table class="tbl center"><tr><th></th>${g.names.map(x => `<th>${x}</th>`).join('')}</tr><tr><td>dist</td>${d.map((x, v) => `<td style="${done && done[v] ? 'font-weight:700;color:var(--good)' : ''}">${x === Infinity ? '∞' : x}</td>`).join('')}</tr></table>`;
  const CE = [
    ['Dijkstra fails when', 'some edge weights are negative', ['the graph is undirected', 'edge weights are not distinct', 'the graph has cycles']],
    ['The MST path between two vertices is always a shortest path between them.', 'False: MST minimizes total tree weight, not individual path lengths', ['True: every MST path is a shortest path', 'True only when weights are distinct', 'True only for trees with ≤ 3 edges']],
    ['The MST path between s and t is always a', '<b>minimum-bottleneck</b> path (its largest edge is as small as possible)', ['shortest path', 'longest path', 'path with the fewest edges']],
    ['To find the widest statue that fits from s to t, run', 'a best-first search that maximizes the minimum edge width on the path (or use a maximum spanning tree)', ['Dijkstra with widths as lengths', 'BFS from s', 'a minimum spanning tree and take its widest edge']],
    ['Meeting city: why not pick the midpoint of the shortest y–f path?', 'The midpoint may not be a city, and a different city off that path can have a smaller max(d_y, d_f)', ['It is always correct', 'Shortest paths are not unique, so it is undefined', 'It ignores edge directions']],
    ['Meeting city: why not minimize d_y(c) + d_f(c)?', 'Every city on a shortest y–f path ties for the minimum sum, including y itself, which makes your friend drive the whole way', ['The sum is always the same for every city', 'It needs negative weights', 'It is correct']],
    ['Correct meeting-city algorithm', 'Run Dijkstra from y and from f; choose c minimizing max(d_y(c), d_f(c)). O(E log V)', ['Run Dijkstra from y only and pick the city at half the distance to f', 'Build the MST and take the midpoint', 'BFS from both and take the first common vertex']],
    ['If all edge weights are distinct, the minimum spanning tree is', 'unique', ['not necessarily unique', 'a path', 'the shortest-path tree from any root']],
    ['Kruskal adds the next cheapest edge unless', 'it would create a cycle (both ends already in the same component)', ['it touches a vertex already in the tree', 'it is heavier than the last edge added', 'it is a bridge']],
    ['Prim grows the tree by repeatedly adding', 'the cheapest edge with exactly one endpoint in the tree', ['the globally cheapest edge that makes no cycle', 'the edge to the nearest vertex from the root (by path length)', 'a random edge leaving the tree']],
    ['Choosing the cheapest set of translators so every language can communicate is', 'a minimum spanning tree on the language graph', ['a shortest-path tree from one language', 'a topological sort', 'BFS']],
    ['Running time of Dijkstra with a binary heap', 'O(E log V)', ['O(V + E)', 'O(V²E)', 'O(E²)']],
  ];
  defUnit({
    id: 'wt', num: 11, exam: 2, title: 'Weighted graphs', sub: 'Dijkstra, minimum spanning trees (Kruskal / Prim), maximum-bottleneck paths, the meeting-city problem',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Trace Dijkstra: final distances, the order vertices are finalized, the shortest-path tree. (2) Find the MST (Kruskal or Prim) and its weight. (3) "Widest statue / bottleneck path" reductions. (4) Meeting city: find the counterexamples for wrong algorithms, then give the correct one.</div>
<h2>Dijkstra (best-first search by path length)</h2>
<p>Keep tentative dist; repeatedly finalize the unfinished vertex with smallest dist, then <b>relax</b> its edges: if dist[u] + w(u,v) &lt; dist[v], lower dist[v] and set parent[v] = u. Correct for <b>nonnegative</b> weights. O(E log V) with a heap.</p>
<h2>Minimum spanning tree</h2>
<ul><li><b>Kruskal:</b> sort edges ascending; add an edge unless its endpoints are already connected (union-find). O(E log E).</li>
<li><b>Prim:</b> grow one tree; always add the cheapest edge leaving it. O(E log V).</li>
<li>Distinct weights ⇒ unique MST. The lightest edge across any cut is in the MST; the heaviest edge on any cycle is not.</li></ul>
<h2>Bottleneck (widest) paths</h2>
<p>The width of a path is its narrowest edge. To maximize it, run best-first search with priority = min(width so far, w), extracting the <i>largest</i> first. Equivalently, the path in a <b>maximum</b> spanning tree. (The MST path minimizes the largest edge.)</p>
<h2>Meeting city</h2>
<p>Run Dijkstra from y and from f. Choose c minimizing <b>max(d_y(c), d_f(c))</b>: the time until you are both there. Two Dijkstra runs plus a scan: O(E log V).</p>`,
    explore: [
      {
        title: 'Dijkstra stepper', desc: 'Each step finalizes the closest unfinished vertex (green), then relaxes its edges. Blue edges are current parent pointers.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New graph</button><label><input type="checkbox" class="dir"> directed</label><button class="btn sm primary step">Step ▶</button><button class="btn sm all">Run all</button><button class="btn sm reset">Reset</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          let g, D, k = 0;
          const draw = () => {
            const st = k ? D.steps[k - 1] : { dist: g.names.map((x, i) => i ? Infinity : 0), par: [], done: [], relax: [] };
            const vcls = {}, ecls = {};
            range(g.n).forEach(v => { if (st.done[v]) vcls[v] = 'h4'; else if (st.dist[v] < Infinity) vcls[v] = 'h1'; });
            if (k) vcls[st.u] += ' cur';
            g.edges.forEach((e, i) => { if (st.par[e.v] === e.u || (!g.directed && st.par[e.u] === e.v)) ecls[i] = 'tree'; });
            st.relax.forEach(r => ecls[r[3]] = 'good');
            $('.vis', el).innerHTML = G.svg(g, { vcls, ecls, weights: true, vsub: st.dist.map(x => x === Infinity ? '∞' : x) });
            $('.out', el).innerHTML = `${distRow(g, st.dist, st.done)}<p>${k ? `Finalize <b>${g.names[st.u]}</b> (dist ${st.dist[st.u]}). ${st.relax.length ? 'Relax: ' + st.relax.map(([v, a, b]) => `${g.names[v]} ${a === Infinity ? '∞' : a}→${b}`).join(', ') : 'No improvements.'}` : 'Start: dist[A] = 0, everything else ∞.'}</p><p class="small">Finalize order: ${D.order.slice(0, k).map(v => g.names[v]).join(' ')}</p>`;
          };
          const fresh = () => { g = wg(R.int(5, 7), { directed: $('.dir', el).checked, distinctW: false, wmax: 12 }); D = dijk(g, 0); k = 0; draw(); };
          $('.newg', el).onclick = fresh; $('.dir', el).onchange = fresh; $('.reset', el).onclick = () => { k = 0; draw(); };
          $('.step', el).onclick = () => { if (k < D.steps.length) k++; draw(); }; $('.all', el).onclick = () => { k = D.steps.length; draw(); };
          fresh();
        }
      },
      {
        title: 'Kruskal vs. Prim', desc: 'Both build the same MST (weights are distinct) but in a different order. Kruskal: red dashed = rejected (would make a cycle).',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="alg"><option value="k">Kruskal</option><option value="p">Prim (from A)</option></select><button class="btn sm newg">🎲 New graph</button><button class="btn sm primary step">Step ▶</button><button class="btn sm all">Run all</button><button class="btn sm reset">Reset</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          let g, K, P, k = 0;
          const seq = () => $('.alg', el).value === 'k' ? K.steps : P.steps.map(x => ({ k: x, add: true }));
          const draw = () => {
            const S = seq().slice(0, k), ecls = {}; let tot = 0;
            S.forEach(s => { ecls[s.k] = s.add ? 'tree' : 'bad'; if (s.add) tot += g.edges[s.k].w; });
            const last = S[S.length - 1];
            const vcls = {}; if ($('.alg', el).value === 'p') { vcls[0] = 'h4'; S.forEach(s => { vcls[g.edges[s.k].u] = 'h4'; vcls[g.edges[s.k].v] = 'h4'; }); }
            $('.vis', el).innerHTML = G.svg(g, { ecls, vcls, weights: true });
            $('.out', el).innerHTML = `<p>${last ? `${last.add ? 'Add' : 'Reject'} ${G.edgeName(g, g.edges[last.k])} (${g.edges[last.k].w})${last.add ? '' : ': both ends already connected'}` : 'Press Step.'}</p><p>Tree weight so far: <b>${tot}</b>${k >= seq().length ? ` (MST total = ${K.total})` : ''}</p>`;
          };
          const fresh = () => { g = wg(R.int(5, 7)); K = G.kruskal(g); P = prim(g); k = 0; draw(); };
          $('.newg', el).onclick = fresh; $('.alg', el).onchange = () => { k = 0; draw(); }; $('.reset', el).onclick = () => { k = 0; draw(); };
          $('.step', el).onclick = () => { if (k < seq().length) k++; draw(); }; $('.all', el).onclick = () => { k = seq().length; draw(); };
          fresh();
        }
      },
      {
        title: 'Widest path (statue problem)', desc: 'Edge labels are doorway widths. Click a target: the highlighted route maximizes the narrowest doorway. Compare it with the shortest path if widths were lengths.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New museum</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          let g, t;
          const draw = () => {
            const W = widest(g, 0), p = pathTo(W.par, t), ks = pathEdges(g, p); const ecls = {}; ks.forEach(k => ecls[k] = 'good');
            const vcls = { 0: 'h1' }; vcls[t] = 'h3';
            $('.vis', el).innerHTML = G.svg(g, { ecls, vcls, weights: true, click: true });
            $('.out', el).innerHTML = `<p>Storage room <b>A</b> → room <b>${g.names[t]}</b> (click to change)</p><p>Widest statue: <b>${W.best[t]}</b> via ${p.map(v => g.names[v]).join(' → ')}</p><p class="small">Narrowest doorway on that route is the bottleneck. Any other route has a narrower doorway somewhere.</p>`;
            el.querySelectorAll('.node').forEach(nd => nd.onclick = () => { if (+nd.dataset.v) { t = +nd.dataset.v; draw(); } });
          };
          $('.go', el).onclick = () => { g = wg(R.int(6, 7)); t = g.n - 1; draw(); }; $('.go', el).onclick();
        }
      },
    ],
    practice: [
      {
        id: 'dist', title: 'Dijkstra: distances and finalize order', gen() {
          let g; for (let t = 0; t < 60; t++) { g = wg(R.int(5, 7), { distinctW: false, wmax: 12, directed: R.chance(0.3) }); if (uniqueSPT(g, 0) && G.reach(g, 0).every(Boolean)) break; }
          const D = dijk(g, 0); const ord = D.order.map(v => g.names[v]).join(' ');
          const distinctD = new Set(D.dist).size === g.n;
          const parts = [{ type: 'fields', q: 'Final shortest-path distance from A to each vertex:', fields: range(1, g.n).map(v => ({ label: g.names[v], w: 3, answer: String(D.dist[v]), check: ck.int(D.dist[v]) })) }];
          if (distinctD) parts.push({ type: 'fields', q: 'In what order does Dijkstra finalize (mark) the vertices?', format: 'letters, e.g. A C B …', fields: [{ label: '', w: 14, answer: ord, check: ck.seq(D.order.map(v => g.names[v])) }] });
          return { prompt: `<div class="vis">${G.svg(g, { weights: true })}</div><p>Run Dijkstra from <b>A</b>.</p>`, parts, solution: `${distRow(g, D.dist)}<p>Order: ${ord}.</p><p>${D.steps.map(s => `<b>${g.names[s.u]}</b>: ${s.relax.map(([v, a, b]) => `${g.names[v]} ${a === Infinity ? '∞' : a}→${b}`).join(', ') || '—'}`).join('<br>')}</p>` };
        }
      },
      {
        id: 'spt', title: 'Shortest-path tree parents', gen() {
          let g; for (let t = 0; t < 60; t++) { g = wg(R.int(5, 6), { distinctW: false, wmax: 10 }); if (uniqueSPT(g, 0)) break; }
          const D = dijk(g, 0); const vs = range(1, g.n);
          return { prompt: `<div class="vis">${G.svg(g, { weights: true })}</div>`, parts: [{ type: 'fields', q: 'For the shortest-path tree from A, give each vertex\'s parent.', format: 'one letter', fields: vs.map(v => ({ label: g.names[v], w: 2, answer: g.names[D.par[v]], check: ck.word(g.names[D.par[v]]) })) }], solution: `<div class="vis">${G.svg(g, { weights: true, ecls: Object.fromEntries(g.edges.map((e, k) => [k, D.par[e.v] === e.u || D.par[e.u] === e.v ? 'tree' : ''])) })}</div>${distRow(g, D.dist)}` };
        }
      },
      {
        id: 'mst', title: 'Minimum spanning tree', gen() {
          const g = wg(R.int(5, 7)); const K = G.kruskal(g); const inT = new Set(K.tree);
          const opts = range(g.edges.length).sort((a, b) => g.edges[a].w - g.edges[b].w);
          const first = K.steps.find(s => !s.add);
          const parts = [{ type: 'fields', q: 'Total MST weight:', fields: [{ label: '', w: 4, answer: String(K.total), check: ck.int(K.total) }] }, { type: 'multi', q: 'Select every MST edge.', options: opts.map(k => `${G.edgeName(g, g.edges[k])} (${g.edges[k].w})`), answer: opts.map((k, i) => inT.has(k) ? i : -1).filter(i => i >= 0) }];
          if (first) parts.push(mcPart('Which edge is the first one Kruskal <b>rejects</b>?', `${G.edgeName(g, g.edges[first.k])} (${g.edges[first.k].w})`, R.sample(opts.filter(k => k !== first.k), 3).map(k => `${G.edgeName(g, g.edges[k])} (${g.edges[k].w})`)));
          return { prompt: `<div class="vis">${G.svg(g, { weights: true })}</div><p>Weights are distinct, so the MST is unique.</p>`, parts, solution: `<div class="vis">${G.svg(g, { weights: true, ecls: Object.fromEntries(K.tree.map(k => [k, 'tree'])) })}</div><p>Kruskal: ${K.steps.map(s => `${s.add ? '✓' : '✗'}${g.edges[s.k].w}`).join(' ')}</p>` };
        }
      },
      {
        id: 'prim', title: 'Prim order from A', gen() {
          const g = wg(R.int(5, 6)); const P = prim(g);
          return { prompt: `<div class="vis">${G.svg(g, { weights: true })}</div>`, parts: [{ type: 'fields', q: 'Run Prim from A. List the weights of the edges in the order they are added.', format: 'numbers separated by spaces', fields: [{ label: '', w: 16, answer: P.steps.map(k => g.edges[k].w).join(' '), check: s => { const a = String(s).split(/[^0-9]+/).filter(Boolean).map(Number); return a.length === P.steps.length && a.every((x, i) => x === g.edges[P.steps[i]].w); } }] }], solution: `<p>${P.steps.map(k => `${G.edgeName(g, g.edges[k])} (${g.edges[k].w})`).join(' → ')}</p>` };
        }
      },
      {
        id: 'statue', title: 'Widest statue (bottleneck path)', gen() {
          const g = wg(R.int(6, 7)); const t = R.int(1, g.n - 1); const W = widest(g, 0);
          return { prompt: `<p>Edge labels are doorway widths. A statue of width x passes a doorway iff width ≥ x.</p><div class="vis">${G.svg(g, { weights: true })}</div>`, parts: [{ type: 'fields', q: `Widest statue that can move from <b>A</b> to <b>${g.names[t]}</b>:`, fields: [{ label: '', w: 4, answer: String(W.best[t]), check: ck.int(W.best[t]) }] }, mcPart('Which algorithm solves this directly?', 'Best-first search with priority min(width so far, edge width), extracting the max', ['Dijkstra on the widths', 'BFS from A', 'Find the MST and take its widest edge'])], solution: `<p>Route: ${pathTo(W.par, t).map(v => g.names[v]).join(' → ')}, bottleneck ${W.best[t]}.</p>` };
        }
      },
      {
        id: 'meet', title: 'Meeting city', gen() {
          let g, dy, df, c, y, f;
          for (let t = 0; t < 80; t++) {
            g = wg(R.int(6, 7), { distinctW: false, wmax: 12 }); [y, f] = R.sample(range(g.n), 2);
            dy = dijk(g, y).dist; df = dijk(g, f).dist; const sc = range(g.n).map(v => Math.max(dy[v], df[v])); const m = Math.min(...sc);
            if (sc.filter(x => x === m).length === 1) { c = sc.indexOf(m); if (c !== y && c !== f) break; }
          }
          const sc = range(g.n).map(v => Math.max(dy[v], df[v]));
          return { prompt: `<p>Edge labels are driving times. You live at <b>${g.names[y]}</b>, your friend at <b>${g.names[f]}</b>. Pick the city where you can both be as soon as possible.</p><div class="vis">${G.svg(g, { weights: true, vcls: { [y]: 'h1', [f]: 'h2' } })}</div>`, parts: [{ type: 'fields', q: 'Meeting city, and the time until you are both there:', fields: [{ label: 'city', w: 2, answer: g.names[c], check: ck.word(g.names[c]) }, { label: 'time', w: 3, answer: String(sc[c]), check: ck.int(sc[c]) }] }], solution: `<table class="tbl center"><tr><th></th>${g.names.map(x => `<th>${x}</th>`).join('')}</tr><tr><td>d_${g.names[y]}</td>${dy.map(x => `<td>${x}</td>`).join('')}</tr><tr><td>d_${g.names[f]}</td>${df.map(x => `<td>${x}</td>`).join('')}</tr><tr><td>max</td>${sc.map((x, v) => `<td style="${v === c ? 'font-weight:700;color:var(--good)' : ''}">${x}</td>`).join('')}</tr></table>` };
        }
      },
      {
        id: 'concepts', title: 'Concepts and counterexamples', gen() { const [q, a, d] = R.pick(CE); return { prompt: '', parts: [mcPart(q, a, d)] }; }
      },
    ],
  });
})();
