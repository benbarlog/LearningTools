/* UNIT 10 — Graph reductions */
(() => {
  const Q6 = ['What are the vertices? What does each represent?', 'What are the edges? Directed or undirected?', 'Values on vertices/edges?', 'What is the precise relationship between the graph and the problem?', 'Which standard algorithm?', 'Running time in terms of the ORIGINAL input parameters?'];
  /* scenario bank: each has the four answer slots used by the MC drill */
  const SC = [
    { name: 'Flood fill', text: 'Recolor the connected same-color region containing pixel (i, j) in an n×n pixel map.', V: 'one vertex per pixel (n² vertices)', E: 'undirected edges between horizontally/vertically adjacent pixels of the same color', A: 'whatever-first search from (i, j), recoloring each pixel as it is marked', T: 'O(n²)' },
    { name: 'Number maze', text: 'An n×n grid of positive integers; from a cell labeled k you move exactly k cells up/down/left/right. Find the fewest moves from the top-left to the bottom-right.', V: 'one vertex per cell (n² vertices)', E: 'directed edge from each cell to the (up to 4) cells exactly k away', A: 'BFS from the top-left cell', T: 'O(n²)' },
    { name: 'Number maze, alternating directions', text: 'Same number maze, but moves must alternate between horizontal and vertical.', V: 'one vertex per (cell, direction of last move) pair: 2n² vertices', E: 'directed edges (r,c,H)→(r±k,c,V) and (r,c,V)→(r,c±k,H)', A: 'BFS from the start states (top-left, either direction)', T: 'O(n²)' },
    { name: 'Number maze, multiple of 5 moves', text: 'Same number maze, but the total number of moves must be a multiple of 5.', V: 'one vertex per (cell, number of moves mod 5) pair: 5n² vertices', E: 'directed edges (cell, i)→(cell k away, (i+1) mod 5)', A: 'BFS from (top-left, 0) to (bottom-right, 0)', T: 'O(n²)' },
    { name: 'Alternating-color walk', text: 'A directed graph G = (V, E) with every edge red or blue. Is there a walk from s to t whose edges alternate colors?', V: 'one vertex per (vertex, color of last edge) pair: 2V vertices', E: 'directed edge (u, red)→(v, blue) for each blue edge u→v, and vice versa', A: 'whatever-first search from (s, red) and (s, blue)', T: 'O(V + E)' },
    { name: 'Spreadsheet circular references', text: 'A spreadsheet with n cells; each formula references other cells. Can every cell be evaluated, and in what order?', V: 'one vertex per cell', E: 'directed edge X→Y whenever Y\'s formula references X', A: 'DFS cycle detection; if no back edge, evaluate in topological order', T: 'O(n + total number of references)' },
    { name: 'Course prerequisites', text: 'n courses and a list of m "A is a prerequisite of B" pairs. Find an order in which to take all of them.', V: 'one vertex per course', E: 'directed edge A→B for each prerequisite pair', A: 'topological sort (reverse postorder of DFS)', T: 'O(n + m)' },
    { name: 'One-way streets', text: 'A city with n intersections and m one-way streets. Claim: every intersection can reach every other. Check it.', V: 'one vertex per intersection', E: 'directed edge for each one-way street', A: 'check there is exactly one strongly connected component (or WFS from s in G and in rev(G))', T: 'O(n + m)' },
    { name: 'Translators', text: 'There are L languages and T translators; each translator knows two languages. Find the shortest chain of translators from language a to language b.', V: 'one vertex per language', E: 'undirected edge between the two languages of each translator', A: 'BFS from a', T: 'O(L + T)' },
    { name: 'Snakes and ladders', text: 'A board of n squares; each turn you advance 1 to k squares, then follow any snake or ladder. Fewest turns from square 1 to square n?', V: 'one vertex per square (n vertices)', E: 'directed edges from square i to the landing spot of i+1, …, i+k (after jumps)', A: 'BFS from square 1', T: 'O(nk)' },
    { name: 'Word ladder', text: 'A dictionary of N words of length ℓ. Turn word w into word x by changing one letter at a time, every intermediate being a word. Fewest steps?', V: 'one vertex per dictionary word', E: 'undirected edge between words that differ in exactly one position', A: 'BFS from w', T: 'O(N²ℓ) to build the graph by comparing all pairs, plus BFS' },
  ];
  const SLOTS = [['V', 'What are the vertices?'], ['E', 'What are the edges?'], ['A', 'Which algorithm?'], ['T', 'Running time?']];

  /* alternating-color reachability */
  function altGraph() {
    const g = G.random({ n: R.int(5, 7), directed: true, extra: 0.5 });
    g.edges.forEach(e => e.color = R.pick(['pink', 'tree']));
    return g;
  }
  function altReach(g, s) {
    // state (v, c): arrived at v via color c (c=-1 at start). Next edge must differ from c.
    const adj = G.adj(g), seen = new Set(['' + s + ':-1']), Q = [[s, -1]], reach = new Set([s]), par = new Map();
    while (Q.length) {
      const [v, c] = Q.shift();
      for (const { v: w, k } of adj[v]) { const col = g.edges[k].color === 'pink' ? 0 : 1; if (col === c) continue; const key = w + ':' + col; if (!seen.has(key)) { seen.add(key); par.set(key, v + ':' + c); reach.add(w); Q.push([w, col]); } }
    }
    return { reach, states: seen.size, par };
  }
  const colName = c => c === 'pink' ? 'red' : 'blue';
  const altSvg = (g, o = {}) => G.svg(g, Object.assign({ elabel: g.edges.map(e => e.color === 'pink' ? 'R' : 'B') }, o));

  /* spreadsheet */
  function sheet() {
    const cyc = R.chance(0.5); let g;
    for (let t = 0; t < 100; t++) { g = G.random({ n: R.int(5, 7), directed: true, extra: cyc ? 0.5 : 0.3, orient: cyc ? 'random' : 'dag' }); if (G.hasCycle(g) === cyc) break; }
    const names = g.names; const refs = range(g.n).map(() => []);
    g.edges.forEach(e => refs[e.v].push(e.u));
    const lines = range(g.n).map(v => `<b>${names[v]}</b> = ${refs[v].length ? refs[v].map(u => names[u]).join(' + ') : R.int(1, 20)}`);
    return { g, lines, cyc: G.hasCycle(g) };
  }

  defUnit({
    id: 'red', num: 10, exam: 2, title: 'Graph reductions', sub: 'Model a word problem as a graph: the 6 questions, state-space (product) graphs, picking the right search',
    learn: `
<h2>What gets asked</h2>
<div class="box">A word problem (number maze, pixel map, spreadsheet, translators, robots…) that you must turn into a graph, then name a standard algorithm and its running time. Full credit needs all six answers:</div>
<ol>${Q6.map(q => `<li>${q}</li>`).join('')}</ol>
<div class="box warn"><b>Even when the input already is a graph, that may not be the graph you want to search.</b> If the rule depends on history (last move's direction, last edge's color, moves mod 5, which mode the robot is in), the vertex must remember it: use <b>(original state, extra info)</b> pairs.</div>
<h2>Picking the algorithm</h2>
<table><tr><th>The problem asks…</th><th>Use</th><th>Time</th></tr>
<tr><td>Can I get from s to t? Which things are connected?</td><td>WFS / DFS (reachability)</td><td>O(V + E)</td></tr>
<tr><td>Fewest moves / steps (unweighted)</td><td>BFS</td><td>O(V + E)</td></tr>
<tr><td>Cheapest path with nonnegative costs</td><td>Dijkstra</td><td>O(E log V)</td></tr>
<tr><td>An order that respects dependencies</td><td>Topological sort</td><td>O(V + E)</td></tr>
<tr><td>Is there a circular dependency?</td><td>DFS, look for a back edge</td><td>O(V + E)</td></tr>
<tr><td>Can everything reach everything? Mutual reachability?</td><td>SCCs</td><td>O(V + E)</td></tr></table>
<h2>Product-graph sizes</h2>
<p>Vertices = (number of original states) × (number of values of the extra info). An n×n maze where you must alternate H/V: 2n² vertices, each with ≤ 2 out-edges, so O(n²). Moves mod 5: 5n². A colored graph with alternating colors: 2V vertices and 2E edges, so still O(V + E).</p>
<h2>Runtime in the original parameters</h2>
<p>Always convert: "O(V + E)" is not an answer for an n×n grid. Say O(n²). Include the time to <i>build</i> the graph.</p>`,
    explore: [
      {
        title: 'Number maze: plain vs. alternating vs. mod 5', desc: 'The same maze under three rules. The extra rule multiplies the state space, and the shortest path can change or disappear.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New maze</button><label>n <select class="n"><option>4</option><option selected>5</option><option>6</option></select></label></div><div class="row out"></div>`;
          const go = () => {
            const n = +$('.n', el).value; const M = NM.make(n);
            const lab = { basic: 'Plain rule', alt: 'Alternate H/V', mod5: 'Moves ≡ 0 mod 5' }, mult = { basic: 'n²', alt: '2n²', mod5: '5n²' };
            $('.out', el).innerHTML = ['basic', 'alt', 'mod5'].map(v => { const s = NM.solve(M, v); return `<div class="card" style="min-width:200px"><b>${lab[v]}</b>${NM.html(M, { path: s.path })}<p class="small">Graph: ${mult[v]} = ${({ basic: 1, alt: 2, mod5: 5 })[v] * n * n} vertices; BFS visited ${s.states} states.<br>${s.d >= 0 ? `<span class="good">Fewest moves: ${s.d}</span>` : '<span class="bad">Unreachable</span>'}</p></div>`; }).join('');
          };
          $('.go', el).onclick = go; $('.n', el).onchange = go; go();
        }
      },
      {
        title: 'Alternating-color walks', desc: 'Click a start vertex. Highlighted vertices are reachable by a walk whose edge colors alternate (R/B). The search runs on the product graph of (vertex, last color) pairs.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New graph</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          let g, s = 0;
          const draw = () => {
            const r = altReach(g, s), plain = G.reach(g, s); const vcls = {}; range(g.n).forEach(v => { if (v === s) vcls[v] = 'h1'; else if (r.reach.has(v)) vcls[v] = 'h4'; else if (plain[v]) vcls[v] = 'h2'; });
            $('.vis', el).innerHTML = altSvg(g, { vcls, click: true });
            $('.out', el).innerHTML = `<p>Start: <b>${g.names[s]}</b></p><p><span class="pill" style="background:var(--hl4)">green</span> reachable by an alternating walk: ${[...r.reach].filter(v => v !== s).map(v => g.names[v]).join(' ') || 'none'}</p><p><span class="pill" style="background:var(--hl2)">tinted</span> reachable in the plain graph but not by an alternating walk: ${range(g.n).filter(v => plain[v] && !r.reach.has(v) && v !== s).map(v => g.names[v]).join(' ') || 'none'}</p><p class="small muted">Product graph: 2V = ${2 * g.n} vertices; this search touched ${r.states} states.</p>`;
            el.querySelectorAll('.node').forEach(nd => nd.onclick = () => { s = +nd.dataset.v; draw(); });
          };
          $('.go', el).onclick = () => { g = altGraph(); s = 0; draw(); }; $('.go', el).onclick();
        }
      },
    ],
    practice: [
      {
        id: 'scenario', title: 'Reduction scenarios: vertices / edges / algorithm / time', gen() {
          const S = R.pick(SC); const slots = R.sample(SLOTS, R.int(2, 4));
          return { prompt: `<div class="box"><b>${S.name}.</b> ${S.text}</div>`, parts: slots.map(([k, q]) => mcPart(q, S[k], R.sample(SC.filter(x => x !== S && x[k] !== S[k]).map(x => x[k]).filter((v, i, a) => a.indexOf(v) === i), 3))), solution: `<ul><li><b>Vertices:</b> ${S.V}</li><li><b>Edges:</b> ${S.E}</li><li><b>Algorithm:</b> ${S.A}</li><li><b>Time:</b> ${S.T}</li></ul>` };
        }
      },
      {
        id: 'maze', title: 'Number maze with an extra rule', gen() {
          const v = R.pick(['alt', 'mod5']); const n = R.pick([4, 5]); const { M, s } = NM.gen(n, v);
          const rule = v === 'alt' ? 'Moves must <b>alternate</b> between horizontal and vertical (the first move may be either).' : 'The total number of moves must be a <b>multiple of 5</b> (revisiting cells is allowed).';
          const vc = v === 'alt' ? 2 * n * n : 5 * n * n;
          return { prompt: `<p>From a cell labeled k, move exactly k cells up/down/left/right. Start top-left, reach ★. ${rule}</p>${NM.html(M)}`, parts: [mcPart(`How many vertices does the right graph have (n = ${n})?`, String(vc), [String(n * n), String(v === 'alt' ? 4 * n * n : 2 * n * n), String(n * n * n)].filter(x => x !== String(vc))), { type: 'fields', q: 'Fewest moves (or “none”):', fields: [{ label: '', w: 5, answer: s.d < 0 ? 'none' : String(s.d), check: ck.intOrNone(s.d) }] }], solution: s.d >= 0 ? `${NM.html(M, { path: s.path })}<p>States on a shortest path: ${s.path.map(p => `(${+p[0] + 1},${+p[1] + 1}${v === 'alt' ? ',' + p[2] : ',' + p[2]})`).join(' → ')}. ${s.d} moves.</p>` : '<p>BFS over the product graph never reaches an accepting state.</p>' };
        }
      },
      {
        id: 'alt', title: 'Alternating-color reachability', gen() {
          let g, r; for (let t = 0; t < 40; t++) { g = altGraph(); r = altReach(g, 0); const plain = G.reach(g, 0); if (range(g.n).some(v => plain[v] && !r.reach.has(v))) break; }
          const opts = range(1, g.n);
          return { prompt: `<p>Edges are red (R) or blue (B).</p><div class="vis">${altSvg(g)}</div>`, parts: [{ type: 'multi', q: `Select every vertex reachable from <b>A</b> by a walk whose edge colors alternate (either color first).`, options: opts.map(v => g.names[v]), answer: opts.map((v, i) => r.reach.has(v) ? i : -1).filter(i => i >= 0) }, mcPart('The product graph for this reduction has how many vertices?', `2V = ${2 * g.n}`, [`V = ${g.n}`, `V² = ${g.n * g.n}`, `V + E = ${g.n + g.edges.length}`])], solution: `<p>Search states (vertex, color of the last edge). From (u, red) you may only take blue edges, and vice versa. Reachable: ${[...r.reach].filter(v => v).map(v => g.names[v]).join(', ') || 'none'}.</p>` };
        }
      },
      {
        id: 'sheet', title: 'Spreadsheet circular reference', gen() {
          const S = sheet(); const g = S.g;
          const parts = [YN('Is there a circular reference?', S.cyc)];
          if (!S.cyc) parts.push({ type: 'fields', q: 'Give an order in which to evaluate every cell.', format: 'letters, e.g. C A B …', fields: [{ label: '', w: 14, answer: G.randomTopo(g).map(v => g.names[v]).join(' '), check: s => G.isTopo(g, [...L(s)].map(c => g.names.indexOf(c))) }] });
          const cycComp = G.scc(g).comps.filter(c => c.length > 1);
          return { prompt: `<p>Cell formulas:</p><p style="font-family:var(--mono)">${S.lines.join('<br>')}</p>`, parts, solution: `<div class="vis">${G.svg(g)}</div><p>Edge X→Y when Y's formula uses X. ${S.cyc ? `Cells on a cycle: ${cycComp.map(c => '{' + c.map(v => g.names[v]).join('') + '}').join(' ')}.` : 'No cycle, so any topological order works.'}</p>` };
        }
      },
      {
        id: 'streets', title: 'One-way streets: can you always get back?', gen() {
          const wantSC = R.chance(0.45); let g; for (let t = 0; t < 400; t++) { g = G.random({ n: R.int(5, 6), directed: true, extra: wantSC ? 0.9 : R.pick([0.4, 0.7]) }); if ((G.scc(g).comps.length === 1) === wantSC) break; } const s = R.int(0, g.n - 1);
          const fwd = G.reach(g, s); const ok = range(g.n).every(v => !fwd[v] || G.reach(g, v)[s]);
          const S = G.scc(g);
          return { prompt: `<p>Intersections and one-way streets:</p><div class="vis">${G.svg(g)}</div>`, parts: [YN(`Claim: no matter how you drive starting from <b>${g.names[s]}</b>, you can always get back to ${g.names[s]}.`, ok), YN('Can every intersection reach every other one?', S.comps.length === 1)], solution: `<p>The first claim holds iff everything reachable from ${g.names[s]} is in ${g.names[s]}'s SCC, i.e. ${g.names[s]}'s SCC is a <b>sink</b> in the metagraph. SCCs: ${S.comps.map(c => '{' + c.map(v => g.names[v]).join('') + '}').join(' ')}. The second holds iff there is exactly one SCC.</p>` };
        }
      },
      {
        id: 'boss', title: 'Boss order (dependencies as text)', gen() {
          const g = G.random({ n: R.int(5, 7), directed: true, orient: 'dag', extra: 0.3 });
          const bosses = ['Golem', 'Hydra', 'Kraken', 'Lich', 'Mimic', 'Ogre', 'Wyrm'].slice(0, g.n); const ini = b => b[0];
          const req = range(g.n).map(v => g.edges.filter(e => e.v === v).map(e => e.u));
          const order = G.randomTopo(g);
          // map letter by boss initial
          const idxOf = c => bosses.findIndex(b => ini(b) === c);
          return { prompt: `<p>To fight a boss you must first defeat all bosses it lists:</p><ul>${range(g.n).map(v => `<li><b>${bosses[v]}</b>: ${req[v].length ? 'requires ' + req[v].map(u => bosses[u]).join(', ') : 'no requirements'}</li>`).join('')}</ul>`, parts: [mcPart('Which edge direction gives a graph whose topological order is a valid fighting order?', 'X → Y when Y requires X', ['X → Y when X requires Y', 'undirected edge between X and Y', 'either direction works'], 4), { type: 'fields', q: 'Give a valid fighting order (initials).', format: 'initials, e.g. G H K …', fields: [{ label: '', w: 14, answer: order.map(v => ini(bosses[v])).join(' '), check: s => G.isTopo(g, [...L(s)].map(idxOf)) }] }], solution: `<p>Draw X→Y when Y requires X; any topological order works, e.g. ${order.map(v => bosses[v]).join(' → ')}. (Using the other direction gives a valid order reversed.)</p>` };
        }
      },
    ],
  });
})();
