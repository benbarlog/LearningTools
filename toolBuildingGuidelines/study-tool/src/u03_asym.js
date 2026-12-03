/* UNIT 3 — Asymptotic analysis */
(() => {
  const F = (html, tier, base, p, q) => ({ html, k: [tier, base, p, q] });
  const POOL = [
    F('5', 0, 1, 0, 0), F('100<sup>100!</sup>', 0, 1, 0, 0), F('log₂ n', 0, 1, 0, 1), F('log(n<sup>2</sup>)', 0, 1, 0, 1), F('ln n', 0, 1, 0, 1), F('log<sub>3</sub> n', 0, 1, 0, 1),
    F('(log n)<sup>2</sup>', 0, 1, 0, 2), F('√n', 0, 1, 0.5, 0), F('n<sup>log₃ 2</sup>', 0, 1, Math.log(2) / Math.log(3), 0), F('n<sup>0.6</sup>', 0, 1, 0.6, 0),
    F('n / 10<sup>10</sup>', 0, 1, 1, 0), F('n', 0, 1, 1, 0), F('n + log n', 0, 1, 1, 0), F('3n + 4', 0, 1, 1, 0), F('2<sup>log₂ n</sup>', 0, 1, 1, 0),
    F('n log n', 0, 1, 1, 1), F('n log(n<sup>3</sup>)', 0, 1, 1, 1), F('n log(n<sup>2</sup>)', 0, 1, 1, 1), F('log(n!)', 0, 1, 1, 1), F('log(n<sup>n</sup>)', 0, 1, 1, 1), F('n log₂ n + 10n', 0, 1, 1, 1),
    F('n<sup>1.5</sup>', 0, 1, 1.5, 0), F('n√n', 0, 1, 1.5, 0), F('n<sup>log₂ 3</sup>', 0, 1, Math.log2(3), 0),
    F('n<sup>2</sup>', 0, 1, 2, 0), F('5n<sup>2</sup> + 3n', 0, 1, 2, 0), F('0.5n<sup>2</sup> − 10n + 2000', 0, 1, 2, 0), F('n<sup>2</sup> + n log n', 0, 1, 2, 0), F('4<sup>log₂ n</sup>', 0, 1, 2, 0),
    F('n<sup>2</sup> log n', 0, 1, 2, 1), F('n<sup>3</sup>', 0, 1, 3, 0), F('n<sup>3</sup> + n<sup>2</sup>', 0, 1, 3, 0),
    F('2<sup>n</sup>', 0, 2, 0, 0), F('2<sup>n+1</sup>', 0, 2, 0, 0), F('n·2<sup>n</sup>', 0, 2, 1, 0), F('3<sup>n</sup>', 0, 3, 0, 0), F('4<sup>n</sup>', 0, 4, 0, 0), F('2<sup>2n</sup>', 0, 4, 0, 0),
    F('n!', 1, 0, 0, 0), F('n<sup>n</sup>', 2, 0, 0, 0),
  ];
  const cmpF = (a, b) => { for (let i = 0; i < 4; i++) { const d = a.k[i] - b.k[i]; if (Math.abs(d) > 1e-9) return d < 0 ? -1 : 1; } return 0; };
  const CL = ['1', 'log n', '√n', 'n', 'n log n', 'n<sup>2</sup>', 'n<sup>2</sup> log n', 'n<sup>3</sup>', '2<sup>n</sup>'];
  const T = c => `Θ(${c})`;
  /* loop templates */
  const OUT = [
    { c: 'for i = 1 to n:', k: 'A' }, { c: 'for i = 1, 2, 4, 8, … while i ≤ n:   (i doubles)', k: 'B' }, { c: 'for every third i in 1 to n:', k: 'A' },
  ];
  const IN = [
    { c: 'for j = 1 to n:', A: 'n<sup>2</sup>', B: 'n log n', why: { A: 'n outer × n inner', B: 'log n outer iterations × n each' } },
    { c: 'for j = 1 to i:', A: 'n<sup>2</sup>', B: 'n', why: { A: 'Σ i = n(n+1)/2', B: '1 + 2 + 4 + ⋯ + n < 2n (geometric, last term dominates)' } },
    { c: 'for j = i to n:', A: 'n<sup>2</sup>', B: 'n log n', why: { A: 'Σ (n − i + 1) = Θ(n²)', B: 'each of log n iterations does ≈ n − i ≥ n/2 work for most i' } },
    { c: 'for j = 1, 2, 4, … while j ≤ n:', A: 'n log n', B: '(log n)<sup>2</sup>', why: { A: 'n × log n', B: 'log n × log n' } },
    { c: 'for j = 1, 2, 4, … while j ≤ i:', A: 'n log n', B: '(log n)<sup>2</sup>', why: { A: 'Σ log i = log(n!) = Θ(n log n)', B: 'Σ_{k ≤ log n} k = Θ(log² n)' } },
    { c: 'for j = 1 to 10:', A: 'n', B: 'log n', why: { A: 'constant inner work', B: 'constant inner work × log n' } },
    { c: 'for j = 1 to i·i:', A: 'n<sup>3</sup>', B: 'n<sup>2</sup>', why: { A: 'Σ i² = Θ(n³)', B: 'Σ 4^k up to n² = Θ(n²): the last term dominates' } },
  ];
  const BW = [
    { name: 'IsPrime(n)', code: `IsPrime(n):\n  if n < 2: return False\n  for d = 2 to ⌊√n⌋:\n    if n mod d = 0: return False\n  return True`, best: '1', worst: '√n', bi: 'any even n (returns at d = 2)', wi: 'n prime (loop runs all √n times)', note: 'Here the “size” is the value n.' },
    { name: 'HasDuplicate(A[1..n])', code: `HasDuplicate(A[1..n]):\n  for i = 1 to n:\n    for j = i+1 to n:\n      if A[i] = A[j]: return True\n  return False`, best: '1', worst: 'n<sup>2</sup>', bi: 'A[1] = A[2]', wi: 'all distinct (checks all n(n−1)/2 pairs)' },
    { name: 'LinearSearch(A, t)', code: `LinearSearch(A[1..n], t):\n  for i = 1 to n:\n    if A[i] = t: return i\n  return -1`, best: '1', worst: 'n', bi: 't = A[1]', wi: 't absent' },
    { name: 'SumOfSquares(n)', code: `SumOfSquares(n):\n  a = 0; b = ⌊√n⌋\n  while a ≤ b:\n    s = a² + b²\n    if s == n: return true\n    if s < n: a = a + 1\n    else: b = b − 1\n  return false`, best: '1', worst: '√n', bi: 'n a perfect square (0² + ⌊√n⌋² = n immediately)', wi: 'n not a sum of two squares (a and b meet after ≈ √n steps)' },
    { name: 'EvenLoop(A)', code: `Algorithm(A[1..n]):\n  Result = 0\n  for i = 1 to n:\n    if A[i] is even:\n      for j = i + ⌊n/2⌋ to n:\n        Result += A[j]\n  return Result`, best: 'n', worst: 'n<sup>2</sup>', bi: 'all A[i] odd: only the outer loop runs', wi: 'all A[i] even: Σ over i ≤ n/2 of (n/2 − i) = Θ(n²)' },
    { name: 'BinarySearch(A, t)', code: `BinarySearch(A[1..n], t):\n  ℓ = 1; r = n\n  while ℓ ≤ r:\n    m = ⌊(ℓ+r)/2⌋\n    if A[m] > t: r = m − 1\n    else if A[m] < t: ℓ = m + 1\n    else: return m\n  return -1`, best: '1', worst: 'log n', bi: 't at the first midpoint', wi: 't absent (range halves until empty)' },
    { name: 'InsertionSort(A)', code: `InsertionSort(A[1..n]):\n  for i = 2 to n:\n    j = i\n    while j > 1 and A[j-1] > A[j]:\n      swap A[j-1], A[j]; j = j − 1`, best: 'n', worst: 'n<sup>2</sup>', bi: 'already sorted', wi: 'reverse sorted' },
    { name: 'Gale–Shapley (while-loop iterations)', code: `GS: while some hospital is free and hasn't proposed to everyone:\n  propose to next student on its list ...`, best: 'n', worst: 'n<sup>2</sup>', bi: 'all first choices distinct', wi: 'adversarial lists where hospitals go deep' },
    { name: 'EveryThird(A)', code: `Algorithm(A[1..n]):\n  Result = 0\n  for every third i in 1 to n:\n    for j in 1 to i:\n      Result = A[j] · Result\n  return Result`, best: 'n<sup>2</sup>', worst: 'n<sup>2</sup>', bi: 'no input-dependent branching, so every input is the same', wi: 'same: Σ over n/3 values of i ≈ n²/6' },
  ];
  /* bound reasoning */
  const BC = ['1', 'log n', 'n', 'n log n', 'n<sup>2</sup>', 'n<sup>2</sup> log n', 'n<sup>3</sup>', '2<sup>n</sup>'];
  const REL = { O: 'O', W: 'Ω', T: 'Θ' };
  function bounds(facts) {
    const b = { B: [0, 99], W: [0, 99] };
    for (const [X, rel, g] of facts) {
      if (rel !== 'W') b[X][1] = Math.min(b[X][1], g);
      if (rel !== 'O') b[X][0] = Math.max(b[X][0], g);
    }
    b.B[1] = Math.min(b.B[1], b.W[1]); b.W[0] = Math.max(b.W[0], b.B[0]);
    return b;
  }
  function judge(b, [X, rel, h]) {
    const [lo, hi] = b[X];
    if (rel === 'O') return hi <= h ? 'T' : lo > h ? 'F' : '?';
    if (rel === 'W') return lo >= h ? 'T' : hi < h ? 'F' : '?';
    return lo >= h && hi <= h ? 'T' : (lo > h || hi < h) ? 'F' : '?';
  }
  const word = X => X === 'B' ? 'best-case' : 'worst-case';
  const stmt = ([X, rel, g]) => `the algorithm's ${word(X)} runtime is ${REL[rel]}(${BC[g]})`;

  /* growth chart */
  const CURVES = [
    ['log n', n => Math.log2(n), '#4c6ef5'], ['√n', n => Math.sqrt(n), '#15aabf'], ['n', n => n, '#40c057'], ['n log n', n => n * Math.log2(n), '#fab005'],
    ['n²', n => n * n, '#fd7e14'], ['n³', n => n ** 3, '#e64980'], ['2ⁿ', n => 2 ** n, '#be4bdb'], ['n!', n => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; }, '#868e96'],
  ];
  function chart(el, N, on, logY) {
    const W = 640, H = 300, pad = 40;
    const xs = range(120).map(i => 1 + (N - 1) * (i / 119) ** (N > 200 ? 2 : 1));
    const ymaxLin = N ** 2; const ymaxLog = Math.log10(Math.max(10, N ** 3));
    const Y = y => { if (logY) { const v = Math.log10(Math.max(1, y)); return H - pad - (Math.min(v, ymaxLog) / ymaxLog) * (H - 2 * pad); } return H - pad - (Math.min(y, ymaxLin) / ymaxLin) * (H - 2 * pad); };
    const X = x => pad + (x - 1) / (N - 1) * (W - 2 * pad);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="graph" width="${W}"><line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" class="edge"/><line x1="${pad}" y1="${pad}" x2="${pad}" y2="${H - pad}" class="edge"/>`;
    s += `<text x="${W / 2}" y="${H - 12}" style="fill:var(--muted);font-size:12px">n (1 … ${N})</text><text x="14" y="${H / 2}" style="fill:var(--muted);font-size:12px" transform="rotate(-90 14 ${H / 2})">${logY ? 'log scale' : 'linear (cap n²)'}</text>`;
    CURVES.forEach(([lab, f, col], i) => {
      if (!on[i]) return;
      const pts = xs.map(x => `${X(x).toFixed(1)},${Y(f(x)).toFixed(1)}`).join(' ');
      s += `<polyline points="${pts}" style="fill:none;stroke:${col};stroke-width:2.5"/>`;
      const yl = Y(f(N)); s += `<text x="${W - pad + 4}" y="${Math.max(pad, Math.min(H - pad, yl))}" style="fill:${col};font-size:12px;text-anchor:start;font-weight:700">${lab}</text>`;
    });
    el.innerHTML = s + '</svg>';
  }

  defUnit({
    id: 'asym', num: 3, exam: 1, title: 'Asymptotic analysis', sub: 'Big-O/Ω/Θ, ordering functions, loop counting, best vs worst case, doubling experiments',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) “How much slower when n doubles?” (2) Order these functions, giving equal ones the same number. (3) Which (c, n₀) pairs prove f = O(g)? (4) Θ of a nested loop. (5) Best- and worst-case inputs and their Θ. (6) “Given worst case O(n² log n), is X definitely true / false / could be either?” (7) Design a timing experiment to tell Θ(n²) from Θ(n³). (8) HW: exact primitive-operation counts and proofs with c and n₀.</div>
<h2>Definitions</h2>
<ul><li><b>f = O(g)</b> ⇔ ∃ c &gt; 0, n₀ such that f(n) ≤ c·g(n) for all n ≥ n₀. (an upper bound, like “≤”)</li>
<li><b>f = Ω(g)</b> ⇔ ∃ c &gt; 0, n₀ such that f(n) ≥ c·g(n) for all n ≥ n₀. (a lower bound, like “≥”)</li>
<li><b>f = Θ(g)</b> ⇔ both. (like “=”)</li></ul>
<div class="box good"><b>Checking a (c, n₀) pair fast:</b> (i) c must beat the leading coefficient if f and g have the same degree (c = 4 can't work for 4n + 10 ≤ cn, since you'd need 10 ≤ 0). (ii) Then plug in n = n₀: if it holds there and c·g grows at least as fast, it holds for all larger n. For 4n+10 ≤ 5n you need n ≥ 10, so (n₀=10, c=5) works and (n₀=1, c=5) doesn't.</div>
<h2>The growth hierarchy</h2>
<p>constants &lt; log n (any base, any power of the argument) &lt; (log n)² &lt; n<sup>0.5</sup> &lt; n<sup>0.63</sup> &lt; n &lt; n log n &lt; n<sup>1.5</sup> &lt; n<sup>2</sup> &lt; n<sup>2</sup> log n &lt; n<sup>3</sup> &lt; 2<sup>n</sup> &lt; 3<sup>n</sup> &lt; 4<sup>n</sup> &lt; n! &lt; n<sup>n</sup></p>
<ul><li>Drop constants and lower-order terms: n + log n = Θ(n), 0.5n² − 10n + 2000 = Θ(n²).</li>
<li>Rewrite first: log(n³) = 3 log n, n log(n³) = Θ(n log n), 2<sup>log₂ n</sup> = n, 4<sup>log₂ n</sup> = n², 2<sup>2n</sup> = 4<sup>n</sup> (not Θ(2<sup>n</sup>)!), 2<sup>n+1</sup> = 2·2<sup>n</sup> = Θ(2<sup>n</sup>).</li>
<li>Gigantic constants like 100<sup>100!</sup> are still Θ(1).</li></ul>
<h2>Doubling ratios: T(2n)/T(n)</h2>
<table><tr><th>T(n)</th><th>T(2n)/T(n)</th></tr><tr><td>c·n<sup>k</sup></td><td>2<sup>k</sup> (n² → 4, n³ → 8)</td></tr><tr><td>log₂ n</td><td>(1 + log₂ n)/log₂ n = 1 + 1/log₂ n</td></tr><tr><td>n log₂ n</td><td>2(1 + log₂ n)/log₂ n = 2 + 2/log₂ n</td></tr><tr><td>c·3<sup>n</sup></td><td>3<sup>2n</sup>/3<sup>n</sup> = 3<sup>n</sup></td></tr></table>
<div class="box"><b>Experiment design (exam handwritten question):</b> time the function on n, 2n, 4n, 8n, … for large n (so lower-order terms and noise don't matter). Compute T(2n)/T(n). A ratio near 4 means Θ(n²), near 8 means Θ(n³). Equivalently, plot log T vs log n: the slope is the exponent. Repeat runs and average to reduce noise.</div>
<h2>Loops</h2>
<ul><li>Independent nested loops multiply. Dependent loops: write the sum (Σ<sub>i</sub> i = Θ(n²)).</li>
<li>A doubling/halving loop variable gives log n iterations. Σ over doubling i of i is geometric, so it's Θ(the last term) = Θ(n).</li></ul>
<h2>Best vs worst case</h2>
<p>Fix n and vary the <i>input</i>. Best case = the cheapest input of size n (not “n = 1”!). Worst = the most expensive. Each is its own function of n and gets its own Θ. Always describe the input class (“A[1] = A[2]”, “t is absent”).</p>
<div class="box warn"><b>Bound logic:</b> best ≤ worst always. Knowing “worst = O(g)” forces best = O(g) as well, and forces worst ≠ Ω(anything bigger than g). Anything else is “could be either”. Knowing only “best = O(g)” tells you almost nothing about the worst case.</div>`,
    explore: [
      {
        title: 'Growth-rate race', desc: 'Toggle functions and stretch the n-axis. On a log scale, polynomials become straight-ish lines whose slope is the exponent, and exponentials curve away.',
        mount(el) {
          el.innerHTML = `<div class="controls">${CURVES.map((c, i) => `<label class="inline"><input type="checkbox" data-i="${i}" ${i < 6 ? 'checked' : ''}> ${c[0]}</label>`).join('')}</div><div class="controls"><label class="inline">n up to <select class="N"><option>10</option><option>30</option><option selected>100</option><option>1000</option><option>100000</option></select></label><label class="inline"><input type="checkbox" class="lg" checked> log-scale y</label></div><div class="ch"></div>`;
          const upd = () => chart($('.ch', el), +$('.N', el).value, $$('[data-i]', el).map(c => c.checked), $('.lg', el).checked);
          $$('input,select', el).forEach(x => x.onchange = upd); upd();
        }
      },
      {
        title: 'Witness finder: f(n) = a·n² + b·n + d vs c·n²', desc: 'Pick c and n₀. The red zone is where f(n) > c·g(n) for some n ≥ n₀, which would break the proof. Notice that c must exceed a, and a bigger c lets you use a smaller n₀.',
        mount(el) {
          el.innerHTML = `<div class="controls">${slider('a', 1, 9, 3)}${slider('b', 0, 30, 5)}${slider('d', 0, 100, 10)}</div><div class="controls">${slider('c', 1, 20, 4)}${slider('n₀', 1, 40, 5)}</div><div class="ch"></div><div class="out"></div>`;
          const labs = $$('label', el); const v = { a: 3, b: 5, d: 10, c: 4, n0: 5 };
          ['a', 'b', 'd', 'c', 'n0'].forEach((k, i) => bindSlider(labs[i], x => { v[k] = x; upd(); }));
          const upd = () => {
            const f = n => v.a * n * n + v.b * n + v.d, cg = n => v.c * n * n;
            const W = 640, H = 260, pad = 36, N = 50;
            const ymax = Math.max(f(N), cg(N));
            const X = n => pad + (n / N) * (W - 2 * pad), Y = y => H - pad - (y / ymax) * (H - 2 * pad);
            let bad = []; for (let n = v.n0; n <= N; n++) if (f(n) > cg(n)) bad.push(n);
            let s = `<svg viewBox="0 0 ${W} ${H}" class="graph" width="${W}">`;
            bad.forEach(n => s += `<rect x="${X(n - 0.5)}" y="${pad}" width="${X(1) - X(0)}" height="${H - 2 * pad}" style="fill:var(--bad-soft)"/>`);
            s += `<line x1="${X(v.n0)}" y1="${pad}" x2="${X(v.n0)}" y2="${H - pad}" style="stroke:var(--accent);stroke-dasharray:4 4"/><text x="${X(v.n0)}" y="${pad - 10}" style="fill:var(--accent);font-size:12px">n₀</text>`;
            const line = (fn, col) => `<polyline points="${range(N + 1).map(n => `${X(n)},${Y(fn(n))}`).join(' ')}" style="fill:none;stroke:${col};stroke-width:2.5"/>`;
            s += line(f, '#e64980') + line(cg, '#4c6ef5') + `<text x="${W - pad}" y="${Y(f(N)) - 8}" style="fill:#e64980;font-size:12px;text-anchor:end">f(n)</text><text x="${W - pad}" y="${Y(cg(N)) + 12}" style="fill:#4c6ef5;font-size:12px;text-anchor:end">c·n²</text></svg>`;
            $('.ch', el).innerHTML = s;
            let ok = v.c > v.a || (v.c === v.a && v.b === 0 && v.d === 0);
            if (ok) for (let n = v.n0; n <= 100000; n++) if (f(n) > cg(n)) { ok = false; break; }
            $('.out', el).innerHTML = ok ? `<p class="good">✓ (c = ${v.c}, n₀ = ${v.n0}) proves f(n) = O(n²).</p>` : `<p class="bad">✗ Not a valid witness: ${v.c <= v.a ? `c ≤ a = ${v.a}, so c·n² never catches up for large n.` : `f(n) > c·n² at n = ${bad[0] || '…'} ≥ n₀. Increase n₀ or c.`}</p>`;
          };
          upd();
        }
      },
      {
        title: 'Doubling-ratio table', desc: 'This is what the “do-stuff” timing experiment would show. Watch the ratio converge as n grows.',
        mount(el) {
          const fs = [['n', n => n], ['n log₂ n', n => n * Math.log2(n)], ['n²', n => n * n], ['n³', n => n ** 3], ['log₂ n', n => Math.log2(n)], ['√n', n => Math.sqrt(n)], ['2ⁿ', n => 2 ** n]];
          el.innerHTML = `<div class="controls"><label class="inline">T(n) = <select class="f">${fs.map((f, i) => `<option value="${i}">${f[0]}</option>`).join('')}</select></label></div><div class="out"></div>`;
          const upd = () => { const [lab, f] = fs[+$('.f', el).value]; const ns = lab === '2ⁿ' ? [4, 8, 16, 32] : [10, 100, 1000, 1e4, 1e6]; $('.out', el).innerHTML = `<table class="tbl"><tr><th>n</th><th>T(n)</th><th>T(2n)</th><th>T(2n)/T(n)</th></tr>${ns.map(n => `<tr><td>${n.toLocaleString()}</td><td>${f(n).toPrecision(4)}</td><td>${f(2 * n).toPrecision(4)}</td><td><b>${(f(2 * n) / f(n)).toPrecision(4)}</b></td></tr>`).join('')}</table>`; };
          $('.f', el).onchange = upd; upd();
        }
      }
    ],
    practice: [
      {
        id: 'double', title: 'How much slower when n doubles?', gen() {
          const a = R.int(2, 9);
          const items = [[`${a}n<sup>2</sup>`, '4'], [`${a}n<sup>3</sup>`, '8'], [`${a}n`, '2'], [`${a}n<sup>4</sup>`, '16'], [`${a}n log₂ n`, '2 + 2/log₂ n'], [`log₂ n`, '1 + 1/log₂ n'], [`${a}·3<sup>n</sup>`, '3<sup>n</sup>'], [`2<sup>n</sup>`, '2<sup>n</sup>'], ['√n', '√2 ≈ 1.41'], ['n<sup>2</sup> log₂ n', '4 + 4/log₂ n']];
          const pool = ['2', '4', '8', '16', '√2 ≈ 1.41', '2 + 2/log₂ n', '1 + 1/log₂ n', '4 + 4/log₂ n', '3<sup>n</sup>', '2<sup>n</sup>', '3', '9', '2·3<sup>n</sup>', '1', '2 log₂ n'];
          const qs = R.sample(items, 3);
          return { prompt: '<p>These are <b>exact</b> running times. What is T(2n)/T(n), fully simplified?</p>', parts: qs.map(([f, a]) => mcPart(`T(n) = ${f}`, a, pool, 4)), solution: '<p>Substitute 2n and divide: c(2n)<sup>k</sup>/(cn<sup>k</sup>) = 2<sup>k</sup>. For logs, log₂(2n) = 1 + log₂ n. For exponentials, 3<sup>2n</sup>/3<sup>n</sup> = 3<sup>n</sup>, and the constant cancels.</p>' };
        }
      },
      {
        id: 'order', title: 'Order functions by growth (same rank if Θ-equal)', gen() {
          let fs;
          for (;;) { fs = R.sample(POOL, 5); if (R.chance(0.6)) { const f = fs[0]; const tw = POOL.filter(x => x !== f && cmpF(x, f) === 0 && !fs.includes(x)); if (tw.length) fs[1] = R.pick(tw); } if (new Set(fs).size === 5) break; }
          fs = R.shuffle(fs);
          const sorted = fs.slice().sort(cmpF); const rank = new Map(); let r = 0; sorted.forEach((f, i) => { if (i === 0 || cmpF(f, sorted[i - 1]) !== 0) r++; rank.set(f, r); });
          return { prompt: '<p>Label the asymptotically smallest with 1 and increase from there. If two functions are Θ of each other, give them the <b>same</b> number.</p>', parts: [{ type: 'fields', q: '', layout: 'col', fields: fs.map(f => ({ label: `<span style="display:inline-block;min-width:11em">${f.html}</span>`, w: 2, answer: String(rank.get(f)), check: ck.int(rank.get(f)) })) }], solution: `<p>${sorted.map((f, i) => (i ? (cmpF(f, sorted[i - 1]) === 0 ? ' = ' : ' &lt; ') : '') + f.html).join('')}</p>` };
        }
      },
      {
        id: 'bigo', title: 'Select all functions that are O / Ω / Θ of g', gen() {
          const g = R.pick([['n', 1, 0], ['n log n', 1, 1], ['n<sup>2</sup>', 2, 0], ['n<sup>3</sup>', 3, 0]]); const gk = F(g[0], 0, 1, g[1], g[2]);
          const rel = R.pick(['O', 'Ω', 'Θ']);
          let opts; do { opts = R.sample(POOL.filter(f => f.k[0] === 0 && f.k[1] === 1), 5); } while (!opts.some(f => cmpF(f, gk) === 0) && R.chance(0.7));
          const ok = f => { const c = cmpF(f, gk); return rel === 'O' ? c <= 0 : rel === 'Ω' ? c >= 0 : c === 0; };
          return { prompt: `<p>Select <b>all</b> functions that are <b>${rel}(${g[0]})</b>. (Select none if none qualify.)</p>`, parts: [{ type: 'multi', q: '', options: opts.map(f => f.html), answer: opts.map((f, i) => ok(f) ? i : -1).filter(i => i >= 0) }], solution: `<p>${opts.map(f => `${f.html}: ${['smaller than', 'Θ-equal to', 'bigger than'][cmpF(f, gk) + 1]} ${g[0]}`).join('<br>')}</p><p>O means ≤, Ω means ≥, Θ means equal growth.</p>` };
        }
      },
      {
        id: 'witness', title: 'Which (n₀, c) prove f = O(g)?', gen() {
          const a = R.int(2, 9), b = R.int(0, 12), d = R.int(0, 30), deg = R.pick([1, 2, 2, 3]);
          const gDeg = R.chance(0.7) ? deg : deg + 1;
          const fhtml = deg === 1 ? `${a}n + ${b + d}` : deg === 2 ? `${a}n<sup>2</sup> + ${b}n + ${d}` : `${a}n<sup>3</sup> + ${b}n + ${d}`;
          const f = n => deg === 1 ? a * n + b + d : deg === 2 ? a * n * n + b * n + d : a * n ** 3 + b * n + d;
          const g = n => n ** gDeg;
          const valid = (n0, c) => { if (gDeg === deg && c < a) return false; if (gDeg === deg && c === a) return false; for (let n = n0; n <= 20000; n++) if (f(n) > c * g(n)) return false; return true; };
          const cs = [1, a, a + 1, a + b + d, 1000, 4, 10, 2 * a];
          const ns = [1, 5, 10, 100];
          let pairs = []; const seen = new Set();
          while (pairs.length < 5) { const p = [R.pick(ns), R.pick(cs)]; if (!seen.has(p.join())) { seen.add(p.join()); pairs.push(p); } }
          const ghtml = gDeg === 1 ? 'n' : `n<sup>${gDeg}</sup>`;
          return { prompt: `<p><i>f(n) is O(g(n)) if there exist positive constants c and n₀ such that f(n) ≤ c·g(n) for all n ≥ n₀.</i></p><p>Select <b>all</b> pairs that can be used to show <b>${fhtml}</b> is <b>O(${ghtml})</b>.</p>`, parts: [{ type: 'multi', q: '', options: pairs.map(([n0, c]) => `n₀ = ${n0}, c = ${c}`), answer: pairs.map((p, i) => valid(...p) ? i : -1).filter(i => i >= 0) }], solution: `<p>${pairs.map(([n0, c]) => `n₀=${n0}, c=${c}: ${valid(n0, c) ? '<span class="good">works</span>' : `<span class="bad">fails</span>${gDeg === deg && c <= a ? ` (c ≤ leading coefficient ${a})` : (() => { for (let n = n0; n <= 20000; n++) if (f(n) > c * g(n)) return ` (at n = ${n}: f = ${f(n)} > ${c * g(n)})`; return ''; })()}`}`).join('<br>')}</p>` };
        }
      },
      {
        id: 'loops', title: 'Θ of nested loops', gen() {
          const o = R.pick(OUT), inn = R.pick(IN); const ans = inn[o.k];
          const body = R.pick(['Result = A[j] · Result', 'count = count + 1', 'Add A[j] to Result']);
          return { prompt: `<p>Give the tight bound on the running time.</p>${code(`Algorithm(A[1..n]):\n  Result = 0\n  ${o.c}\n    ${inn.c}\n      ${body}\n  return Result`)}`, parts: [mcPart('Running time is', T(ans), CL.map(T), 5)], solution: `<p>${inn.why[o.k]}${o.c.includes('third') ? ' (every third i only changes the constant: about n/3 outer iterations)' : ''}, which gives <b>${T(ans)}</b>.</p>` };
        }
      },
      {
        id: 'bestworst', title: 'Best- and worst-case Θ', gen() {
          const a = R.pick(BW);
          return { prompt: `${code(a.code)}${a.note ? `<p class="muted">${a.note}</p>` : ''}`, parts: [mcPart('Best-case running time:', T(a.best), CL.map(T), 4), mcPart('Worst-case running time:', T(a.worst), CL.map(T), 4)], solution: `<p><b>Best-case input:</b> ${a.bi}, so ${T(a.best)}.<br><b>Worst-case input:</b> ${a.wi}, so ${T(a.worst)}.</p>` };
        }
      },
      {
        id: 'bounds', title: 'Definitely true, definitely false, or could be either?', gen() {
          const g = R.int(2, 6); const fact = [R.pick(['B', 'W', 'W']), R.pick(['O', 'O', 'W', 'T']), g];
          const b = bounds([fact]);
          const stmts = []; const seen = new Set();
          while (stmts.length < 4) { const s = [R.pick(['B', 'W']), R.pick(['O', 'W', 'T']), Math.max(0, Math.min(7, g + R.int(-2, 2)))]; if (!seen.has(s.join())) { seen.add(s.join()); stmts.push(s); } }
          const lab = { T: 'Definitely true', F: 'Definitely false', '?': 'Could be true or false' };
          return { prompt: `<p>Suppose you know that <b>${stmt(fact)}</b>. For each statement, decide.</p>`, parts: stmts.map(s => mcFixed(`The ${word(s[0])} runtime is ${REL[s[1]]}(${BC[s[2]]}).`, ['Definitely true', 'Definitely false', 'Could be true or false'], ['T', 'F', '?'].indexOf(judge(b, s)), { inline: true, explain: lab[judge(b, s)] + '.' })), solution: `<p>From the fact: best-case is between Ω(${BC[b.B[0]]}) and ${b.B[1] > 50 ? 'anything' : `O(${BC[b.B[1]]})`}; worst-case is between Ω(${BC[b.W[0]]}) and ${b.W[1] > 50 ? 'anything' : `O(${BC[b.W[1]]})`}. (Remember best ≤ worst.) A statement is definitely true if it follows from these bounds, definitely false if it contradicts them, and could be either otherwise.</p>` };
        }
      },
      {
        id: 'exists', title: 'Can such an algorithm exist?', gen() {
          const want = R.chance(0.5); let f1, f2, b, ok;
          for (let t = 0; t < 100; t++) { f1 = ['W', R.pick(['O', 'W', 'T']), R.int(1, 6)]; f2 = ['B', R.pick(['O', 'W', 'T']), R.int(1, 6)]; b = bounds([f1, f2]); ok = b.B[0] <= b.B[1] && b.W[0] <= b.W[1] && b.B[0] <= b.W[1]; if (ok === want) break; }
          return { prompt: `<p>True or false: there is an algorithm whose <b>worst-case</b> runtime is ${REL[f1[1]]}(${BC[f1[2]]}) and whose <b>best-case</b> runtime is ${REL[f2[1]]}(${BC[f2[2]]}).</p>`, parts: [TF('', ok)], solution: `<p>${ok ? 'Consistent. Pick a best case and worst case that satisfy both bounds with best ≤ worst.' : 'Impossible: these force the best case to be asymptotically larger than the worst case (or give contradictory bounds).'}</p>` };
        }
      },
      {
        id: 'experiment', title: 'Read a timing experiment', gen() {
          const opts = [['n', n => n], ['n log n', n => n * Math.log2(n)], ['n<sup>2</sup>', n => n * n], ['n<sup>3</sup>', n => n ** 3]];
          const [lab, f] = R.pick(opts); const c = 1 / f(1000) * R.int(5, 40) / 10;
          const ns = [2000, 4000, 8000, 16000];
          const rows = ns.map(n => [n, c * f(n) * (1 + (Math.random() - 0.5) * 0.06)]);
          return { prompt: `<p>You time <code>do-stuff</code> (same runtime on all inputs of a given size):</p><table class="tbl"><tr><th>n</th><th>time (s)</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1].toPrecision(3)}</td></tr>`).join('')}</table>`, parts: [mcPart('Its running time is most likely', T(lab), opts.map(o => T(o[0])), 4)], solution: `<p>Ratios T(2n)/T(n): ${rows.slice(1).map((r, i) => (r[1] / rows[i][1]).toFixed(2)).join(', ')}. About 2 means linear, a bit over 2 means n log n, about 4 means n², about 8 means n³.</p>` };
        }
      },
    ],
  });
})();
