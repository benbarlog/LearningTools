/* UNIT 5 — Recursion & divide and conquer */
const DC = (() => {
  const np = d => d === 0 ? '1' : d === 1 ? 'n' : `n<sup>${d}</sup>`;
  const Th = s => `Θ(${s})`;
  const logba = (a, b) => Math.log(a) / Math.log(b);
  function closed(a, b, d) {
    const r = a - b ** d;
    if (r < 0) return { trend: 'decreasing', form: Th(np(d)), why: `a = ${a} < b<sup>d</sup> = ${b ** d}: level sums shrink geometrically, so the root dominates.` };
    if (r === 0) return { trend: 'same', form: Th(d === 0 ? 'log n' : np(d) + ' log n'), why: `a = ${a} = b<sup>d</sup> = ${b ** d}: every level costs the same ${np(d)}, times log<sub>${b}</sub> n levels.` };
    const e = logba(a, b); const ei = Math.abs(e - Math.round(e)) < 1e-9;
    return { trend: 'increasing', form: ei ? Th(np(Math.round(e))) : Th(`n<sup>log<sub>${b}</sub>${a}</sup> ≈ n<sup>${e.toFixed(2)}</sup>`), why: `a = ${a} > b<sup>d</sup> = ${b ** d}: level sums grow geometrically, so the leaves dominate: a<sup>log<sub>b</sub> n</sup> = n<sup>log<sub>${b}</sub> ${a}</sup> leaves.` };
  }
  const recStr = (a, b, d) => `T(n) = ${a === 1 ? '' : a}T(n/${b}) + ${Th(np(d))}`;
  /* ---------- generic binary-search drill ---------- */
  function drill(cfg) {
    // cfg: A (array, 1-indexed in display), l, r, mid(l,r), correct(l,r,m) -> key, apply(l,r,m,key) -> [l,r] | {done:value}, buttons:[[key,label]], doneCheck(l,r) -> value|undefined, explain(l,r,m,key), result(value)
    return {
      type: 'custom', q: cfg.q || '', mount(el, report) {
        let l = cfg.l, r = cfg.r, steps = 0, mistakes = 0, fin = false, last = '';
        const n = cfg.A.length;
        const draw = () => {
          const pre = cfg.doneCheck(l, r);
          const m = pre === undefined ? cfg.mid(l, r) : null;
          el.innerHTML = `<div class="arr big">${cfg.A.map((v, i) => { const ix = i + 1; const out = ix < l || ix > r; const marks = [ix === l ? 'ℓ' : '', ix === m ? 'm' : '', ix === r ? 'r' : ''].filter(Boolean).join(' '); return `<div class="cell ${out ? 'out' : ''} ${ix === m ? 'm' : ''}">${marks ? `<span class="mk">${marks}</span>` : ''}${v}<span class="ix">${ix}</span></div>`; }).join('')}</div>
            <p class="small">ℓ = ${l}, r = ${r}${m != null ? `, m = ${cfg.midText ? cfg.midText(l, r) : ''}${m}` : ''} · steps: ${steps} · mistakes: ${mistakes}</p>
            ${last ? `<div class="explain">${last}</div>` : ''}
            <div class="opts btns" style="margin-top:8px"></div>`;
          if (pre !== undefined) { fin = true; el.querySelector('.btns').remove(); report(mistakes === 0, cfg.result(pre, steps) + (mistakes ? ` (${mistakes} wrong decision${mistakes > 1 ? 's' : ''})` : '')); return; }
          cfg.buttons.forEach(([key, label], i) => {
            const b = h(`<button class="opt"><span class="key">${i + 1}</span><span>${label}</span></button>`);
            b.onclick = () => choose(key, m);
            el.querySelector('.btns').append(b);
          });
        };
        const choose = (key, m) => {
          if (fin) return;
          const right = cfg.correct(l, r, m);
          steps++;
          if (key !== right) { mistakes++; last = `<span class="bad">✗</span> ${cfg.explain(l, r, m, right)}. The correct move was applied.`; }
          else last = `<span class="good">✓</span> ${cfg.explain(l, r, m, right)}.`;
          const res = cfg.apply(l, r, m, right);
          if (res && res.done !== undefined) { fin = true; draw2(res.done); return; }
          [l, r] = res; draw();
        };
        const draw2 = val => { el.innerHTML += ''; const keep = last; last = keep; el.querySelector('.btns') && el.querySelector('.btns').remove(); el.insertAdjacentHTML('beforeend', `<div class="explain">${keep}</div>`); report(mistakes === 0, cfg.result(val, steps) + (mistakes ? ` (${mistakes} wrong decision${mistakes > 1 ? 's' : ''})` : '')); };
        draw();
        return {
          reveal() { while (!fin) { const pre = cfg.doneCheck(l, r); if (pre !== undefined) break; const m = cfg.mid(l, r); const res = cfg.apply(l, r, m, cfg.correct(l, r, m)); steps++; if (res && res.done !== undefined) { fin = true; el.insertAdjacentHTML('beforeend', `<p>${cfg.result(res.done, steps)}</p>`); return; } [l, r] = res; } fin = true; const pre = cfg.doneCheck(l, r); el.insertAdjacentHTML('beforeend', `<p>${cfg.result(pre, steps)}</p>`); },
          key(k) { const b = el.querySelectorAll('.btns .opt')[k]; b && b.click(); },
        };
      }
    };
  }
  const sortedDistinct = (n, lo = 1, hi = 99) => R.distinct(n, lo, hi).sort((a, b) => a - b);
  const VARIANTS = {
    search() {
      const n = R.int(12, 20), A = sortedDistinct(n); const present = R.chance(0.7); let t;
      if (present) t = R.pick(A); else { do { t = R.int(1, 99); } while (A.includes(t)); }
      return {
        title: 'Binary search', desc: `Find target <b>t = ${t}</b> (return its index, or −1).`, A, l: 1, r: n,
        mid: (l, r) => Math.floor((l + r) / 2), midText: () => '⌊(ℓ+r)/2⌋ = ',
        doneCheck: (l, r) => l > r ? -1 : undefined,
        correct: (l, r, m) => A[m - 1] > t ? 'L' : A[m - 1] < t ? 'R' : 'F',
        apply: (l, r, m, k) => k === 'L' ? [l, m - 1] : k === 'R' ? [m + 1, r] : { done: m },
        buttons: [['L', 'A[m] > t: go left (r = m − 1)'], ['R', 'A[m] < t: go right (ℓ = m + 1)'], ['F', 'A[m] = t: return m']],
        explain: (l, r, m, k) => `A[${m}] = ${A[m - 1]} ${k === 'L' ? '>' : k === 'R' ? '<' : '='} ${t}`,
        result: (v, s) => v < 0 ? `ℓ > r, so t is absent: return −1 after ${s} steps.` : `Found at index ${v} after ${s} steps.`,
      };
    },
    rotated() {
      const n = R.int(10, 18), S = sortedDistinct(n), k = R.int(1, n - 1);
      const A = [...S.slice(n - k), ...S.slice(0, n - k)];
      return {
        title: 'Rotated sorted array: find k', desc: 'A[1..k] and A[k+1..n] are each increasing and A[n] &lt; A[1]. Find <b>k</b>, the end of the first run (the index of the maximum).', A, l: 1, r: n - 1,
        mid: (l, r) => Math.ceil((l + r) / 2), midText: () => '⌈(ℓ+r)/2⌉ = ',
        doneCheck: (l, r) => l === r ? l : undefined,
        correct: (l, r, m) => A[m - 1] > A[n - 1] ? 'R' : 'L',
        apply: (l, r, m, key) => key === 'R' ? [m, r] : [l, m - 1],
        buttons: [['R', 'A[m] > A[n]: m is in the first run, so k ≥ m (ℓ = m)'], ['L', 'A[m] < A[n]: m is in the second run, so k < m (r = m − 1)']],
        explain: (l, r, m, key) => `A[${m}] = ${A[m - 1]} ${key === 'R' ? '>' : '<'} A[n] = ${A[n - 1]}`,
        result: (v, s) => `k = ${v} (A[${v}] = ${A[v - 1]} is the maximum), found in ${s} steps.`,
      };
    },
    peak() {
      const n = R.int(10, 18), p = R.int(1, n); const vals = R.distinct(n, 1, 99).sort((a, b) => a - b);
      const top = vals[n - 1], rest = R.shuffle(vals.slice(0, n - 1));
      const left = rest.slice(0, p - 1).sort((a, b) => a - b), right = rest.slice(p - 1).sort((a, b) => b - a);
      const A = [...left, top, ...right];
      return {
        title: 'Unimodal array: find the peak', desc: 'A strictly increases up to index i*, then strictly decreases. Find <b>i*</b>.', A, l: 1, r: n,
        mid: (l, r) => Math.floor((l + r) / 2), midText: () => '⌊(ℓ+r)/2⌋ = ',
        doneCheck: (l, r) => l === r ? l : undefined,
        correct: (l, r, m) => A[m - 1] < A[m] ? 'R' : 'L',
        apply: (l, r, m, key) => key === 'R' ? [m + 1, r] : [l, m],
        buttons: [['R', 'A[m] < A[m+1]: still climbing, so the peak is right of m (ℓ = m + 1)'], ['L', 'A[m] > A[m+1]: descending, so the peak is at m or left of it (r = m)']],
        explain: (l, r, m, key) => `A[${m}] = ${A[m - 1]} ${key === 'R' ? '<' : '>'} A[${m + 1}] = ${A[m]}`,
        result: (v, s) => `i* = ${v} (A[${v}] = ${A[v - 1]}), found in ${s} steps.`,
      };
    },
    evenpair() {
      const n = R.int(10, 18), ist = R.int(1, n - 1);
      const p0 = (ist - 1) % 2 === 0 ? 0 : 1; // parity at index 1 (0 = even) so that index ist is even
      const par = range(1, n + 1).map(i => i <= ist ? (p0 + i - 1) % 2 : (i - ist - 1) % 2);
      const A = par.map(q => { let v; do { v = R.int(1, 99); } while (v % 2 !== q); return v; });
      const fits = m => A[m - 1] % 2 === (p0 + m - 1) % 2;
      return {
        title: 'Alternating parity: find the even pair (HW6)', desc: 'A alternates even/odd except at one spot where two evens are adjacent. Find i with A[i], A[i+1] both even. (Pattern from A[1]: index m “fits” if its parity is what the alternation starting at A[1] predicts.)', A, l: 1, r: n - 1,
        mid: (l, r) => Math.ceil((l + r) / 2), midText: () => '⌈(ℓ+r)/2⌉ = ',
        doneCheck: (l, r) => l === r ? l : undefined,
        correct: (l, r, m) => fits(m) ? 'R' : 'L',
        apply: (l, r, m, key) => key === 'R' ? [m, r] : [l, m - 1],
        buttons: [['R', 'A[m] fits the pattern from A[1], so the break is at m or later (ℓ = m)'], ['L', 'A[m] breaks the pattern, so the pair starts before m (r = m − 1)']],
        explain: (l, r, m, key) => `A[1] = ${A[0]} is ${A[0] % 2 ? 'odd' : 'even'}, so position ${m} should be ${(p0 + m - 1) % 2 ? 'odd' : 'even'}; A[${m}] = ${A[m - 1]} is ${A[m - 1] % 2 ? 'odd' : 'even'}`,
        result: (v, s) => `i = ${v}: A[${v}] = ${A[v - 1]} and A[${v + 1}] = ${A[v]} are both even. Found in ${s} steps.`,
      };
    },
  };
  function medianDrill(n) {
    const vals = R.distinct(2 * n, 1, 99); const sh = R.shuffle(vals);
    const A = sh.slice(0, n).sort((a, b) => a - b), B = sh.slice(n).sort((a, b) => a - b);
    const truth = vals.slice().sort((a, b) => a - b)[n - 1];
    return {
      type: 'custom', q: '', mount(el, report) {
        let a = 0, b = 0, m = n, queries = 0, mistakes = 0, last = '', fin = false;
        const draw = () => {
          const k = m / 2;
          const row = (X, lo, nm) => `<div class="arr">${X.map((v, i) => `<div class="cell ${i < lo || i >= lo + m ? 'out' : ''} ${m > 1 && i === lo + k - 1 ? 'm' : ''}">${v}<span class="ix">${i + 1}</span></div>`).join('')}</div>`;
          el.innerHTML = `<p><b>D₁</b> (sorted)</p>${row(A, a)}<p><b>D₂</b> (sorted)</p>${row(B, b)}<p class="small">Active length m = ${m} · queries used: ${queries} · mistakes: ${mistakes}</p>${last ? `<div class="explain">${last}</div>` : ''}<div class="opts btns"></div>`;
          if (m === 1) { const ans = Math.min(A[a], B[b]); queries += 2; fin = true; el.querySelector('.btns').remove(); el.insertAdjacentHTML('beforeend', `<p>Base case: query both remaining elements; the median is the smaller, <b>${ans}</b>. Total queries: ${queries} = O(log n).</p>`); report(mistakes === 0, `Median = ${ans}${ans === truth ? '' : ' (?)'}`); return; }
          const qa = A[a + k - 1], qb = B[b + k - 1];
          el.querySelector('.btns').insertAdjacentHTML('beforebegin', `<p>Query the lower medians of the active ranges: D₁ gives <b>${qa}</b>, D₂ gives <b>${qb}</b>.</p>`);
          [['AU', 'Keep the upper half of D₁ and the lower half of D₂'], ['AL', 'Keep the lower half of D₁ and the upper half of D₂']].forEach(([key, lab], i) => {
            const btn = h(`<button class="opt"><span class="key">${i + 1}</span><span>${lab}</span></button>`);
            btn.onclick = () => { const right = qa < qb ? 'AU' : 'AL'; queries += 2; if (key !== right) { mistakes++; last = `<span class="bad">✗</span> `; } else last = `<span class="good">✓</span> `; last += `${qa} ${qa < qb ? '<' : '>'} ${qb}: the ${k} elements below the smaller lower-median are all below the overall median, and the ${k} above the larger one are all above it. Discard both. That removes equal numbers below and above, so the median is unchanged.`; if (right === 'AU') { a += k; } else { b += k; } m = k; draw(); };
            el.querySelector('.btns').append(btn);
          });
        };
        draw();
        return { reveal() { while (m > 1) { const k = m / 2; if (A[a + k - 1] < B[b + k - 1]) a += k; else b += k; m = k; } fin = true; el.insertAdjacentHTML('beforeend', `<p>Median = ${Math.min(A[a], B[b])}</p>`); }, key(k) { const x = el.querySelectorAll('.btns .opt')[k]; x && x.click(); } };
      }
    };
  }
  /* pancake game */
  function pancakeGame(n, onDone) {
    return {
      type: 'custom', q: '', mount(el, report) {
        let S = R.perm(n).map(x => x + 1); while (S.every((v, i) => v === i + 1)) S = R.perm(n).map(x => x + 1);
        let flips = 0, fin = false;
        const limit = 2 * n - 3;
        const draw = () => {
          el.innerHTML = `<p class="small">Click a pancake to flip it and everything above it. Top of the stack is at the top. Flips: <b>${flips}</b> (recursive strategy needs at most 2n − 3 = ${limit}).</p><div class="pancakes">${S.map((v, i) => `<div class="pancake" data-i="${i}" style="width:${40 + v * 26}px">${v}</div>`).join('')}</div>`;
          $$('.pancake', el).forEach(p => p.onclick = () => { if (fin) return; const k = +p.dataset.i + 1; S = [...S.slice(0, k).reverse(), ...S.slice(k)]; flips++; draw(); check(); });
        };
        const check = () => { if (S.every((v, i) => v === i + 1)) { fin = true; report(flips <= limit, `Sorted in ${flips} flips${flips <= limit ? '' : ` (more than ${limit}; use the strategy: flip the largest unsorted pancake to the top, then flip it down into place)`}.`); } };
        draw();
        return { reveal() { fin = true; el.insertAdjacentHTML('beforeend', `<p>Strategy: for size = n down to 2, flip the largest unsorted pancake to the top (1 flip), then flip the top <i>size</i> pancakes to send it to the bottom of the unsorted part (1 flip).</p>`); } };
      }
    };
  }
  return { closed, recStr, np, Th, drill, VARIANTS, medianDrill, pancakeGame };
})();

