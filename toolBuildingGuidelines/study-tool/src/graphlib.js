/* =====================================================================
   GRAPH LIBRARY: random readable graphs, SVG drawing, algorithms
   g = { n, names[], pos[[x,y]], edges[{u,v,w,color}], directed }
   ===================================================================== */
const G = {};
G.names = n => LET.slice(0, n).split('');
G.segCross = (a, b, c, d) => {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
G.ptSegDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
/* opt: n, extra (prob of extra edge), directed, orient('random'|'dag'), weighted, wmin, wmax, distinctW, connected, minEdges */
G.random = (opt = {}) => {
  const n = opt.n || 6;
  const [C, Rw] = n <= 4 ? [3, 2] : n <= 6 ? [3, 3] : n <= 9 ? [4, 3] : [4, 4];
  const SX = 115, SY = 100;
  for (let attempt = 0; attempt < 400; attempt++) {
    const slots = R.sample(range(C * Rw), n).sort((a, b) => a - b);
    // name vertices roughly in reading order so letters are easy to find
    const pos = slots.map(s => [45 + (s % C) * SX + R.int(-14, 14), 40 + Math.floor(s / C) * SY + R.int(-12, 12)]);
    const order = R.chance(0.5) ? range(n) : R.perm(n);
    const P = order.map(i => pos[i]);
    const cand = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = Math.hypot((P[i][0] - P[j][0]) / SX, (P[i][1] - P[j][1]) / SY);
      if (d > 2.3) continue;
      let blocked = false;
      for (let k = 0; k < n; k++) if (k !== i && k !== j && G.ptSegDist(P[k], P[i], P[j]) < 26) { blocked = true; break; }
      if (!blocked) cand.push([i, j]);
    }
    const sh = R.shuffle(cand).sort((a, b) => Math.hypot(P[a[0]][0] - P[a[1]][0], P[a[0]][1] - P[a[1]][1]) * (0.6 + Math.random()) - Math.hypot(P[b[0]][0] - P[b[1]][0], P[b[0]][1] - P[b[1]][1]) * (0.6 + Math.random()));
    const chosen = [];
    const crosses = (i, j) => chosen.some(([a, b]) => a !== i && a !== j && b !== i && b !== j && G.segCross(P[i], P[j], P[a], P[b]));
    const par = range(n); const find = x => par[x] === x ? x : (par[x] = find(par[x]));
    for (const [i, j] of sh) { if (find(i) !== find(j) && !crosses(i, j)) { par[find(i)] = find(j); chosen.push([i, j]); } }
    let comps = new Set(range(n).map(find)).size;
    if (opt.components) {
      // cut random forest edges until exactly the requested number of components remains
      if (comps > opt.components) continue;
      const cut = R.sample(range(chosen.length), opt.components - comps);
      for (const k of cut.sort((a, b) => b - a)) chosen.splice(k, 1);
      range(n).forEach(i => par[i] = i);
      chosen.forEach(([i, j]) => { par[find(i)] = find(j); });
      comps = new Set(range(n).map(find)).size;
      if (comps !== opt.components) continue;
    } else if (opt.connected !== false && comps > 1) continue;
    const extra = opt.extra == null ? 0.45 : opt.extra;
    for (const [i, j] of R.shuffle(sh)) { if (chosen.some(([a, b]) => a === i && b === j)) continue; if (find(i) !== find(j)) continue; if (R.chance(extra) && !crosses(i, j)) chosen.push([i, j]); }
    if (opt.minEdges && chosen.length < opt.minEdges) continue;
    if (opt.maxEdges && chosen.length > opt.maxEdges) continue;
    const g = { n, names: G.names(n), pos: P, edges: [], directed: !!opt.directed, weighted: !!opt.weighted };
    const rank = R.perm(n);
    for (const [i, j] of chosen) {
      let u = i, v = j;
      if (g.directed) {
        if (opt.orient === 'dag') { if (rank[u] > rank[v]) [u, v] = [v, u]; }
        else if (R.chance(0.5)) [u, v] = [v, u];
      }
      g.edges.push({ u, v, w: 1 });
    }
    if (opt.weighted) {
      const ws = opt.distinctW ? R.distinct(g.edges.length, opt.wmin || 1, Math.max(opt.wmax || 20, (opt.wmin || 1) + g.edges.length + 2)) : g.edges.map(() => R.int(opt.wmin || 1, opt.wmax || 9));
      g.edges.forEach((e, k) => e.w = ws[k]);
    }
    return g;
  }
  throw new Error('could not generate graph');
};
G.adj = g => {
  const a = range(g.n).map(() => []);
  g.edges.forEach((e, k) => { a[e.u].push({ v: e.v, w: e.w, k }); if (!g.directed) a[e.v].push({ v: e.u, w: e.w, k }); });
  a.forEach(l => l.sort((x, y) => x.v - y.v));
  return a;
};
G.edgeName = (g, e) => `${g.names[e.u]}${g.directed ? '→' : '–'}${g.names[e.v]}`;
G.listEdges = g => g.edges.map(e => G.edgeName(g, e) + (g.weighted ? ` (${e.w})` : '')).join(', ');

