/* UNIT 4 — Proof by induction */
(() => {
  const TH = [
    {
      stmt: 'For every finite undirected graph, the sum of all vertex degrees equals twice the number of edges.',
      ud: ['Let G be an arbitrary finite undirected graph, and let m be its number of edges.', ['Let G be the graph with m = 0 edges.', 'Let G be a graph whose degree sum equals 2m.', 'Let G be a graph with m + 1 edges built from a graph with m edges.']],
      ih: ['Assume that every graph with fewer than m edges has degree sum equal to twice its number of edges.', ['Assume the degree sum of G is 2m.', 'Assume the claim holds for every graph with more than m edges.', 'Assume the claim holds for the graph with exactly one edge.']],
      base: ['If m = 0, every degree is 0, so the sum is 0 = 2·0.', ['If m = 0, the graph has one vertex of degree 1.', 'If m = 1, the sum is 1.']],
      step: ['If m ≥ 1, remove any edge {u, v} to get G′ with m − 1 edges. By the IH, G′ has degree sum 2(m − 1). Adding {u, v} back raises deg(u) and deg(v) by 1 each, so G has degree sum 2(m − 1) + 2 = 2m.',
        ['If m ≥ 1, take any graph G′ with m − 1 edges (which satisfies the claim by the IH) and add a new edge; the sum grows by 2, giving 2m.',
          'If m ≥ 1, removing an edge lowers the degree sum by 1, so G has degree sum 2(m − 1) + 1.',
          'If m ≥ 1, by the IH applied to G itself, the degree sum is 2m.']],
      flawNote: 'The “take any G′ and add an edge” version is the build-up trap: it only proves the claim for graphs you can build that way, not for the arbitrary G you declared. Always start from the arbitrary G and shrink it.',
    },
    {
      stmt: 'For every integer n ≥ 0, 1 + 2 + ⋯ + n = n(n + 1)/2.',
      ud: ['Let n be an arbitrary nonnegative integer.', ['Let n = 1.', 'Let n be the largest integer for which the formula holds.', 'Let n be any integer such that 1 + ⋯ + n = n(n+1)/2.']],
      ih: ['Assume that 1 + ⋯ + k = k(k + 1)/2 for every integer k with 0 ≤ k < n.', ['Assume 1 + ⋯ + n = n(n + 1)/2.', 'Assume the formula holds for every k > n.', 'Assume the formula holds for k = n + 1.']],
      base: ['If n = 0, the sum is empty, so it equals 0 = 0·1/2.', ['If n = 0, the sum is 1.', 'If n = 0, the claim is false, so start at n = 5.']],
      step: ['If n ≥ 1, then 1 + ⋯ + n = (1 + ⋯ + (n − 1)) + n = (n − 1)n/2 + n by the IH with k = n − 1, which equals n(n + 1)/2.',
        ['If n ≥ 1, then by the IH the sum up to n is n(n + 1)/2, so adding n + 1 gives (n + 1)(n + 2)/2.',
          'If n ≥ 1, then 1 + ⋯ + n = (n − 1)n/2 + (n − 1) = n(n + 1)/2.',
          'If n ≥ 1, check n = 1, 2, 3: 1, 3, 6. The pattern continues.']],
      flawNote: 'Using the claim for n itself (then going to n + 1) doesn\'t match this template: the IH only covers k < n, so you must reduce n to n − 1.',
    },
    {
      stmt: 'For every integer n ≥ 0, 2⁰ + 2¹ + ⋯ + 2ⁿ = 2ⁿ⁺¹ − 1.',
      ud: ['Let n be an arbitrary nonnegative integer.', ['Let n = 0.', 'Let n be a power of 2.', 'Let n be an integer with 2ⁿ⁺¹ − 1 = 2⁰ + ⋯ + 2ⁿ.']],
      ih: ['Assume that 2⁰ + ⋯ + 2ᵏ = 2ᵏ⁺¹ − 1 for every integer k with 0 ≤ k < n.', ['Assume 2⁰ + ⋯ + 2ⁿ = 2ⁿ⁺¹ − 1.', 'Assume the identity holds for k = 2n.', 'Assume the identity holds for all k ≥ n.']],
      base: ['If n = 0, the left side is 2⁰ = 1 and the right side is 2¹ − 1 = 1.', ['If n = 0, the left side is 0.', 'If n = 0, both sides equal 2.']],
      step: ['If n ≥ 1, the sum is (2⁰ + ⋯ + 2ⁿ⁻¹) + 2ⁿ = (2ⁿ − 1) + 2ⁿ by the IH with k = n − 1, which equals 2ⁿ⁺¹ − 1.',
        ['If n ≥ 1, the sum is (2ⁿ − 1) + 2ⁿ⁻¹ by the IH, which equals 2ⁿ⁺¹ − 1.',
          'If n ≥ 1, the sum is (2ⁿ − 1) · 2 = 2ⁿ⁺¹ − 2.',
          'If n ≥ 1, the IH applied to n gives the result directly.']],
      flawNote: 'Peel off the last term 2ⁿ, then apply the IH to the remaining sum up to n − 1.',
    },
    {
      stmt: 'Every tree with n ≥ 1 vertices has exactly n − 1 edges.',
      ud: ['Let T be an arbitrary tree, and let n ≥ 1 be its number of vertices.', ['Let T be a path with n vertices.', 'Let T be a tree with n − 1 edges.', 'Let T be a tree formed by adding a leaf to a smaller tree.']],
      ih: ['Assume every tree with fewer than n vertices (and at least 1) has one fewer edge than vertices.', ['Assume T has n − 1 edges.', 'Assume every graph with fewer than n vertices has n − 2 edges.', 'Assume every tree with more than n vertices has one fewer edge than vertices.']],
      base: ['If n = 1, T is a single vertex with 0 = 1 − 1 edges.', ['If n = 1, T has 1 edge.', 'If n = 2, T has 2 edges.']],
      step: ['If n ≥ 2, T has a leaf ℓ (a vertex of degree 1). Removing ℓ and its edge leaves a tree T′ with n − 1 vertices, which has n − 2 edges by the IH. So T has n − 2 + 1 = n − 1 edges.',
        ['If n ≥ 2, remove any vertex v. The rest is a tree with n − 1 vertices, which has n − 2 edges by the IH, so T has n − 1 edges.',
          'If n ≥ 2, take a tree with n − 1 vertices and attach a new leaf; it gains one edge, giving n − 1 edges.',
          'If n ≥ 2, T has a leaf, and removing it removes 2 edges.']],
      flawNote: 'Removing an arbitrary vertex can disconnect the tree, so the IH (about trees) wouldn\'t apply. Remove a leaf, which keeps it a tree.',
    },
    {
      stmt: 'Every integer n ≥ 2 can be written as a product of primes.',
      ud: ['Let n be an arbitrary integer with n ≥ 2.', ['Let n be a prime.', 'Let n = p·q for primes p and q.', 'Let n be the smallest integer that is not a product of primes.']],
      ih: ['Assume every integer k with 2 ≤ k < n is a product of primes.', ['Assume n − 1 is a product of primes, and nothing else.', 'Assume n is a product of primes.', 'Assume every integer k > n is a product of primes.']],
      base: ['If n is prime, then n itself is a product of (one) prime.', ['If n = 2, then 2 = 1 · 2, and 1 is prime.', 'If n is prime, n has no prime factors.']],
      step: ['If n is not prime, n = a·b with 2 ≤ a, b < n. By the IH both a and b are products of primes, so n = a·b is too.',
        ['If n is not prime, then n − 1 is a product of primes by the IH, so n = (n − 1) + 1 is too.',
          'If n is not prime, then n = a·b with a, b < n, and a·b is prime.',
          'If n is not prime, then by the IH n is a product of primes.']],
      flawNote: 'Strong induction is needed: the factors a and b can be any smaller numbers, not just n − 1.',
    },
  ];
  const FLAWS = [
    ['“All horses are the same color.” Proof: one horse is trivially fine. For n horses, the first n − 1 share a color by the IH, and so do the last n − 1; the groups overlap, so all n match.', 'The two groups don\'t overlap when n = 2, so the inductive step fails there.', ['The base case is wrong.', 'The IH should be about n + 1 horses.', 'Nothing is wrong; it\'s a paradox.']],
    ['Claim: every graph with m edges has degree sum 2m. “Inductive step: take a graph with m − 1 edges and add an edge.”', 'It doesn\'t handle an arbitrary graph with m edges. You must shrink the given G, not build one up.', ['Adding an edge adds 1 to the degree sum.', 'The base case should be m = 1.', 'Nothing; this is the standard proof.']],
    ['Claim: n² ≥ 2ⁿ for all n ≥ 1. Base: n = 2 gives 4 ≥ 4. Step assumes it for n − 1.', 'The claim is simply false (n = 1: 1 < 2, and n = 5: 25 < 32). A checked base case proves nothing on its own: the inductive step can\'t be proven.', ['The base case should be n = 0.', 'Strong induction is needed.', 'The IH is circular.']],
    ['Claim: 1 + 2 + ⋯ + n = n(n+1)/2. “Proof: assume 1 + ⋯ + n = n(n+1)/2; then algebra shows it equals n(n+1)/2.”', 'It assumes exactly what it is trying to prove (a circular IH).', ['It is missing the arithmetic series formula.', 'It should use strong induction on n + 1.', 'Nothing; the proof is valid.']],
    ['Claim: every tree with n vertices has n − 1 edges. Step: remove any vertex to get a tree with n − 1 vertices.', 'Removing a non-leaf can disconnect the tree, so the smaller graph may not be a tree and the IH doesn\'t apply.', ['A tree with n − 1 vertices has n − 1 edges.', 'The base case is n = 0.', 'Trees can have cycles.']],
  ];
  defUnit({
    id: 'ind', num: 4, exam: 1, title: 'Proof by induction', sub: 'The course\'s four-part template, and the classic flaws',
    learn: `
<h2>What gets asked</h2>
<div class="box">Quiz 4: fill in the blanks of the template for “sum of degrees = 2·edges”. It is graded on the <b>exact form from class</b>: universal declaration, inductive hypothesis, cases (base + inductive), wrap-up statement.</div>
<h2>The template</h2>
<ol><li><b>Universal declaration:</b> “Let G be an <i>arbitrary</i> [object], and let m be its [size].” Never a specific object.</li>
<li><b>Inductive hypothesis:</b> “Assume the claim holds for every [object] with size <i>less than</i> m.” This is strong induction: all smaller sizes, never m itself.</li>
<li><b>Cases:</b> <i>Base case</i> (the smallest size): check directly. <i>Inductive case</i> (larger sizes): <b>shrink</b> your arbitrary object to a smaller one, apply the IH, then account for what you removed.</li>
<li><b>Wrap-up:</b> “The cases are exhaustive and the claim holds in each, so the claim holds for every [object].”</li></ol>
<h2>Model proof (Quiz 4)</h2>
<p><b>Theorem.</b> For every finite undirected graph, the sum of the vertex degrees is twice the number of edges.</p>
<p><i>Proof.</i> Let G be an arbitrary finite undirected graph with m edges. Assume every graph with fewer than m edges has degree sum equal to twice its number of edges. There are two cases.</p>
<ul><li>If m = 0, every degree is 0, so the sum is 0 = 2·0.</li>
<li>If m ≥ 1, let {u, v} be any edge and G′ = G − {u, v}. G′ has m − 1 &lt; m edges, so by the IH its degree sum is 2(m − 1). Putting {u, v} back adds 1 to deg(u) and 1 to deg(v), so G's degree sum is 2(m − 1) + 2 = 2m.</li></ul>
<p>The two cases are exhaustive and the claim holds in both, so it holds for every finite undirected graph. ∎</p>
<div class="box warn"><b>Classic flaws:</b> (1) <b>Build-up:</b> “take a smaller graph and add an edge” doesn't cover an arbitrary G. (2) <b>Circular IH:</b> assuming the claim for size m. (3) Removing something that breaks the structure (a non-leaf of a tree). (4) A step that fails for some small size (the horses argument fails at n = 2).</div>
<p class="muted">The same pattern proves recursive algorithms correct: assume the recursive calls on smaller inputs are correct (the IH), then show the combination step is correct.</p>`,
    explore: [{
      title: 'The invariant, edge by edge', desc: 'Each vertex is labeled with its degree. Remove edges one at a time. Every removal drops the degree sum by exactly 2, which is the heart of the inductive step.',
      mount(el) {
        el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New graph</button><button class="btn sm primary rm">Remove an edge</button><button class="btn sm rs">Restore</button></div><div class="vis"></div><div class="out"></div>`;
        let g0, g;
        const draw = (removed) => {
          const deg = new Array(g.n).fill(0); g.edges.forEach(e => { deg[e.u]++; deg[e.v]++; });
          const vcls = {}; if (removed) { vcls[removed.u] = 'h1'; vcls[removed.v] = 'h1'; }
          $('.vis', el).innerHTML = G.svg(g, { vsub: deg, vcls });
          $('.out', el).innerHTML = `<p>m = <b>${g.edges.length}</b> edges · degree sum = ${deg.join(' + ')} = <b>${sum(deg)}</b> = 2·${g.edges.length} ✓${removed ? ` <span class="muted">(removed ${g.names[removed.u]}–${g.names[removed.v]}: those two degrees each dropped by 1)</span>` : ''}</p>`;
        };
        const fresh = () => { g0 = G.random({ n: 7, extra: 0.5 }); g = JSON.parse(JSON.stringify(g0)); draw(); };
        $('.newg', el).onclick = fresh;
        $('.rm', el).onclick = () => { if (!g.edges.length) return; const k = R.int(0, g.edges.length - 1); const e = g.edges.splice(k, 1)[0]; draw(e); };
        $('.rs', el).onclick = () => { g = JSON.parse(JSON.stringify(g0)); draw(); };
        fresh();
      }
    }],
    practice: [
      {
        id: 'template', title: 'Complete the induction template', gen() {
          const t = R.pick(TH);
          const parts = [mcPart('<b>Universal declaration</b>', t.ud[0], t.ud[1]), mcPart('<b>Inductive hypothesis</b>', t.ih[0], t.ih[1])];
          if (R.chance(0.5)) parts.push(mcPart('<b>Base case</b>', t.base[0], t.base[1], 3));
          parts.push(mcPart('<b>Inductive case</b>', t.step[0], t.step[1]));
          return { prompt: `<p><b>Theorem.</b> ${t.stmt}</p><p>Choose the correct piece of the proof for each blank.</p>`, parts, solution: `<p><b>Proof.</b> ${t.ud[0]} ${t.ih[0]} There are two cases. ${t.base[0]} ${t.step[0]} The cases are exhaustive, and the claim holds in each, so the theorem holds. ∎</p><p class="muted">${t.flawNote}</p>` };
        }
      },
      { id: 'flaw', title: 'Spot the flaw', gen() { const [s, right, wrong] = R.pick(FLAWS); return { prompt: `<p>${s}</p>`, parts: [mcPart('What is wrong?', right, wrong)] }; } },
    ],
  });
})();
