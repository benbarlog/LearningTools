/* UNIT 1 — Math foundations */
(() => {
  const SYMS = [
    ['∈', 'is an element of'], ['∉', 'is not an element of'], ['⊆', 'is a subset of (possibly equal)'], ['⊂', 'is a proper subset of'],
    ['∪', 'union'], ['∩', 'intersection'], ['∖', 'set difference'], ['∅', 'the empty set'], ['𝒫', 'power set'],
    ['|S|', 'cardinality (number of elements) of S'], ['ℤ', 'the integers'], ['ℕ', 'the natural numbers'], ['ℝ', 'the real numbers'],
    ['×', 'Cartesian product'], ['∀', 'for all'], ['∃', 'there exists'], ['⌊x⌋', 'floor: round down'], ['⌈x⌉', 'ceiling: round up'],
    ['{x : P(x)}', 'set-builder: the set of all x such that P(x)'], ['Σ', 'summation'], ['⇒', 'implies'], ['⇔', 'if and only if'],
  ];
  const sets = () => {
    const pool = range(1, 10);
    const A = R.sample(pool, R.int(2, 4)).sort((a, b) => a - b);
    const B = R.chance(0.4) ? [...A, ...R.sample(pool.filter(x => !A.includes(x)), R.int(0, 2))].sort((a, b) => a - b) : R.sample(pool, R.int(2, 5)).sort((a, b) => a - b);
    return [A, B];
  };
  function setStatement() {
    const t = R.int(0, 6);
    if (t === 0) { // nested membership
      const forms = [
        ['a ∈ {{a}, b}', false, 'The elements are {a} and b. The letter a by itself is not one of them.'],
        ['{a} ∈ {{a}, b}', true, '{a} is literally one of the two listed elements.'],
        ['{a} ⊆ {{a}, b}', false, '{a} ⊆ X requires a ∈ X, but a is not an element (only {a} is).'],
        ['{{a}} ⊆ {{a}, b}', true, 'The one element of {{a}}, which is {a}, is in the set.'],
        ['∅ ∈ {1, 2}', false, '∅ is a subset of every set, but it is an element only if it is listed.'],
        ['∅ ⊆ {1, 2}', true, 'The empty set is a subset of every set.'],
        ['b ∈ {a, {b}}', false, 'The elements are a and {b}, not b.'],
        ['|{a, {a, b}}| = 2', true, 'Two elements: a and the set {a, b}.'],
        ['|{∅}| = 0', false, '{∅} has one element (the empty set), so its size is 1.'],
      ];
      return R.pick(forms);
    }
    if (t === 1) { const [A, B] = sets(); const v = A.every(x => B.includes(x)); return [`${fmtSet(A)} ⊆ ${fmtSet(B)}`, v, v ? 'Every element of the left set appears on the right.' : `${A.find(x => !B.includes(x))} is on the left but not on the right.`]; }
    if (t === 2) { const k = R.int(3, 15), x = R.int(k - 3, k + 3); const v = x < k; return [`${x} ∈ {x ∈ ℤ : x < ${k}}`, v, `${x} < ${k} is ${v}.`]; }
    if (t === 3) { const x = R.pick([4, 5, 9, 12, 16, 20, 25, 27, 36, 49, 50, 64]); const v = Number.isInteger(Math.sqrt(x)); return [`${x} ∈ {n<sup>2</sup> : n ∈ ℤ}`, v, v ? `${x} = ${Math.sqrt(x)}².` : `${x} is not a perfect square.`]; }
    if (t === 4) { const [A, B] = sets(); const I = A.filter(x => B.includes(x)); const wrong = R.chance(0.5); const shown = wrong ? (I.length ? I.slice(0, -1) : [A[0]]) : I; const v = shown.join() === I.join(); return [`${fmtSet(A)} ∩ ${fmtSet(B)} = ${shown.length ? fmtSet(shown) : '∅'}`, v, `The intersection is ${I.length ? fmtSet(I) : '∅'}.`]; }
    if (t === 5) { const k = R.int(1, 5); const claim = R.pick([2 ** k, k * k, 2 * k, 2 ** k]); return [`If |S| = ${k}, then |𝒫(S)| = ${claim}`, claim === 2 ** k, `|𝒫(S)| = 2<sup>|S|</sup> = ${2 ** k}.`]; }
    const forms = [['𝒫(S) is the set of all elements of S', false, '𝒫(S) is the set of all subsets of S.'], ['S ∈ 𝒫(S) for every set S', true, 'S is a subset of itself, so it is an element of 𝒫(S).'], ['∅ ∈ 𝒫(S) for every set S', true, '∅ is a subset of every S.'], ['A ∩ B ⊆ A ∪ B', true, 'Anything in both sets is in at least one of them.'], ['A ∖ B = B ∖ A', false, 'Set difference is not symmetric.']];
    return R.pick(forms);
  }
  const logQs = () => {
    const t = R.int(0, 6);
    if (t === 0) { const k = R.int(2, 10); return [`log<sub>2</sub>(${2 ** k})`, k]; }
    if (t === 1) { const b = R.pick([3, 4, 5, 10]); const k = R.int(1, b === 10 ? 4 : 3); return [`log<sub>${b}</sub>(${b ** k})`, k]; }
    if (t === 2) { const x = R.pick([7, 123456789, 42, 1000, 999]); return [`2<sup>log<sub>2</sub>(${x})</sup>`, x]; }
    if (t === 3) { const [b, x, ans] = R.pick([[8, 2, 1 / 3], [4, 2, 1 / 2], [16, 2, 1 / 4], [9, 3, 1 / 2], [8, 4, 2 / 3]]); return [`log<sub>${b}</sub>(${x})`, ans]; }
    if (t === 4) { const k = R.int(2, 6); const m = R.int(2, 5); return [`log<sub>2</sub>(${2 ** k}<sup>${m}</sup>)`, k * m]; }
    if (t === 5) { const k = R.int(3, 8); return [`log<sub>2</sub>(${2 ** k}) + log<sub>2</sub>(1/${2 ** R.int(1, 2)})`.replace(/1\/(\d+)/, (m, d) => `1/${d}`), null, k]; }
    const k = R.int(3, 9); return [`log<sub>4</sub>(${2 ** (2 * k)})`, k];
  };
  const SUMS = [
    ['1 + 2 + 3 + ⋯ + n', 'Θ(n<sup>2</sup>)', 'Arithmetic series: n(n+1)/2.'],
    ['1 + 2 + 4 + ⋯ + n &nbsp;(powers of 2 up to n)', 'Θ(n)', 'Increasing geometric series: dominated by the largest term, n (total < 2n).'],
    ['n + n/2 + n/4 + ⋯ + 1', 'Θ(n)', 'Decreasing geometric series: dominated by the first term (total < 2n).'],
    ['1 + 1/2 + 1/4 + 1/8 + ⋯', 'Θ(1)', 'Decreasing geometric series with constant first term: < 2.'],
    ['1 + 3 + 9 + ⋯ + 3<sup>k</sup>', 'Θ(3<sup>k</sup>)', 'Increasing geometric series: last term dominates, (3<sup>k+1</sup>−1)/2.'],
    ['1<sup>2</sup> + 2<sup>2</sup> + ⋯ + n<sup>2</sup>', 'Θ(n<sup>3</sup>)', 'Σ i<sup>2</sup> = n(n+1)(2n+1)/6.'],
    ['log 1 + log 2 + ⋯ + log n', 'Θ(n log n)', 'That is log(n!), and log(n!) = Θ(n log n).'],
    ['n/1 + n/2 + n/3 + ⋯ + n/n', 'Θ(n log n)', 'n · H<sub>n</sub>, and the harmonic number H<sub>n</sub> ≈ ln n.'],
    ['1 + 1 + ⋯ + 1 &nbsp;(log<sub>2</sub> n terms)', 'Θ(log n)', 'Just counts the terms.'],
    ['n + n + ⋯ + n &nbsp;(log<sub>2</sub> n terms)', 'Θ(n log n)', 'log n levels each costing n: the “balanced” recursion tree.'],
    ['Σ<sub>i=0</sub><sup>log₂ n</sup> 4<sup>i</sup>', 'Θ(n<sup>2</sup>)', 'Last term 4<sup>log₂ n</sup> = n<sup>log₂ 4</sup> = n<sup>2</sup> dominates.'],
  ];
  const sumOpts = ['Θ(1)', 'Θ(log n)', 'Θ(n)', 'Θ(n log n)', 'Θ(n<sup>2</sup>)', 'Θ(n<sup>3</sup>)', 'Θ(2<sup>n</sup>)', 'Θ(3<sup>k</sup>)'];

  defUnit({
    id: 'math', num: 1, exam: 1, title: 'Math foundations', sub: 'Set notation, logs and exponents, and the sums that show up in every runtime analysis',
    learn: `
<h2>What gets asked</h2>
<div class="box">Quizzes 1 and 2 and exam “warm-up” questions ask you to <b>name a symbol</b>, decide <b>true/false for set statements</b> (∈ vs ⊆ traps), <b>evaluate logs</b> like log₂16 or 2<sup>log₂ x</sup>, and simplify expressions like log(6·n<sup>n+1</sup>).</div>
<h2>Set notation</h2>
<table><tr><th>Symbol</th><th>Meaning</th><th>Example</th></tr>
<tr><td>x ∈ S</td><td>x is an <i>element</i> of S</td><td>2 ∈ {1,2,3}</td></tr>
<tr><td>A ⊆ B</td><td>every element of A is in B</td><td>{1,2} ⊆ {1,2,3,5}</td></tr>
<tr><td>A ∪ B, A ∩ B, A ∖ B</td><td>union, intersection, difference</td><td>{1,2}∩{2,3} = {2}</td></tr>
<tr><td>𝒫(S)</td><td>power set: the set of all <i>subsets</i> of S</td><td>𝒫({a,b}) = {∅,{a},{b},{a,b}}, size 2<sup>|S|</sup></td></tr>
<tr><td>{x ∈ ℤ : x &lt; 10}</td><td>set-builder: all integers x such that x &lt; 10</td><td>11 is not in it</td></tr>
<tr><td>|S|</td><td>cardinality</td><td>|{a,{a,b}}| = 2</td></tr></table>
<div class="box warn"><b>The classic trap:</b> a ∈ {{a}, b} is <b>false</b>. The elements are {a} and b. To check “x ∈ S”, look for x <i>literally listed</i> between the outer braces. To check “A ⊆ S”, check that <i>each element of A</i> is listed.</div>
<h2>Logs and exponents</h2>
<ul>
<li>log<sub>b</sub>(b<sup>k</sup>) = k &nbsp;·&nbsp; b<sup>log<sub>b</sub> x</sup> = x</li>
<li>log(xy) = log x + log y &nbsp;·&nbsp; log(x<sup>k</sup>) = k log x</li>
<li>Change of base: log<sub>a</sub> n = log<sub>b</sub> n / log<sub>b</sub> a, so <b>all log bases are Θ of each other</b> (HW3 proof: c = 1/log<sub>b</sub>a).</li>
<li>a<sup>log<sub>b</sub> n</sup> = n<sup>log<sub>b</sub> a</sup>. This is how recursion-tree leaf counts become polynomials.</li>
<li>log(n!) = Θ(n log n), and log(6·n<sup>n+1</sup>) = log 6 + (n+1) log n = Θ(n log n).</li>
<li>log<sub>2</sub> n = “how many times can I halve n before reaching 1” = the depth of binary search and of a halving recursion.</li></ul>
<h2>Sums you must recognize instantly</h2>
<table><tr><th>Sum</th><th>Θ</th><th>Why</th></tr>${SUMS.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td></tr>`).join('')}</table>
<div class="box good"><b>Geometric series rule (the key to recursion trees):</b> if the terms grow by a constant factor, the <b>largest term dominates</b>. If they shrink by a constant factor, the <b>first term dominates</b>. If they're all equal, it's (number of terms) × (term).</div>`,
    explore: [
      {
        title: 'Set playground', desc: 'Type two sets of numbers or letters separated by commas. Everything updates live.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">A = <input type="text" class="sa" value="1, 2, 3"></label><label class="inline">B = <input type="text" class="sb" value="2, 3, 5, 8"></label></div><div class="out"></div>`;
          const upd = () => {
            const p = s => [...new Set(s.split(',').map(x => x.trim()).filter(Boolean))];
            const A = p($('.sa', el).value), B = p($('.sb', el).value);
            const f = a => a.length ? fmtSet(a) : '∅';
            const PS = A.length <= 4 ? range(1 << A.length).map(m => f(A.filter((_, i) => m >> i & 1))) : null;
            $('.out', el).innerHTML = `<table class="tbl"><tr><td>A ∪ B</td><td>${f([...A, ...B.filter(x => !A.includes(x))])}</td></tr><tr><td>A ∩ B</td><td>${f(A.filter(x => B.includes(x)))}</td></tr><tr><td>A ∖ B</td><td>${f(A.filter(x => !B.includes(x)))}</td></tr><tr><td>B ∖ A</td><td>${f(B.filter(x => !A.includes(x)))}</td></tr><tr><td>A ⊆ B ?</td><td>${A.every(x => B.includes(x))}</td></tr><tr><td>|𝒫(A)|</td><td>2<sup>${A.length}</sup> = ${2 ** A.length}</td></tr>${PS ? `<tr><td>𝒫(A)</td><td>{${PS.join(', ')}}</td></tr>` : ''}</table>`;
          };
          $$('input', el).forEach(i => i.oninput = upd); upd();
        }
      },
      {
        title: 'Why log₂ n is the halving count', desc: 'Drag n and watch the halving chain. Its length is ⌊log₂ n⌋ + 1 numbers, which is why halving recursions have log n levels.',
        mount(el) {
          el.innerHTML = `<div class="controls">${slider('n =', 1, 5000, 1000)}</div><div class="out"></div>`;
          const upd = n => { const ch = []; let x = n; while (x >= 1) { ch.push(x); x = Math.floor(x / 2); } $('.out', el).innerHTML = `<p>${ch.join(' → ')}</p><p>${ch.length - 1} halvings · log<sub>2</sub> ${n} ≈ ${Math.log2(n).toFixed(2)}</p><p class="muted">Compare: n<sup>0.5</sup> ≈ ${Math.sqrt(n).toFixed(1)}, n = ${n}. Logs grow absurdly slowly: log₂(10⁹) ≈ 30.</p>`; };
          bindSlider($('label', el), upd); upd(1000);
        }
      }
    ],
    practice: [
      { id: 'sym', title: 'Name the symbol', gen() { const picks = R.sample(SYMS, 3); return { prompt: '<p>Write the name or meaning of each symbol (choose).</p>', parts: picks.map(([s, m]) => mcPart(`<b style="font-size:1.2em">${s}</b>`, m, SYMS.map(x => x[1]))) }; } },
      { id: 'settf', title: 'Set statements: true or false', gen() { const qs = []; while (qs.length < 4) { const s = setStatement(); if (!qs.some(q => q[0] === s[0])) qs.push(s); } return { prompt: '<p>Circle True or False.</p>', parts: qs.map(([s, v, why]) => TF(s, v, { explain: why })) }; } },
      { id: 'setop', title: 'Compute union / intersection / difference', gen() { const [A, B] = sets(); const op = R.pick(['∪', '∩', '∖']); const res = op === '∪' ? [...new Set([...A, ...B])].sort((a, b) => a - b) : op === '∩' ? A.filter(x => B.includes(x)) : A.filter(x => !B.includes(x)); const key = a => a.slice().sort((x, y) => x - y).join(','); return { prompt: `<p>Let A = ${fmtSet(A)} and B = ${fmtSet(B)}.</p>`, parts: [{ type: 'fields', q: `A ${op} B = ?`, format: 'comma-separated elements, or “empty”', fields: [{ label: '', w: 16, answer: res.length ? res.join(', ') : 'empty', check: s => { const t = s.trim().toLowerCase(); if (!res.length) return ['empty', '∅', '{}', ''].includes(t.replace(/\s/g, '')); return key(t.replace(/[{}]/g, '').split(/[ ,]+/).filter(Boolean).map(Number)) === key(res); } }] }] }; } },
      { id: 'logs', title: 'Evaluate logarithms', gen() { const qs = []; while (qs.length < 3) { const q = logQs(); if (q[1] == null) continue; if (!qs.some(x => x[0] === q[0])) qs.push(q); } return { prompt: '<p>Evaluate exactly. Fractions like 1/3 are fine.</p>', parts: [{ type: 'fields', q: '', fields: qs.map(([e, a]) => ({ label: e + ' =', w: 10, answer: Number.isInteger(a) ? String(a) : (a === 1 / 3 ? '1/3' : a === 2 / 3 ? '2/3' : String(a)), check: ck.num(a, 0.002) })) }], solution: '<p>Rewrite the argument as a power of the base: log<sub>b</sub>(b<sup>k</sup>) = k. For log<sub>8</sub> 2, note 8<sup>1/3</sup> = 2. And b<sup>log<sub>b</sub> x</sup> = x always.</p>' }; } },
      { id: 'logsimp', title: 'Simplify logs inside Big-O', gen() {
          const items = [
            [`log(${R.int(2, 9)}·n<sup>n+1</sup>)`, 'n log n', 'log c + (n+1)·log n = Θ(n log n)'],
            [`log(n<sup>${R.int(2, 9)}</sup>)`, 'log n', 'k·log n, constants drop'],
            [`log(${R.int(2, 9)}<sup>n</sup>)`, 'n', 'n·log c = Θ(n)'],
            ['log(n!)', 'n log n', 'Stirling, or: log(n!) ≤ n log n and ≥ (n/2) log(n/2)'],
            [`log<sub>${R.int(3, 9)}</sub> n`, 'log n', 'all log bases are within a constant factor'],
            ['2<sup>log₂ n</sup>', 'n', 'b<sup>log_b x</sup> = x'],
            ['4<sup>log₂ n</sup>', 'n<sup>2</sup>', '4<sup>log₂ n</sup> = (2<sup>2</sup>)<sup>log₂ n</sup> = n<sup>2</sup>'],
            ['log(n<sup>2</sup>·2<sup>n</sup>)', 'n', '2 log n + n = Θ(n)'],
            [`3<sup>log₃ n + ${R.int(1, 3)}</sup>`, 'n', 'n·3<sup>c</sup> = Θ(n)'],
          ];
          const [e, a, why] = R.pick(items);
          return { prompt: `<p>Give the simplest tight g(n) with f(n) = O(g(n)) for f(n) = <b>${e}</b>.</p>`, parts: [mcPart('g(n) =', a, ['1', 'log n', 'n', 'n log n', 'n<sup>2</sup>', 'n<sup>n</sup>', '2<sup>n</sup>', 'log log n'], 5, { explain: why })] };
        } },
      { id: 'sums', title: 'Recognize a sum’s growth', gen() { const [s, a, why] = R.pick(SUMS); return { prompt: `<p>What is the tight bound of</p><p style="font-size:1.1em"><b>${s}</b></p>`, parts: [mcPart('', a, sumOpts, 5, { explain: why })] }; } },
    ],
  });
})();