let _svgid = 0;
/* o: vcls{i:cls}, ecls{k:cls}, weights(bool), vsub{i:text}, click(bool), elabel{k:text} */
G.svg = (g, o = {}) => {
  const id = ++_svgid, r = 17;
  const xs = g.pos.map(p => p[0]), ys = g.pos.map(p => p[1]);
  const W = Math.max(...xs) + 45, H = Math.max(...ys) + (o.vsub ? 52 : 40);
  const mk = (name, color) => `<marker id="ar${id}${name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:${color}"/></marker>`;
  const colorOf = c => ({ hl: 'var(--accent)', tree: 'var(--accent)', good: 'var(--good)', bad: 'var(--bad)', back: 'var(--bad)', fwd: 'var(--good)', cross: 'var(--warn)', dim: 'var(--dim)', pink: 'var(--pink)', yellow: 'var(--yellow)' }[c] || 'var(--edge)');
  const classes = ['def', 'hl', 'tree', 'good', 'bad', 'back', 'fwd', 'cross', 'dim', 'pink', 'yellow'];
  let s = `<svg class="graph" viewBox="0 0 ${W} ${H}" width="${W}" xmlns="http://www.w3.org/2000/svg"><defs>${g.directed ? classes.map(c => mk(c, colorOf(c))).join('') : ''}</defs>`;
  // detect antiparallel pairs to curve them
  const has = new Set(g.edges.map(e => e.u + ',' + e.v));
  const labels = [];
  g.edges.forEach((e, k) => {
    const a = g.pos[e.u], b = g.pos[e.v];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    const cls = (o.ecls && o.ecls[k]) || e.color || '';
    const curve = g.directed && has.has(e.v + ',' + e.u);
    const x1 = a[0] + ux * r, y1 = a[1] + uy * r, x2 = b[0] - ux * (r + 2), y2 = b[1] - uy * (r + 2);
    const marker = g.directed ? ` marker-end="url(#ar${id}${classes.includes(cls) && cls ? cls : 'def'})"` : '';
    let mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if (curve) {
      const off = 16, cx = mx - uy * off, cy = my + ux * off;
      s += `<path class="edge ${cls}" d="M${x1 - uy * 6},${y1 + ux * 6} Q${cx},${cy} ${x2 - uy * 6},${y2 + ux * 6}"${marker}/>`;
      mx = (mx + cx) / 2 - uy * 4; my = (my + cy) / 2 + ux * 4;
    } else s += `<line class="edge ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${marker}/>`;
    const lab = o.elabel ? o.elabel[k] : (o.weights ? e.w : null);
    if (lab != null && lab !== '') labels.push(`<g class="wlab"><rect x="${mx - 11 - (String(lab).length - 1) * 3.5}" y="${my - 9}" width="${22 + (String(lab).length - 1) * 7}" height="18" rx="5"/><text x="${mx}" y="${my}">${lab}</text></g>`);
  });
  s += labels.join('');
  g.pos.forEach((p, i) => {
    const cls = (o.vcls && o.vcls[i]) || '';
    s += `<g class="node ${cls} ${o.click ? 'click' : ''}" data-v="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="${r}"/><text x="${p[0]}" y="${p[1]}">${g.names[i]}</text>${o.vsub && o.vsub[i] != null ? `<text class="sub" x="${p[0]}" y="${p[1] + r + 10}">${o.vsub[i]}</text>` : ''}</g>`;
  });
  return s + '</svg>';
};

