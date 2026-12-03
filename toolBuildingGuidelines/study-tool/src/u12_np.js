/* UNIT 12 — P vs NP */
(() => {
  const isIS = (g, S) => g.edges.every(e => !(S.has(e.u) && S.has(e.v)));
  const isClique = (g, S) => { const a = [...S]; const has = new Set(g.edges.flatMap(e => [e.u + ',' + e.v, e.v + ',' + e.u])); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (!has.has(a[i] + ',' + a[j])) return false; return true; };
  const isVC = (g, S) => g.edges.every(e => S.has(e.u) || S.has(e.v));
  const subsets = n => range(1 << n).map(m => new Set(range(n).filter(i => m >> i & 1)));
  const maxIS = g => Math.max(...subsets(g.n).filter(S => isIS(g, S)).map(S => S.size));
  const maxClique = g => Math.max(...subsets(g.n).filter(S => isClique(g, S)).map(S => S.size));
  const setName = (g, S) => '{' + [...S].sort((a, b) => a - b).map(v => g.names[v]).join(', ') + '}';

  /* circuits */
  function randCirc(depth) {
    if (depth === 0 || (depth < 3 && R.chance(0.25))) return { op: 'in', x: R.pick(['a', 'b', 'c']) };
    const op = R.pick(['AND', 'OR', 'AND', 'OR', 'NOT']);
    return op === 'NOT' ? { op, kids: [randCirc(depth - 1)] } : { op, kids: [randCirc(depth - 1), randCirc(depth - 1)] };
  }
  const evalC = (c, env) => c.op === 'in' ? env[c.x] : c.op === 'NOT' ? !evalC(c.kids[0], env) : c.op === 'AND' ? evalC(c.kids[0], env) && evalC(c.kids[1], env) : evalC(c.kids[0], env) || evalC(c.kids[1], env);
  const fmtC = c => c.op === 'in' ? c.x : c.op === 'NOT' ? `¬${fmtC(c.kids[0])}` : `(${fmtC(c.kids[0])} ${c.op === 'AND' ? '∧' : '∨'} ${fmtC(c.kids[1])})`;
  const ENVS = range(8).map(m => ({ a: !!(m & 4), b: !!(m & 2), c: !!(m & 1) }));
  const envStr = e => `a=${e.a ? 'T' : 'F'}, b=${e.b ? 'T' : 'F'}, c=${e.c ? 'T' : 'F'}`;
  function circSVG(c, env) {
    // layout: leaves get x slots, internal nodes centered over kids
    let slot = 0; const nodes = [];
    const lay = (c, d) => { const n = { c, d }; if (c.op === 'in') n.x = slot++; else { n.kids = c.kids.map(k => lay(k, d + 1)); n.x = n.kids.reduce((s, k) => s + k.x, 0) / n.kids.length; } nodes.push(n); return n; };
    const root = lay(c, 0); const D = Math.max(...nodes.map(n => n.d));
    const X = x => 40 + x * 70, Y = d => 30 + d * 62, W = X(slot - 1) + 40, H = Y(D) + 30;
    let s = `<svg class="graph" viewBox="0 0 ${W} ${H}" width="${W}">`;
    nodes.forEach(n => (n.kids || []).forEach(k => s += `<line class="edge" x1="${X(n.x)}" y1="${Y(n.d) + 14}" x2="${X(k.x)}" y2="${Y(k.d) - 14}"/>`));
    nodes.forEach(n => {
      const v = env ? evalC(n.c, env) : null; const fill = v == null ? 'var(--card)' : v ? 'var(--hl4)' : 'var(--hl3)';
      const lab = n.c.op === 'in' ? n.c.x : n.c.op;
      s += `<g><rect x="${X(n.x) - 26}" y="${Y(n.d) - 14}" width="52" height="28" rx="${n.c.op === 'in' ? 14 : 5}" style="fill:${fill};stroke:var(--edge)"/><text x="${X(n.x)}" y="${Y(n.d) + 4}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--text)">${lab}${v == null ? '' : v ? ' T' : ' F'}</text></g>`;
    });
    return s + `<text x="${X(root.x) + 34}" y="${Y(0) + 4}" style="font-size:11px;fill:var(--muted)">output</text></svg>`;
  }
  const circNodes = c => [c, ...(c.kids || []).flatMap(circNodes)];
  // A good quiz circuit uses every input a, b, c, has 4–9 nodes, no gate whose two inputs are
  // identical (like b ∨ b), and no double negation.
  function circOK(c, maxNodes = 9) {
    const ns = circNodes(c);
    if (c.op === 'in' || ns.length < 4 || ns.length > maxNodes) return false;
    if (new Set(ns.filter(n => n.op === 'in').map(n => n.x)).size < 3) return false;
    return ns.every(n => !(n.kids && n.kids.length === 2 && fmtC(n.kids[0]) === fmtC(n.kids[1])) && !(n.op === 'NOT' && n.kids[0].op === 'NOT'));
  }
  // sat: true/false asks for a satisfiable/unsatisfiable circuit; undefined = either
  function circGen(sat) {
    for (let t = 0; t < 20000; t++) {
      const c = randCirc(sat === false ? 4 : 3); const leaves = circNodes(c).filter(n => n.op === 'in');
      if (leaves.length < 3) continue;
      // guarantee each of a, b, c appears: hand out one of each, the rest at random
      const vars = R.shuffle(['a', 'b', 'c'].concat(range(leaves.length - 3).map(() => R.pick(['a', 'b', 'c']))));
      leaves.forEach((n, i) => n.x = vars[i]);
      if (!circOK(c, sat === false ? 11 : 9)) continue;
      if (sat === undefined || ENVS.some(e => evalC(c, e)) === sat) return c;
    }
    window.__circFallback = (window.__circFallback || 0) + 1;
    return sat === false
      ? { op: 'AND', kids: [{ op: 'AND', kids: [{ op: 'in', x: 'a' }, { op: 'NOT', kids: [{ op: 'OR', kids: [{ op: 'in', x: 'a' }, { op: 'in', x: 'b' }] }] }] }, { op: 'in', x: 'c' }] }
      : { op: 'AND', kids: [{ op: 'OR', kids: [{ op: 'in', x: 'a' }, { op: 'in', x: 'b' }] }, { op: 'NOT', kids: [{ op: 'in', x: 'c' }] }] };
  }

  /* problem classification (assume P ≠ NP) */
  const PROBS = [
    ['Max in Array: is the largest entry of A[1..n] at least k?', 1, 1, 0],
    ['Sorted: is the array A already sorted?', 1, 1, 0],
    ['Reachability: is there a path from s to t in G?', 1, 1, 0],
    ['Shortest path: is there an s–t path of total weight ≤ k (nonnegative weights)?', 1, 1, 0],
    ['MST: does G have a spanning tree of total weight ≤ k?', 1, 1, 0],
    ['2-coloring: can the vertices of G be colored with 2 colors so no edge is monochromatic?', 1, 1, 0],
    ['Independent Set: does G have an independent set of size ≥ k?', 0, 1, 1],
    ['Vertex Cover: does G have a vertex cover of size ≤ k?', 0, 1, 1],
    ['Clique: does G have a clique of size ≥ k?', 0, 1, 1],
    ['3SAT: is this 3-CNF formula satisfiable?', 0, 1, 1],
    ['Circuit SAT: does some input make this circuit output True?', 0, 1, 1],
    ['Hamiltonian Cycle: does G have a cycle visiting every vertex exactly once?', 0, 1, 1],
    ['Subset Sum: does some subset of these integers sum to exactly T?', 0, 1, 1],
    ['Knapsack (decision): can items of total weight ≤ W have total value ≥ V?', 0, 1, 1],
    ['3-coloring: can the vertices of G be colored with 3 colors so no edge is monochromatic?', 0, 1, 1],
    ['Halting: does program P halt on input x?', 0, 0, 1],
  ];
  const TFBANK = [
    ['Every problem in NP is also in P.', false, 'Under P ≠ NP, NP-complete problems are in NP but not in P.'],
    ['Every problem in P is also in NP.', true, 'If you can solve it in polynomial time you can verify it (ignore the certificate).'],
    ['NP is the set of problems that cannot be solved in polynomial time.', false, 'NP = problems whose yes-instances have certificates checkable in polynomial time. It contains all of P.'],
    ['NP stands for "non-polynomial".', false, 'It stands for nondeterministic polynomial time.'],
    ['If A is NP-complete, then A is in NP.', true, 'NP-complete = in NP and NP-hard.'],
    ['If A is NP-complete, then A is in P.', false, 'That would imply P = NP.'],
    ['If A is in NP, there is a polynomial-time verifier for yes-instances of A.', true, 'That is the definition of NP.'],
    ['If A is in NP, there is a polynomial-time verifier for no-instances of A.', false, 'That would be co-NP; not known in general.'],
    ['Every NP-hard problem is in NP.', false, 'The halting problem is NP-hard but not in NP (not even decidable).'],
    ['P is the set of decision problems solvable in polynomial time.', true, 'Definition.'],
    ['If any NP-complete problem is solvable in polynomial time, then P = NP.', true, 'Every NP problem reduces to it.'],
    ['S is an independent set of G iff V − S is a vertex cover of G.', true, 'An edge with both ends in S ⇔ an edge with neither end in V − S.'],
    ['S is an independent set of G iff S is a clique in the complement of G.', true, 'Non-edges of G are edges of the complement.'],
    ['A certificate for Independent Set is the set S itself; verify |S| ≥ k and no edge inside S in O(V + E).', true, 'This proves Independent Set ∈ NP.'],
  ];
  const PN = ['Independent Set', 'Vertex Cover', 'Clique', '3SAT', 'Hamiltonian Cycle', 'Subset Sum', 'Problem X', 'Problem Y', 'Sorting', 'Max in Array'];
  function knap() {
    const n = 5, items = range(n).map(i => ({ name: 'ABCDE'[i], w: R.int(1, 5), v: R.int(1, 9) })), W = R.int(5, 9);
    let best = 0, bestS = []; for (let m = 0; m < 32; m++) { const S = items.filter((x, i) => m >> i & 1); const w = sum(S.map(x => x.w)), v = sum(S.map(x => x.v)); if (w <= W && v > best) { best = v; bestS = S; } }
    return { items, W, best, bestS };
  }

  defUnit({
    id: 'np', num: 12, exam: 2, title: 'P vs NP', sub: 'Decision problems, certificates, reductions and their direction, independent set / clique / vertex cover, circuit SAT, knapsack',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Is this set an independent set / clique / vertex cover? (2) Define P and NP; is <i>Max in Array</i> in P? In NP? (3) True/false statements (assume P ≠ NP), especially about the <b>direction</b> of reductions. (4) Evaluate a circuit; is it satisfiable? (5) Solve a small Knapsack, write its decision version, prove it is in NP (certificate + verifier).</div>
<h2>Definitions</h2>
<ul><li><b>P</b>: decision problems solvable in polynomial time.</li>
<li><b>NP</b>: decision problems whose <i>yes</i>-instances have a certificate checkable in polynomial time. P ⊆ NP.</li>
<li><b>NP-hard</b>: every NP problem reduces to it in polynomial time ("at least as hard as everything in NP").</li>
<li><b>NP-complete</b>: in NP <i>and</i> NP-hard.</li></ul>
<h2>Reduction direction (the classic trap)</h2>
<div class="box good">A reduction <b>A → B</b> means "solve A using B". So B is at least as hard as A.<br>• A is NP-hard ⇒ <b>B</b> is NP-hard. ✓<br>• B is in P ⇒ <b>A</b> is in P. ✓<br>• B is NP-hard tells you nothing about A. A in P tells you nothing about B.<br>To prove X is NP-hard: reduce a <i>known</i> NP-hard problem <b>to X</b>.</div>
<h2>Independent set, clique, vertex cover</h2>
<ul><li>Independent set: no edge between any two chosen vertices.</li><li>Clique: every pair of chosen vertices is adjacent.</li><li>Vertex cover: every edge has at least one chosen endpoint.</li></ul>
<p>S is independent ⇔ V − S is a vertex cover ⇔ S is a clique in the complement graph. So max IS = n − min VC, and the reduction k-IS → (n−k)-VC is polynomial.</p>
<h2>Proving a problem is in NP</h2>
<p>Give (1) the certificate, e.g. the chosen subset of items, and (2) a polynomial-time verifier: check total weight ≤ W and total value ≥ V. O(n).</p>`,
    explore: [
      {
        title: 'Independent set / clique / vertex cover clicker', desc: 'Click vertices to toggle them in S (yellow). The three tests update live, and the complement V − S is always a vertex cover exactly when S is independent.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New graph</button><button class="btn sm clr">Clear S</button></div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          let g, S = new Set(), mi, mc;
          const draw = () => {
            const vcls = {}; S.forEach(v => vcls[v] = 'h1');
            const ecls = {}; g.edges.forEach((e, k) => { if (S.has(e.u) && S.has(e.v)) ecls[k] = 'bad'; else if (!S.has(e.u) && !S.has(e.v)) ecls[k] = 'pink'; });
            const comp = new Set(range(g.n).filter(v => !S.has(v)));
            const yn = b => b ? '<span class="good">yes</span>' : '<span class="bad">no</span>';
            $('.vis', el).innerHTML = G.svg(g, { vcls, ecls, click: true });
            $('.out', el).innerHTML = `<p>S = ${setName(g, S)}</p><p>Independent set? ${yn(isIS(g, S))} <span class="small muted">(red dashed = edge inside S)</span><br>Clique? ${yn(isClique(g, S))}<br>Vertex cover? ${yn(isVC(g, S))} <span class="small muted">(pink = uncovered edge)</span><br>Is V − S = ${setName(g, comp)} a vertex cover? ${yn(isVC(g, comp))}</p><p class="small">Max independent set: ${mi} · min vertex cover: ${g.n - mi} = n − ${mi} · max clique: ${mc}</p>`;
            el.querySelectorAll('.node').forEach(nd => nd.onclick = () => { const v = +nd.dataset.v; S.has(v) ? S.delete(v) : S.add(v); draw(); });
          };
          $('.go', el).onclick = () => { g = G.random({ n: R.int(6, 8), extra: 0.5 }); S = new Set(); mi = maxIS(g); mc = maxClique(g); draw(); };
          $('.clr', el).onclick = () => { S = new Set(); draw(); }; $('.go', el).onclick();
        }
      },
      {
        title: 'Circuit evaluator', desc: 'Toggle the inputs; each gate shows its value (green = True, pink = False). The truth table shows whether the circuit is satisfiable.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New circuit</button>${['a', 'b', 'c'].map(x => `<label><input type="checkbox" class="in" data-x="${x}" checked> ${x}</label>`).join('')}</div><div class="row"><div class="vis"></div><div class="grow out"></div></div>`;
          let c;
          const draw = () => {
            const env = {}; el.querySelectorAll('.in').forEach(i => env[i.dataset.x] = i.checked);
            $('.vis', el).innerHTML = circSVG(c, env);
            const tt = ENVS.map(e => [e, evalC(c, e)]);
            $('.out', el).innerHTML = `<p style="font-family:var(--mono)">${fmtC(c)}</p><table class="tbl center"><tr><th>a</th><th>b</th><th>c</th><th>out</th></tr>${tt.map(([e, v]) => `<tr><td>${e.a ? 'T' : 'F'}</td><td>${e.b ? 'T' : 'F'}</td><td>${e.c ? 'T' : 'F'}</td><td class="${v ? 'good' : 'bad'}">${v ? 'T' : 'F'}</td></tr>`).join('')}</table><p>${tt.some(x => x[1]) ? '<span class="good">Satisfiable</span>' : '<span class="bad">Unsatisfiable</span>'} · Brute force tries 2ⁿ assignments; checking one assignment (the certificate) is fast.</p>`;
          };
          el.querySelectorAll('.in').forEach(i => i.onchange = draw);
          $('.go', el).onclick = () => { c = circGen(); draw(); }; $('.go', el).onclick();
        }
      },
    ],
    practice: [
      {
        id: 'isvc', title: 'Independent set / clique / vertex cover? (Quiz 9)', gen() {
          const g = G.random({ n: R.int(6, 7), extra: 0.55 });
          const pickSet = () => { const r = R.int(0, 3); const all = subsets(g.n).filter(S => S.size >= 2 && S.size <= g.n - 2); const f = [S => isIS(g, S), S => isClique(g, S), S => isVC(g, S), () => true][r]; const c = all.filter(f); return R.pick(c.length ? c : all); };
          const sets = [pickSet(), pickSet()];
          return { prompt: `<div class="vis">${G.svg(g)}</div>`, parts: sets.flatMap(S => [YN(`Is ${setName(g, S)} an independent set?`, isIS(g, S)), YN(`Is ${setName(g, S)} a clique?`, isClique(g, S)), YN(`Is ${setName(g, S)} a vertex cover?`, isVC(g, S))]), solution: `<p>${sets.map(S => { const inside = g.edges.filter(e => S.has(e.u) && S.has(e.v)).map(e => G.edgeName(g, e)); const unc = g.edges.filter(e => !S.has(e.u) && !S.has(e.v)).map(e => G.edgeName(g, e)); return `${setName(g, S)}: edges inside: ${inside.join(', ') || 'none'}; uncovered edges: ${unc.join(', ') || 'none'}.`; }).join('<br>')}</p>` };
        }
      },
      {
        id: 'maxis', title: 'Max independent set ↔ min vertex cover', gen() {
          const g = G.random({ n: R.int(6, 7), extra: 0.5 }); const mi = maxIS(g);
          return { prompt: `<div class="vis">${G.svg(g)}</div>`, parts: [{ type: 'fields', q: 'Size of the largest independent set, and of the smallest vertex cover:', fields: [{ label: 'max IS', w: 2, answer: String(mi), check: ck.int(mi) }, { label: 'min VC', w: 2, answer: String(g.n - mi), check: ck.int(g.n - mi) }] }], solution: `<p>One max IS: ${setName(g, subsets(g.n).find(S => S.size === mi && isIS(g, S)))}. Its complement is a min vertex cover of size ${g.n} − ${mi} = ${g.n - mi}.</p>` };
        }
      },
      {
        id: 'tf', title: 'P / NP / NP-hard true or false', gen() {
          const items = R.sample(TFBANK, 4);
          return { prompt: '<p><b>Assume P ≠ NP.</b></p>', parts: items.map(([q, a]) => TF(q, a)), solution: `<p>${items.map(([q, a, why]) => `<b>${a ? 'T' : 'F'}</b>: ${why}`).join('<br>')}</p>` };
        }
      },
      {
        id: 'dir', title: 'Reduction direction', gen() {
          const [A, B] = R.sample(PN, 2);
          const forms = [
            [`${A} is NP-hard, so ${B} is NP-hard.`, true],
            [`${B} is NP-hard, so ${A} is NP-hard.`, false],
            [`${B} is in P, so ${A} is in P.`, true],
            [`${A} is in P, so ${B} is in P.`, false],
            [`${A} is not in P, so ${B} is not in P (assuming P ≠ NP and ${A} NP-hard).`, true],
          ];
          const pick = R.sample(forms, 3);
          return { prompt: `<p>There is a polynomial-time reduction <b>from ${A} to ${B}</b> (we solve ${A} using a ${B} solver).</p>`, parts: pick.map(([q, a]) => TF(`Valid conclusion: ${q}`, a)), solution: `<p>A reduction ${A} → ${B} shows ${B} is at least as hard as ${A}. Hardness flows forward (${A} hard ⇒ ${B} hard); easiness flows backward (${B} easy ⇒ ${A} easy).</p>` };
        }
      },
      {
        id: 'class', title: 'Which class is it in?', gen() {
          const [q, p, np, hard] = R.pick(PROBS);
          return { prompt: `<p><b>Assume P ≠ NP.</b> ${q}</p>`, parts: [YN('In P?', !!p), YN('In NP?', !!np), YN('NP-hard?', !!hard)], solution: `<p>${p ? 'Polynomial algorithm exists, and P ⊆ NP. Not NP-hard (assuming P ≠ NP).' : np ? 'NP-complete: certificate checkable in polynomial time, and NP-hard. So not in P (assuming P ≠ NP).' : 'Undecidable: NP-hard, but not in NP.'}</p>` };
        }
      },
      {
        id: 'circ', title: 'Circuit evaluation and satisfiability', gen() {
          const c = circGen(R.chance(0.5)); const e = R.pick(ENVS); const sat = ENVS.some(x => evalC(c, x));
          return { prompt: `<div class="vis">${circSVG(c)}</div><p style="font-family:var(--mono)">${fmtC(c)}</p>`, parts: [mcFixed(`Output with ${envStr(e)}?`, ['True', 'False'], evalC(c, e) ? 0 : 1, { inline: true }), YN('Is the circuit satisfiable?', sat)], solution: `${circSVG(c, e)}<p>Truth table outputs (abc = FFF…TTT): ${ENVS.map(x => evalC(c, x) ? 'T' : 'F').join(' ')}</p>` };
        }
      },
      {
        id: 'knap', title: 'Knapsack', gen() {
          const K = knap();
          return { prompt: `<p>Capacity W = <b>${K.W}</b>.</p><table class="tbl center"><tr><th>Item</th>${K.items.map(x => `<th>${x.name}</th>`).join('')}</tr><tr><td>weight</td>${K.items.map(x => `<td>${x.w}</td>`).join('')}</tr><tr><td>value</td>${K.items.map(x => `<td>${x.v}</td>`).join('')}</tr></table>`, parts: [{ type: 'fields', q: 'Maximum total value that fits:', fields: [{ label: '', w: 3, answer: String(K.best), check: ck.int(K.best) }] }, mcPart('A correct decision version of Knapsack is', 'Given items, W, and V: is there a subset with total weight ≤ W and total value ≥ V?', ['Given items and W: what is the maximum value that fits?', 'Given items, W, and V: is there a subset with total weight ≥ W and total value ≤ V?', 'Given items: sort them by value/weight ratio.']), mcPart('To show the decision version is in NP, the certificate is', 'the chosen subset of items, checked in O(n) by summing weights and values', ['the DP table, checked in O(nW)', 'the maximum value, checked by rerunning the algorithm', 'nothing; it is in P']) ], solution: `<p>Best: {${K.bestS.map(x => x.name).join(', ')}}, weight ${sum(K.bestS.map(x => x.w))}, value ${K.best}.</p>` };
        }
      },
    ],
  });
})();