(() => {
  const { closed, recStr, np, Th } = DC;
  const EQ = [[2, 2, 1], [4, 2, 2], [3, 3, 1], [8, 2, 3], [9, 3, 2], [4, 4, 1], [1, 2, 0], [1, 3, 0], [2, 4, 0.5]].filter(x => Number.isInteger(x[2]));
  const randABD = () => R.chance(0.3) ? R.pick(EQ) : [R.int(1, 9), R.int(2, 5), R.int(0, 3)];
  const levelWork = (a, b, d) => d === 0 ? `${a}<sup>ℓ</sup>` : `${a}<sup>ℓ</sup> · (n/${b}<sup>ℓ</sup>)${d === 1 ? '' : `<sup>${d}</sup>`}`;
  const CONCEPTS = [
    ['Mergesort’s recurrence and running time are', 'T(n) = 2T(n/2) + Θ(n), so Θ(n log n)', ['T(n) = T(n/2) + Θ(n), so Θ(n)', 'T(n) = 2T(n/2) + Θ(1), so Θ(n)', 'T(n) = 2T(n − 1) + Θ(n), so Θ(2ⁿ)']],
    ['The recursive case of Mergesort(A[1..n]) is', 'L = Mergesort(A[1..n/2]); R = Mergesort(A[n/2+1..n]); return Merge(L, R)', ['return Merge(Mergesort(A[1..n−1]), A[n])', 'L = Mergesort(A[1..n/2]); return Merge(L, A[n/2+1..n])', 'Merge(A[1..n/2], A[n/2+1..n]); return A']],
    ['In the worst case, binary search on n elements runs its while loop', 'Θ(log n) times', ['Θ(n) times', 'Θ(√n) times', 'Θ(1) times']],
    ['Grade-school multiplication of an m-digit by an n-digit number takes', 'Θ(mn)', ['Θ(m + n)', 'Θ(max(m,n) log n)', 'Θ(m<sup>n</sup>)']],
    ['The number of digits of a positive integer x is', '⌊log₁₀ x⌋ + 1', ['⌈log₂ x⌉', 'x / 10', '√x']],
    ['Kolmogorov conjectured that n-digit multiplication needs Ω(n²) time. The truth:', 'He was wrong: Karatsuba multiplies in Θ(n<sup>log₂3</sup>) ≈ Θ(n<sup>1.585</sup>)', ['He was right: Θ(n²) is optimal', 'Nobody knows either way', 'Multiplication is Θ(n)']],
    ['Split-multiply with 4 recursive half-size products has running time', 'Θ(n²): T(n) = 4T(n/2) + Θ(n)', ['Θ(n log n)', 'Θ(n<sup>log₂3</sup>)', 'Θ(n)']],
    ['Karatsuba computes (a + b)(c + d) − ac − bd to get ad + bc, using', '3 recursive products: T(n) = 3T(n/2) + Θ(n) = Θ(n<sup>log₂ 3</sup>)', ['2 recursive products: Θ(n log n)', '4 recursive products: Θ(n²)', '3 recursive products: Θ(n log n)']],
    ['PancakeSort’s recursive step (put the largest at the bottom, recurse on the top n − 1) uses', '2 flips, so T(n) = T(n − 1) + Θ(n) = Θ(n²) time and ≤ 2n − 3 flips', ['1 flip, so T(n) = T(n − 1) + 1', '2 flips, so T(n) = 2T(n/2) + 2', 'n flips, so T(n) = T(n − 1) + n²']],
    ['Finding the median of two sorted n-element databases by comparing their medians uses', 'O(log n) queries: T(n) = T(n/2) + O(1)', ['O(n) queries: T(n) = 2T(n/2) + O(1)', 'O(1) queries', 'O(n log n) queries']],
    ['Alg(A) recurses on the array of values at odd indices of A. Its recurrence is', 'T(n) = T(n/2) + Θ(n) (building the half-size array costs Θ(n))', ['T(n) = 2T(n/2) + Θ(1)', 'T(n) = T(n − 2) + Θ(1)', 'T(n) = T(n/2) + Θ(1)']],
    ['A recursion tree with branching factor a and subproblem size n/b has how many leaves?', 'a<sup>log_b n</sup> = n<sup>log_b a</sup>', ['n', 'b<sup>log_a n</sup>', 'a·b']],
    ['A naive recursive Fibonacci fibo(n) = fibo(n−1) + fibo(n−2) runs in', 'exponential time, Θ(φⁿ) ≈ Θ(1.618ⁿ)', ['Θ(n) time', 'Θ(n²) time', 'Θ(n log n) time']],
  ];
  const SUBTR = [
    { code: `f(n):\n  if n ≤ 1: return 1\n  for i = 1 to n: count = count + 1\n  return f(n − 1)`, rec: 'T(n) = T(n − 1) + Θ(n)', sol: Th('n<sup>2</sup>'), why: 'n + (n−1) + ⋯ + 1' },
    { code: `fibo(n):\n  if n ≤ 1: return n\n  return fibo(n − 1) + fibo(n − 2)`, rec: 'T(n) = T(n − 1) + T(n − 2) + Θ(1)', sol: Th('φ<sup>n</sup>') + ' ≈ exponential', why: 'the recursion tree has about φⁿ nodes' },
    { code: `g(n):\n  if n ≤ 1: return 1\n  return g(n − 1) + g(n − 1)`, rec: 'T(n) = 2T(n − 1) + Θ(1)', sol: Th('2<sup>n</sup>'), why: 'a full binary tree of depth n' },
    { code: `h(n):\n  if n ≤ 1: return 0\n  return 1 + h(⌊n/2⌋)`, rec: 'T(n) = T(n/2) + Θ(1)', sol: Th('log n'), why: 'log₂ n halvings' },
    { code: `Alg(A[1..n]):\n  if n = 1: return A\n  return Alg(array of the values at odd indices of A)`, rec: 'T(n) = T(n/2) + Θ(n)', sol: Th('n'), why: 'n + n/2 + n/4 + ⋯ < 2n (root dominates)' },
    { code: `hi(n×n array A):\n  if n = 1: return sum(A)\n  split A into quadrants A₁ A₂ / A₃ A₄\n  X₁ = hi(A₁ + A₄)      (matrix addition)\n  X₂ = hi(A₂ + A₃)\n  return X₁ + X₂`, rec: 'T(n) = 2T(n/2) + Θ(n<sup>2</sup>)', sol: Th('n<sup>2</sup>'), why: 'adding (n/2)×(n/2) matrices is Θ(n²) and the root dominates since 2 < 2²' },
    { code: `k(n):\n  if n ≤ 1: return 1\n  for i = 1 to n:\n    for j = 1 to n: s = s + 1\n  return k(n − 1)`, rec: 'T(n) = T(n − 1) + Θ(n<sup>2</sup>)', sol: Th('n<sup>3</sup>'), why: 'Σ i² = Θ(n³)' },
  ];
  const SUBTR_RECS = SUBTR.map(s => s.rec).concat(['T(n) = 2T(n/2) + Θ(n)', 'T(n) = T(n − 1) + Θ(1)', 'T(n) = 4T(n/2) + Θ(n<sup>2</sup>)']);
  const SOLS = [Th('1'), Th('log n'), Th('n'), Th('n log n'), Th('n<sup>2</sup>'), Th('n<sup>3</sup>'), Th('2<sup>n</sup>'), Th('φ<sup>n</sup>') + ' ≈ exponential'];

  function treeSVG(a, b, d) {
    const W = 640, levels = 3, H = 150; let s = `<svg viewBox="0 0 ${W} ${H}" class="graph" width="${W}">`;
    const pos = [];
    for (let l = 0; l < levels; l++) {
      const cnt = a ** l, shown = Math.min(cnt, 27); pos[l] = [];
      for (let i = 0; i < shown; i++) pos[l].push([(i + 0.5) * W / shown, 22 + l * 55]);
      if (l > 0) pos[l].forEach((p, i) => { const par = pos[l - 1][Math.min(Math.floor(i / a), pos[l - 1].length - 1)]; s += `<line class="edge" x1="${par[0]}" y1="${par[1] + 10}" x2="${p[0]}" y2="${p[1] - 10}"/>`; });
      const lab = l === 0 ? 'n' : `n/${b ** l}`;
      pos[l].forEach(p => s += `<g class="node"><rect x="${p[0] - 18}" y="${p[1] - 10}" width="36" height="20" rx="5" style="fill:var(--node);stroke:var(--node-stroke)"/><text x="${p[0]}" y="${p[1]}" style="font-size:10px;font-weight:600">${shown > 14 ? '' : lab}</text></g>`);
      if (cnt > shown) s += `<text x="${W - 30}" y="${22 + l * 55 + 18}" style="fill:var(--muted);font-size:11px">(${cnt} nodes)</text>`;
    }
    return s + '</svg>';
  }

  defUnit({
    id: 'dc', num: 5, exam: 1, title: 'Recursion & divide and conquer', sub: 'Recurrences from code, recursion trees, binary-search variants, multiplication, mergesort',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Write the recurrence for this (meaningless) algorithm. (2) Recursion tree for T(n) = aT(n/b) + f(n): the first three levels, work per level as a function of ℓ, increasing/decreasing/same, number of levels, closed form. (3) Binary-search variants in O(log n): rotated array, unimodal peak, even-pair, insertion point, median of two databases. (4) Split-multiply: base case, splitting digits, runtime. (5) Mergesort pseudocode. (6) PancakeSort.</div>
<h2>Recurrence from code</h2>
<p><b>T(n) = (number of recursive calls) × T(size of each call) + (non-recursive work)</b>. Count every call even if two calls are on the same piece. Splitting into thirds gives n/3. The non-recursive work is the loops outside the calls (a double loop over n is Θ(n²)). For the n×n-array quadrant problem, n is the side length, so a quadrant is n/2 and adding two quadrants is Θ(n²).</p>
<h2>Recursion tree for T(n) = a·T(n/b) + n<sup>d</sup></h2>
<table><tr><th>Level ℓ</th><td>a<sup>ℓ</sup> nodes, each of size n/b<sup>ℓ</sup></td></tr><tr><th>Work at level ℓ</th><td>a<sup>ℓ</sup>·(n/b<sup>ℓ</sup>)<sup>d</sup> = n<sup>d</sup>·(a/b<sup>d</sup>)<sup>ℓ</sup></td></tr><tr><th>Levels</th><td>log<sub>b</sub> n (+1 counting the root)</td></tr><tr><th>Leaves</th><td>a<sup>log<sub>b</sub> n</sup> = n<sup>log<sub>b</sub> a</sup></td></tr></table>
<div class="box good"><b>Compare a with b<sup>d</sup></b> (the ratio between consecutive levels):<br>• a &lt; b<sup>d</sup>: decreasing, root dominates → Θ(n<sup>d</sup>)<br>• a = b<sup>d</sup>: same every level → Θ(n<sup>d</sup> log n)<br>• a &gt; b<sup>d</sup>: increasing, leaves dominate → Θ(n<sup>log<sub>b</sub> a</sup>)<br>Example: T(n)=3T(n/4)+n: 3 &lt; 4 so Θ(n). T(n)=2T(n/3)+n³: 2 &lt; 27 so Θ(n³). T(n)=4T(n/3)+n: 4 &gt; 3 so Θ(n<sup>log₃4</sup>) ≈ Θ(n<sup>1.26</sup>).</div>
<h2>Subtract-and-conquer</h2>
<p>T(n)=T(n−1)+Θ(1) → Θ(n) · T(n)=T(n−1)+Θ(n) → Θ(n²) · T(n)=2T(n−1)+Θ(1) → Θ(2ⁿ) · T(n)=T(n−1)+T(n−2)+Θ(1) → exponential (Fibonacci).</p>
<h2>Binary-search design pattern</h2>
<p>Keep an <b>invariant</b>: “the answer is in A[ℓ..r]”. Look at the middle and use one O(1) comparison to discard half while keeping the invariant. That gives T(n) = T(n/2) + O(1) = O(log n).</p>
<table><tr><th>Problem</th><th>Test at m</th><th>Move</th></tr>
<tr><td>Rotated array: find k</td><td>A[m] &gt; A[n]?</td><td>yes → m is in the first run, so k ≥ m; no → k &lt; m</td></tr>
<tr><td>Unimodal peak</td><td>A[m] &lt; A[m+1]?</td><td>yes → peak &gt; m; no → peak ≤ m</td></tr>
<tr><td>Even pair (HW6)</td><td>does A[m]'s parity match the alternation from A[1]?</td><td>yes → break at or after m; no → break before m</td></tr>
<tr><td>Median of two sorted DBs (HW5)</td><td>compare the lower medians a<sub>k</sub>, b<sub>k</sub></td><td>discard the lower half of the smaller side and the upper half of the larger side (equal amounts on each side of the median). Pass indices, not arrays.</td></tr></table>
<h2>Multiplication</h2>
<p>x = 10<sup>n/2</sup>a + b, y = 10<sup>n/2</sup>c + d, so xy = 10<sup>n</sup>ac + 10<sup>n/2</sup>(ad + bc) + bd. With 4 recursive products, T(n) = 4T(n/2) + Θ(n) = Θ(n²): no gain. <b>Karatsuba</b> computes ad + bc = (a+b)(c+d) − ac − bd, needing only 3 products: Θ(n<sup>log₂3</sup>) ≈ n<sup>1.585</sup>. That disproved Kolmogorov's conjecture. The base case (n = 1) returns x·y directly.</p>
<h2>PancakeSort (HW4)</h2>
<p>Flip the largest pancake to the top (flip at its position), then flip the whole stack (flip n) so it lands at the bottom. Recurse on the top n − 1. That's 2 flips per level, ≤ 2n − 3 flips total, and T(n) = T(n−1) + Θ(n) = Θ(n²) time if finding the max is a linear scan.</p>`,
    explore: [
      {
        title: 'Recursion-tree lab: T(n) = a·T(n/b) + n^d', desc: 'Move the sliders. The bar chart shows the total work on each level. Watch it flip between shrinking (root dominates), flat, and growing (leaves dominate) as a crosses b^d.',
        mount(el) {
          el.innerHTML = `<div class="controls">${slider('a', 1, 9, 3)}${slider('b', 2, 5, 4)}${slider('d', 0, 3, 1)}</div><div class="tree"></div><div class="bars"></div><div class="barlabels"></div><div class="out"></div>`;
          const v = { a: 3, b: 4, d: 1 }; const labs = $$('label', el);
          ['a', 'b', 'd'].forEach((k, i) => bindSlider(labs[i], x => { v[k] = x; upd(); }));
          const upd = () => {
            const { a, b, d } = v; const L = 6, n = b ** L;
            const works = range(L + 1).map(l => a ** l * (n / b ** l) ** d);
            const mx = Math.max(...works);
            $('.tree', el).innerHTML = treeSVG(a, b, d);
            $('.bars', el).innerHTML = works.map(w => `<div class="bar" style="height:${Math.max(2, 100 * w / mx)}%"><span>${w >= 1e6 ? w.toExponential(1) : Math.round(w)}</span></div>`).join('');
            $('.barlabels', el).innerHTML = works.map((w, l) => `<div>ℓ=${l}</div>`).join('');
            const c = closed(a, b, d);
            $('.out', el).innerHTML = `<p style="margin-top:14px"><b>${recStr(a, b, d)}</b> with n = ${b}<sup>${L}</sup> = ${n}. Level ℓ work = ${levelWork(a, b, d)} = n<sup>${d}</sup>·(${a}/${b ** d})<sup>ℓ</sup>.</p><p>Trend: <b>${c.trend}</b>. ${c.why} → <b>T(n) = ${c.form}</b></p>`;
          };
          upd();
        }
      },
      {
        title: 'Binary-search variants: step through by hand', desc: 'Pick a variant, then make each decision. Wrong choices are corrected and explained, so you can feel the invariant at work.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="v"><option value="search">Plain binary search</option><option value="rotated">Rotated array (Exam 1)</option><option value="peak">Unimodal peak (practice exam)</option><option value="evenpair">Even pair (HW6)</option></select><button class="btn sm primary go">🎲 New array</button></div><div class="desc2"></div><div class="body"></div><div class="fb"></div>`;
          const go = () => { const v = DC.VARIANTS[$('.v', el).value](); $('.desc2', el).innerHTML = `<p>${v.desc}</p>`; $('.fb', el).innerHTML = ''; DC.drill(v).mount($('.body', el), (ok, msg) => { $('.fb', el).innerHTML = `<p class="${ok ? 'good' : 'bad'}">${msg}</p>`; }); };
          $('.go', el).onclick = go; $('.v', el).onchange = go; go();
        }
      },
      {
        title: 'Median of two sorted databases (HW5)', desc: 'Each step queries one element from each database and halves the active ranges. Total queries are O(log n).',
        mount(el) { el.innerHTML = `<div class="controls"><select class="n"><option>4</option><option selected>8</option><option>16</option></select><button class="btn sm primary go">🎲 New databases</button></div><div class="body"></div><div class="fb"></div>`; const go = () => { $('.fb', el).innerHTML = ''; DC.medianDrill(+$('.n', el).value).mount($('.body', el), (ok, msg) => $('.fb', el).innerHTML = `<p class="${ok ? 'good' : 'bad'}">${msg}</p>`); }; $('.go', el).onclick = go; go(); }
      },
      {
        title: 'Pancake flipping (HW4)', desc: 'Sort the stack (smallest on top) using only prefix flips. Try the recursive strategy: largest to the top, then to the bottom.',
        mount(el) { el.innerHTML = `<div class="controls"><select class="n"><option>4</option><option selected>5</option><option>6</option><option>7</option></select><button class="btn sm primary go">🎲 New stack</button></div><div class="body"></div><div class="fb"></div>`; const go = () => { $('.fb', el).innerHTML = ''; DC.pancakeGame(+$('.n', el).value).mount($('.body', el), (ok, msg) => $('.fb', el).innerHTML = `<p class="${ok ? 'good' : 'bad'}">${msg}</p>`); }; $('.go', el).onclick = go; go(); }
      },
    ],
    practice: [
      {
        id: 'rtree', title: 'Recursion tree: level work, levels, trend, closed form', gen() {
          const [a, b, d] = randABD(); const c = closed(a, b, d);
          const lw = levelWork(a, b, d);
          const lwD = [levelWork(b, a, d), `${a}<sup>ℓ</sup> + (n/${b}<sup>ℓ</sup>)${d > 1 ? `<sup>${d}</sup>` : ''}`, `ℓ · ${np(d)} / ${a}`, d !== 1 ? `${a}<sup>ℓ</sup> · n/${b}<sup>ℓ</sup>` : `${a}<sup>ℓ</sup> · (n/${b}<sup>ℓ</sup>)<sup>2</sup>`, `${a} · (n/${b}<sup>ℓ</sup>)${d > 1 ? `<sup>${d}</sup>` : ''}`];
          const lev = `log<sub>${b}</sub> n`;
          const levD = [`log<sub>${a}</sub> n`, `n/${b}`, 'log<sub>2</sub> n', `${b} log n`, 'n', `log<sub>${b + 1}</sub> n`].filter(x => x !== lev && !(a === 1 && x === 'log<sub>1</sub> n'));
          const forms = [Th(np(d)), Th(d === 0 ? 'log n' : np(d) + ' log n'), Th(np(d + 1)), Th(`${a}<sup>n</sup>`), Th('n log n'), Th('n')];
          if (c.trend !== 'increasing' && a > 1) forms.push(Th(`n<sup>log<sub>${b}</sub>${a}</sup>`));
          return {
            prompt: `<p>Consider the recurrence <b>${recStr(a, b, d).replace('Θ(1)', '1').replace(/Θ\((.*)\)$/, '$1')}</b>, T(1) = 1.</p>`,
            parts: [mcPart('Work at level ℓ (total over the level):', lw, lwD), mcPart('Number of levels (depth):', lev, levD), mcFixed('The work per level is', ['increasing (leaves dominate)', 'decreasing (root dominates)', 'the same at every level'], ['increasing', 'decreasing', 'same'].indexOf(c.trend)), mcPart('Closed form:', c.form, forms.filter(f => f !== c.form))],
            solution: `<p>Level ℓ has ${a}<sup>ℓ</sup> subproblems of size n/${b}<sup>ℓ</sup>, each doing (n/${b}<sup>ℓ</sup>)<sup>${d}</sup> work, so the level total is ${lw}. ${c.why} So T(n) = ${c.form}.</p>`
          };
        }
      },
      {
        id: 'code2rec', title: 'Write the recurrence for this algorithm', gen() {
          if (R.chance(0.45)) {
            const t = R.pick(SUBTR);
            return { prompt: code(t.code), parts: [mcPart('Recurrence for the running time:', t.rec, SUBTR_RECS), mcPart('Which solves to', t.sol, SOLS)], solution: `<p>${t.rec}: ${t.why}, so ${t.sol}.</p>` };
          }
          const b = R.int(2, 4), k = R.int(1, 4), d = R.int(1, 2);
          const pieces = b === 2 ? 'Let A₁, A₂ be the first half and second half of A' : b === 3 ? 'Let A₁, A₂, A₃ be the first, middle, and last thirds of A' : 'Let A₁, …, A₄ be the four quarters of A';
          const calls = range(k).map(i => `  X${i + 1} = wut(A${'₁₂₃₄'[Math.min(i, b - 1)]})`).join('\n');
          const work = d === 1 ? `  let C be a new array of length n\n  for i = 1 to n:\n    C[i] = X1[1] + i` : `  let C be a new array of length n\n  for i = 1 to n:\n    for j = 1 to n:\n      C[i mod j] = X1[1] + X${k}[1]`;
          const src = `wut(integer array A of length n):\n  if n ≤ 1: return A\n  ${pieces}\n${calls}\n${work}\n  return C`;
          const corr = recStr(k, b, d);
          const dis = [recStr(b, b, d), recStr(k, b + 1, d), recStr(k, b, d === 1 ? 2 : 1), recStr(k, b, 0), `T(n) = ${k}T(n − ${b}) + Θ(${np(d)})`, recStr(1, b, d)];
          const c = closed(k, b, d);
          const sols = [Th('n'), Th('n log n'), Th('n<sup>2</sup>'), Th('n<sup>2</sup> log n'), Th('n<sup>3</sup>'), Th('log n')];
          if (c.trend !== 'increasing' && k > 1) sols.push(Th(`n<sup>log<sub>${b}</sub>${k}</sup>`));
          return { prompt: code(src), parts: [mcPart('Recurrence:', corr, dis), mcPart('Solution:', c.form, sols.filter(f => f !== c.form))], solution: `<p>${k} recursive call${k > 1 ? 's' : ''} on pieces of size n/${b}; the ${d === 1 ? 'single loop' : 'double loop'} costs Θ(${np(d)}). So ${corr}. ${c.why}</p>` };
        }
      },
      { id: 'bs', title: 'Binary search: trace the decisions', gen() { const v = DC.VARIANTS.search(); return { prompt: `<p>${v.desc}</p>`, parts: [DC.drill(v)] }; } },
      { id: 'rot', title: 'Rotated array: find k in O(log n)', gen() { const v = DC.VARIANTS.rotated(); return { prompt: `<p>${v.desc}</p>`, parts: [DC.drill(v)], solution: '<p>Invariant: k ∈ [ℓ, r]. Since every element of the first run is greater than A[n] and every element of the second run is at most A[n], one comparison with A[n] tells you which run m is in. That gives T(n) = T(n/2) + O(1) = O(log n).</p>' }; } },
      { id: 'peak', title: 'Unimodal array: find the peak in O(log n)', gen() { const v = DC.VARIANTS.peak(); return { prompt: `<p>${v.desc}</p>`, parts: [DC.drill(v)], solution: '<p>Compare A[m] with A[m+1]. If increasing, the peak is strictly to the right; otherwise it is at m or to the left. One recursive call on half the array gives O(log n).</p>' }; } },
      { id: 'even', title: 'Even pair (HW6): find it in O(log n)', gen() { const v = DC.VARIANTS.evenpair(); return { prompt: `<p>${v.desc}</p>`, parts: [DC.drill(v)], solution: '<p>Before the break, parities follow the alternation that starts at A[1]; from the break on, every position is off by one. So “does A[m] fit the pattern?” tells you which side the break is on.</p>' }; } },
      { id: 'median', title: 'Median of two databases (HW5)', gen() { return { prompt: '<p>Two databases each hold n sorted incomes (all distinct). Find the n-th smallest of the 2n using O(log n) queries. At each step choose which halves to keep.</p>', parts: [DC.medianDrill(R.pick([4, 8, 8, 16]))] }; } },
      {
        id: 'kara', title: 'Split-multiply: halves, base case, runtime', gen() {
          const n = R.pick([4, 4, 6, 8]); const rnd = () => String(R.int(1, 9)) + range(n - 1).map(() => R.int(0, 9)).join('');
          const x = rnd(), y = rnd(); const hlf = n / 2;
          const a = x.slice(0, hlf), b = x.slice(hlf), c = y.slice(0, hlf), d = y.slice(hlf);
          const strip = s => String(parseInt(s, 10));
          const f = (lab, v) => ({ label: lab + ' =', w: 6, answer: strip(v), check: s => s.trim() !== '' && parseInt(s, 10) === parseInt(v, 10) });
          return {
            prompt: `<p>Split-Multiply(x, y) for n-digit numbers splits x into halves a (high) and b (low), and y into c and d, so x·y = 10<sup>n</sup>·ac + 10<sup>n/2</sup>·(ad + bc) + bd.</p><p>x = <b>${x}</b>, y = <b>${y}</b> (n = ${n})</p>`,
            parts: [{ type: 'fields', q: 'What are a, b, c, d?', fields: [f('a', a), f('b', b), f('c', c), f('d', d)] },
            mcPart('In the base case (n = 1) the algorithm should return', 'x · y', ['0', '1', 'x + y', 'x − y']),
            mcPart('With 4 recursive products, the runtime is', Th('n<sup>2</sup>'), [Th('n'), Th('n log n'), Th('n<sup>log₂3</sup>'), Th('2<sup>n</sup>')]),
            mcPart('Karatsuba (3 recursive products) runs in', Th('n<sup>log₂3</sup>') + ' ≈ n<sup>1.585</sup>', [Th('n<sup>2</sup>'), Th('n log n'), Th('n<sup>log₃2</sup>'), Th('n<sup>1.5</sup> log n')])],
            solution: `<p>a = ${a}, b = ${b}, c = ${c}, d = ${d}. T(n) = 4T(n/2) + Θ(n): 4 &gt; 2¹, so the leaves dominate, Θ(n<sup>log₂4</sup>) = Θ(n²). With 3 products it's Θ(n<sup>log₂3</sup>).</p>`
          };
        }
      },
      { id: 'pancake', title: 'Pancake sort it yourself (≤ 2n − 3 flips)', gen() { return { prompt: '<p>Sort the stack so the smallest is on top. To be correct you must use at most 2n − 3 flips. Use the recursive strategy.</p>', parts: [DC.pancakeGame(R.int(4, 6))] }; } },
      { id: 'facts', title: 'Divide-and-conquer facts', gen() { const qs = R.sample(CONCEPTS, 2); return { prompt: '', parts: qs.map(([q, a, d]) => mcPart(q, a, d)) }; } },
    ],
  });
})();