/* ---------- algorithms ---------- */
G.reach = (g, s) => {
  const adj = G.adj(g), seen = new Array(g.n).fill(false), st = [s]; seen[s] = true;
  while (st.length) { const u = st.pop(); for (const { v } of adj[u]) if (!seen[v]) { seen[v] = true; st.push(v); } }
  return seen;
};
G.components = g => {
  const adj = G.adj(g), comp = new Array(g.n).fill(-1); let c = 0;
  for (let s = 0; s < g.n; s++) if (comp[s] < 0) { const st = [s]; comp[s] = c; while (st.length) { const u = st.pop(); for (const { v } of adj[u]) if (comp[v] < 0) { comp[v] = c; st.push(v); } } c++; }
  return { comp, count: c };
};
/* Whatever-first search with an explicit bag.
   bag: 'stack' (push neighbors alphabetically, pop most recent), 'queue', 'alpha' (take alphabetically smallest), 'pq' (priority = path weight, ties alphabetical) */
G.wfs = (g, s, bag) => {
  const adj = G.adj(g);
  const marked = new Array(g.n).fill(false), parent = new Array(g.n).fill(null), dist = new Array(g.n).fill(null);
  const order = [], rows = [];
  let B = [{ v: s, pri: 0, from: null, seq: 0 }], seq = 1, puts = 1;
  const take = () => {
    if (bag === 'stack') return B.pop();
    if (bag === 'queue') return B.shift();
    let bi = 0;
    for (let i = 1; i < B.length; i++) {
      const a = B[i], b = B[bi];
      if (bag === 'pq' ? (a.pri < b.pri || (a.pri === b.pri && (a.v < b.v || (a.v === b.v && a.seq < b.seq)))) : (a.v < b.v || (a.v === b.v && a.seq < b.seq))) bi = i;
    }
    return B.splice(bi, 1)[0];
  };
  const bagStr = () => (bag === 'pq' ? B.slice().sort((a, b) => a.pri - b.pri || a.v - b.v).map(x => `${g.names[x.v]}:${x.pri}`) : B.map(x => g.names[x.v]));
  rows.push({ it: 0, took: '—', bag: bagStr(), marked: [] , note: 'start'});
  let it = 0;
  while (B.length) {
    const x = take(); it++;
    let note;
    if (!marked[x.v]) {
      marked[x.v] = true; order.push(x.v); parent[x.v] = x.from; dist[x.v] = x.pri;
      for (const { v, w } of adj[x.v]) { B.push({ v, pri: x.pri + w, from: x.v, seq: seq++ }); puts++; }
      note = `mark ${g.names[x.v]}, put its ${adj[x.v].length} neighbor${adj[x.v].length === 1 ? '' : 's'}`;
    } else note = `${g.names[x.v]} already marked: skip`;
    rows.push({ it, took: g.names[x.v] + (bag === 'pq' ? `:${x.pri}` : ''), bag: bagStr(), marked: order.map(i => g.names[i]), note, v: x.v, fresh: note.startsWith('mark') });
  }
  return { order, parent, dist, rows, puts, marked };
};
G.dfsAll = g => {
  const adj = G.adj(g), pre = [], post = [], parent = new Array(g.n).fill(null), steps = [];
  const marked = new Array(g.n).fill(false); let clock = 0;
  const dfs = v => {
    marked[v] = true; pre[v] = ++clock; steps.push({ t: 'pre', v, clock });
    for (const { v: w, k } of adj[v]) { if (!marked[w]) { parent[w] = v; steps.push({ t: 'tree', k, v, w }); dfs(w); } else steps.push({ t: 'see', k, v, w }); }
    post[v] = ++clock; steps.push({ t: 'post', v, clock });
  };
  for (let v = 0; v < g.n; v++) if (!marked[v]) dfs(v);
  return { pre, post, parent, steps };
};
G.classify = (pre, post, parent, u, v) => {
  if (parent[v] === u && pre[u] < pre[v]) return 'tree';
  if (pre[u] < pre[v] && post[v] < post[u]) return 'forward';
  if (pre[v] < pre[u] && post[u] < post[v]) return 'back';
  if (u === v) return 'back';
  return 'cross';
};
G.reachMatrix = g => range(g.n).map(s => G.reach(g, s));
G.scc = g => {
  const M = G.reachMatrix(g), comp = new Array(g.n).fill(-1), comps = [];
  for (let i = 0; i < g.n; i++) if (comp[i] < 0) { const c = []; for (let j = 0; j < g.n; j++) if (M[i][j] && M[j][i]) { comp[j] = comps.length; c.push(j); } comps.push(c); }
  const medges = new Set();
  g.edges.forEach(e => { if (comp[e.u] !== comp[e.v]) medges.add(comp[e.u] + '>' + comp[e.v]); });
  const inDeg = comps.map(() => 0), outDeg = comps.map(() => 0);
  [...medges].forEach(s => { const [a, b] = s.split('>').map(Number); outDeg[a]++; inDeg[b]++; });
  return { comp, comps, medges: [...medges].map(s => s.split('>').map(Number)), inDeg, outDeg };
};
G.isTopo = (g, order) => {
  if (order.length !== g.n || new Set(order).size !== g.n) return false;
  const pos = []; order.forEach((v, i) => pos[v] = i);
  return g.edges.every(e => pos[e.u] < pos[e.v]);
};
G.countTopo = g => {
  const n = g.n, need = new Array(n).fill(0);
  g.edges.forEach(e => need[e.v] |= (1 << e.u));
  const dp = new Array(1 << n).fill(0); dp[0] = 1;
  for (let m = 0; m < (1 << n); m++) if (dp[m]) for (let v = 0; v < n; v++) if (!(m >> v & 1) && (need[v] & m) === need[v]) dp[m | 1 << v] += dp[m];
  return dp[(1 << n) - 1];
};
G.randomTopo = g => {
  const indeg = new Array(g.n).fill(0), adj = G.adj(g); g.edges.forEach(e => indeg[e.v]++);
  const out = []; let avail = range(g.n).filter(v => !indeg[v]);
  while (avail.length) { const v = R.pick(avail); avail = avail.filter(x => x !== v); out.push(v); for (const { v: w } of adj[v]) if (--indeg[w] === 0) avail.push(w); }
  return out;
};
G.hasCycle = g => G.scc(g).comps.some(c => c.length > 1);
G.dijkstra = (g, s) => {
  const adj = G.adj(g), dist = new Array(g.n).fill(Infinity), done = new Array(g.n).fill(false); dist[s] = 0;
  for (let it = 0; it < g.n; it++) {
    let u = -1; for (let v = 0; v < g.n; v++) if (!done[v] && dist[v] < Infinity && (u < 0 || dist[v] < dist[u])) u = v;
    if (u < 0) break; done[u] = true;
    for (const { v, w } of adj[u]) if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
  }
  // number of tight predecessor edges per vertex (to detect ties)
  const tight = new Array(g.n).fill(0);
  g.edges.forEach(e => { if (dist[e.u] + e.w === dist[e.v]) tight[e.v]++; if (!g.directed && dist[e.v] + e.w === dist[e.u]) tight[e.u]++; });
  return { dist, tight };
};
G.kruskal = g => {
  const idx = range(g.edges.length).sort((a, b) => g.edges[a].w - g.edges[b].w || a - b);
  const par = range(g.n); const find = x => par[x] === x ? x : (par[x] = find(par[x]));
  const steps = [], tree = [];
  for (const k of idx) { const e = g.edges[k]; const a = find(e.u), b = find(e.v); if (a !== b) { par[a] = b; tree.push(k); steps.push({ k, add: true }); } else steps.push({ k, add: false }); }
  return { tree, steps, total: sum(tree.map(k => g.edges[k].w)) };
};
G.bottleneck = (g, s, t) => {
  // widest path value via maximin Dijkstra
  const adj = G.adj(g), best = new Array(g.n).fill(-Infinity), done = new Array(g.n).fill(false); best[s] = Infinity;
  for (let it = 0; it < g.n; it++) {
    let u = -1; for (let v = 0; v < g.n; v++) if (!done[v] && best[v] > -Infinity && (u < 0 || best[v] > best[u])) u = v;
    if (u < 0) break; done[u] = true;
    for (const { v, w } of adj[u]) { const c = Math.min(best[u], w); if (c > best[v]) best[v] = c; }
  }
  return best[t];
};
