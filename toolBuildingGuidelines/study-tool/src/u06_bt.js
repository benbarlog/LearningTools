/* UNIT 6 — Backtracking */
(() => {
  const DICT = 'A AN AND ANT ART ARTIST IS IT TO TOP TOIL OIL ON ONE NO NOT NOTE NOTES TEN TENT IN PIN PINE PINS SPIN SPINE AT ATE EAT TEA TEAR EAR EARS ARE ME MEAT HE HEAT HEART HAT THE THEN HEN HER HERE BOT BOTH EARTH HAND SAT URN URNS BE BET BEAT OF SO SON STAR START TAR TART RAP RAPS RAG RAGS LAP SLAP AS PIT PITS SPIT SIT SITE OR ORE RE MEN MENTOR TOR TORE'.split(' ');
  const DSET = new Set(DICT);
  function segCount(s, dict = DSET) {
    const n = s.length, ways = new Array(n + 1).fill(0); ways[n] = 1;
    for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= n; j++) if (dict.has(s.slice(i, j))) ways[i] += ways[j];
    return ways;
  }
  function segAll(s, dict = DSET, cap = 60) {
    const out = [];
    const go = (i, acc) => { if (out.length >= cap) return; if (i === s.length) { out.push(acc.join(' ')); return; } for (let j = i + 1; j <= s.length; j++) { const w = s.slice(i, j); if (dict.has(w)) go(j, [...acc, w]); } };
    go(0, []); return out;
  }
  /* N-queens */
  const attacks = (r1, c1, r2, c2) => r1 === r2 || c1 === c2 || Math.abs(r1 - r2) === Math.abs(c1 - c2);
  function allSolutions(N) { const out = [], q = []; const go = r => { if (r === N) { out.push(q.slice()); return; } for (let c = 0; c < N; c++) if (q.every((qc, qr) => !attacks(qr, qc, r, c))) { q.push(c); go(r + 1); q.pop(); } }; go(0); return out; }
  function* queensSteps(N) {
    const q = [];
    function* go(r) {
      if (r === N) { yield { q: q.slice(), t: 'solution' }; return; }
      for (let c = 0; c < N; c++) {
        const ok = q.every((qc, qr) => !attacks(qr, qc, r, c));
        yield { q: q.slice(), t: ok ? 'place' : 'reject', r, c };
        if (ok) { q.push(c); yield* go(r + 1); q.pop(); yield { q: q.slice(), t: 'backtrack', r, c }; }
      }
    }
    yield* go(0);
  }
  function boardHTML(N, queens, o = {}) {
    // queens: array of [r,c]
    const conf = new Set();
    queens.forEach(([r1, c1], i) => queens.forEach(([r2, c2], j) => { if (i < j && attacks(r1, c1, r2, c2)) { conf.add(r1 + ',' + c1); conf.add(r2 + ',' + c2); } }));
    const att = new Set(); if (o.showAtt) queens.forEach(([r, c]) => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (attacks(r, c, i, j) && !(i === r && j === c)) att.add(i + ',' + j); });
    let s = `<table class="chess">`;
    for (let r = 0; r < N; r++) { s += '<tr>'; for (let c = 0; c < N; c++) { const k = r + ',' + c; const has = queens.some(([a, b]) => a === r && b === c); s += `<td data-r="${r}" data-c="${c}" class="${(r + c) % 2 ? 'dark' : 'light'} ${att.has(k) && !has ? 'att' : ''} ${conf.has(k) ? 'conf' : ''} ${o.tr === r && o.tc === c ? 'try' : ''}">${has ? '♛' : ''}</td>`; } s += '</tr>'; }
    return s + '</table>';
  }
  const attackingPairs = queens => { let k = 0; queens.forEach(([r1, c1], i) => queens.forEach(([r2, c2], j) => { if (i < j && attacks(r1, c1, r2, c2)) k++; })); return k; };
  /* subset sum tree */
  function ssTree(X, T) {
    const W = 660, H = 60 + X.length * 62; let s = `<svg viewBox="0 0 ${W} ${H}" class="graph" width="${W}">`;
    const nodes = [];
    const go = (i, t, x, depth, span, path) => {
      const y = 22 + depth * 62; const id = nodes.length; const found = t === 0; const dead = t < 0 || (i === X.length && t !== 0);
      nodes.push({ x, y, t, found, dead, path });
      if (t === 0 || t < 0 || i === X.length) return id;
      const L = go(i + 1, t - X[i], x - span / 2, depth + 1, span / 2, [...path, X[i]]);
      const Rr = go(i + 1, t, x + span / 2, depth + 1, span / 2, path);
      nodes[id].kids = [[L, `+${X[i]}`], [Rr, `skip ${X[i]}`]];
      return id;
    };
    go(0, T, W / 2, 0, W / 2, []);
    nodes.forEach(nd => (nd.kids || []).forEach(([k, lab]) => { const c = nodes[k]; s += `<line class="edge ${c.found ? 'good' : ''}" x1="${nd.x}" y1="${nd.y + 11}" x2="${c.x}" y2="${c.y - 11}"/><text x="${(nd.x + c.x) / 2 + (c.x < nd.x ? -14 : 14)}" y="${(nd.y + c.y) / 2}" style="font-size:10px;fill:var(--muted)">${lab}</text>`; }));
    nodes.forEach(nd => { s += `<g class="node ${nd.found ? 'h4' : nd.dead ? 'dim' : ''}"><circle cx="${nd.x}" cy="${nd.y}" r="12"/><text x="${nd.x}" y="${nd.y}" style="font-size:11px">${nd.t}</text></g>`; });
    return { svg: s + '</svg>', found: nodes.filter(n => n.found).map(n => n.path) };
  }
  function subsetsSum(X, T) { const out = []; for (let m = 1; m < (1 << X.length); m++) { const S = X.filter((_, i) => m >> i & 1); if (sum(S) === T) out.push(S); } return out; }

  defUnit({
    id: 'bt', num: 6, exam: 1, title: 'Backtracking', sub: 'N-queens, subset sum, text segmentation: make a choice, recurse, undo',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Is this queen placement valid? Enumerate the solutions for N = 4 and design a recursive algorithm. (2) Subset sum: find a subset, and state the two recursive calls (include x / exclude x) with both parameters. (3) Text segmentation variants (HW6): count the partitions, or split two strings at the same indices.</div>
<h2>The pattern</h2>
${code(`Solve(partial solution, remaining choices):
    if the partial solution is complete: report / return True
    for each option for the NEXT decision:
        if the option is consistent with the partial solution:
            Solve(partial + option, remaining choices)   // recurse
            (undo the option)                            // backtrack`)}
<h2>N-queens</h2>
<p>Any valid placement has <b>exactly one queen per row and one per column</b>, and no two on a diagonal. Two queens at (r₁,c₁) and (r₂,c₂) share a diagonal iff |r₁ − r₂| = |c₁ − c₂|. So decide one row at a time: PlaceQueens(Q[1..r−1], r) tries each column j in row r that isn't attacked by Q[1..r−1]. For N = 4 there are exactly <b>2</b> solutions: (2,4,1,3) and (3,1,4,2) (column of the queen in each row).</p>
<h2>Subset sum</h2>
${code(`SubsetSum(S, t):
    if t = 0: return True
    if t < 0 or S is empty: return False
    x = any element of S
    return SubsetSum(S \\ {x}, t − x)      // choice 1: use x
        OR SubsetSum(S \\ {x}, t)          // choice 2: skip x`)}
<p>The recursion tree is binary with depth |S|, so it takes O(2<sup>n</sup>) time.</p>
<h2>Text segmentation</h2>
${code(`Splittable(i):   // can A[i..n] be split into words?
    if i > n: return True
    for j = i to n:
        if IsWord(A[i..j]) and Splittable(j+1): return True
    return False

CountSplits(i):  // number of ways to split A[i..n]
    if i > n: return 1
    return Σ over j with IsWord(A[i..j]) of CountSplits(j+1)

SameIndices(i):  // A and B split at the same indices (HW6 b)
    if i > n: return True
    return OR over j of [IsWord(A[i..j]) AND IsWord(B[i..j]) AND SameIndices(j+1)]`)}
<div class="box good">Each of these has only n distinct subproblems (indexed by i), so memoizing gives O(n²) time. That is the bridge to dynamic programming.</div>`,
    explore: [
      {
        title: 'N-queens: watch backtracking', desc: 'Queens are placed row by row. The outlined square is the column being tried. Red ♛ means conflict. Count how much of the tree gets pruned.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">N <select class="N"><option>4</option><option selected>5</option><option>6</option><option>8</option></select></label><button class="btn sm primary step">Step ▶</button><button class="btn sm play">Play</button><button class="btn sm reset">Reset</button></div><div class="row"><div class="b"></div><div class="grow out"></div></div>`;
          let it, st, timer = null, sols = 0, tries = 0;
          const reset = () => { if (timer) { clearInterval(timer); timer = null; $('.play', el).textContent = 'Play'; } it = queensSteps(+$('.N', el).value); st = null; sols = 0; tries = 0; draw(); };
          const draw = () => {
            const N = +$('.N', el).value; const q = st ? st.q.map((c, r) => [r, c]) : [];
            const tr = st && (st.t === 'place' || st.t === 'reject') ? st : null;
            $('.b', el).innerHTML = boardHTML(N, tr && st.t === 'reject' ? [...q, [st.r, st.c]] : q, { tr: tr && tr.r, tc: tr && tr.c });
            const msg = !st ? 'Press Step.' : st.t === 'place' ? `Row ${st.r + 1}: column ${st.c + 1} is safe, so place it and recurse to row ${st.r + 2}.` : st.t === 'reject' ? `Row ${st.r + 1}: column ${st.c + 1} is attacked, so skip it.` : st.t === 'backtrack' ? `Backtrack: remove the queen from row ${st.r + 1} and try its next column.` : st.t === 'solution' ? `<b class="good">Solution #${sols}: (${st.q.map(c => c + 1).join(', ')})</b>` : '<b>Search finished.</b>';
            $('.out', el).innerHTML = `<p>${msg}</p><p class="muted">Squares tried: ${tries} · solutions found: ${sols}</p>`;
          };
          const step = () => { const r = it.next(); if (r.done) { st = { q: [], t: 'done' }; if (timer) { clearInterval(timer); timer = null; } draw(); return; } st = r.value; if (st.t === 'place' || st.t === 'reject') tries++; if (st.t === 'solution') sols++; draw(); };
          $('.step', el).onclick = step;
          $('.play', el).onclick = () => { if (timer) { clearInterval(timer); timer = null; $('.play', el).textContent = 'Play'; } else { timer = setInterval(() => { if (!document.body.contains(el)) { clearInterval(timer); return; } step(); }, 250); $('.play', el).textContent = 'Pause'; } };
          $('.reset', el).onclick = reset; $('.N', el).onchange = reset; reset();
        }
      },
      {
        title: 'Free placement board', desc: 'Click squares to place or remove queens. Attacked squares are shaded and conflicting queens turn red.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">N <select class="N"><option>4</option><option>5</option><option>6</option><option selected>8</option></select></label><button class="btn sm clr">Clear</button></div><div class="b"></div><div class="out"></div>`;
          let Q = [];
          const draw = () => { const N = +$('.N', el).value; $('.b', el).innerHTML = boardHTML(N, Q, { showAtt: true }); const k = attackingPairs(Q); $('.out', el).innerHTML = `<p>${Q.length} queens · ${k} attacking pair${k === 1 ? '' : 's'}${Q.length === N && !k ? ' · <b class="good">valid solution!</b>' : ''}</p>`; $$('td', el).forEach(td => td.onclick = () => { const r = +td.dataset.r, c = +td.dataset.c; const i = Q.findIndex(([a, b]) => a === r && b === c); if (i >= 0) Q.splice(i, 1); else Q.push([r, c]); draw(); }); };
          $('.clr', el).onclick = () => { Q = []; draw(); }; $('.N', el).onchange = () => { Q = []; draw(); }; draw();
        }
      },
      {
        title: 'Subset-sum recursion tree', desc: 'Each node shows the remaining target t. Left = use the next element, right = skip it. Green leaves reached t = 0, grey ones died (t < 0 or ran out of elements).',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm primary go">🎲 New instance</button></div><div class="out"></div><div class="vis"></div>`;
          const go = () => { const X = R.distinct(4, 1, 9); const T = R.chance(0.7) ? sum(R.sample(X, R.int(2, 3))) : R.int(5, 15); const t = ssTree(X, T); $('.out', el).innerHTML = `<p>X = ${fmtSet(X)}, T = ${T}. Subsets found: ${t.found.length ? t.found.map(fmtSet).join(', ') : 'none'}</p>`; $('.vis', el).innerHTML = t.svg; };
          $('.go', el).onclick = go; go();
        }
      },
      {
        title: 'Text segmentation explorer', desc: 'Type a string of capital letters. It lists every split into dictionary words, plus the memo table of CountSplits(i) (the DP view).',
        mount(el) {
          el.innerHTML = `<div class="controls"><input type="text" class="s" value="ARTISTOIL" style="width:22ch;text-transform:uppercase"><button class="btn sm rnd">🎲 Random</button></div><div class="out"></div><p class="hint">Dictionary: ${DICT.join(' ')}</p>`;
          const upd = () => { const s = $('.s', el).value.toUpperCase().replace(/[^A-Z]/g, ''); const w = segCount(s), all = segAll(s); $('.out', el).innerHTML = `<p><b>${w[0]}</b> partition${w[0] === 1 ? '' : 's'}: ${all.map(x => `<span class="pill">${x}</span>`).join('') || '—'}</p><p class="small">CountSplits(i) for i = 1…n+1 (fill right to left):</p>${arrHTML(w, { base: 1 })}<p class="small muted">Letters: ${s.split('').map((c, i) => `${i + 1}:${c}`).join(' ')}</p>`; };
          $('.s', el).oninput = upd; $('.rnd', el).onclick = () => { $('.s', el).value = randSeg().s; upd(); }; upd();
        }
      },
    ],
    practice: [
      {
        id: 'qvalid', title: 'Is this queen placement valid?', gen() {
          const N = R.int(4, 6); const sols = allSolutions(N);
          const perm = R.chance(0.4) ? R.pick(sols) : R.perm(N);
          const Q = perm.map((c, r) => [r, c]); const k = attackingPairs(Q);
          const parts = [YN(`Is this a valid placement of ${N} queens?`, k === 0)];
          if (k) parts.push({ type: 'fields', q: 'How many pairs of queens attack each other?', fields: [{ label: '', w: 3, answer: String(k), check: ck.int(k) }] });
          return { prompt: boardHTML(N, Q), parts, solution: `${boardHTML(N, Q, { showAtt: false })}<p>${k ? `Each row and column has one queen, but ${k} pair${k > 1 ? 's' : ''} share a diagonal (|Δrow| = |Δcol|). Conflicting queens are shown in red.` : 'No two queens share a row, column, or diagonal.'}</p>` };
        }
      },
      {
        id: 'qnext', title: 'Backtracking step: which columns are safe?', gen() {
          let N, sols, r, q;
          for (;;) { N = R.int(5, 8); sols = allSolutions(N); const s = R.pick(sols); r = R.int(1, Math.min(N - 1, 4)); q = s.slice(0, r); if (R.chance(0.3)) { const alt = R.perm(N).slice(0, r); if (alt.every((c, i) => alt.every((c2, j) => i === j || !attacks(i, c, j, c2)))) q = alt; } break; }
          const safe = range(N).filter(c => q.every((qc, qr) => !attacks(qr, qc, r, c)));
          return { prompt: `<p>PlaceQueens has placed queens in rows 1–${r}. Which columns of <b>row ${r + 1}</b> will it try recursing on?</p>${boardHTML(N, q.map((c, i) => [i, c]), { showAtt: false })}`, parts: [{ type: 'multi', inline: true, q: 'Select all safe columns (or none).', options: range(N).map(c => `col ${c + 1}`), answer: safe }], solution: `${boardHTML(N, q.map((c, i) => [i, c]), { showAtt: true })}<p>Safe columns: ${safe.map(c => c + 1).join(', ') || 'none, so this branch is a dead end and we backtrack'}.</p>` };
        }
      },
      {
        id: 'ss', title: 'Subset sum: decide, find, and recurse', gen() {
          const want = R.chance(0.5); let X, T, all;
          for (let t = 0; t < 200; t++) { X = R.distinct(R.int(5, 6), 2, 20); T = want ? sum(R.sample(X, R.int(2, 4))) : R.int(4, Math.max(5, sum(X) - 1)); all = subsetsSum(X, T); if ((all.length > 0) === want) break; }
          const x = R.pick(X);
          const parts = [YN(`Is there a subset of X that sums to T = ${T}?`, all.length > 0)];
          if (all.length) parts.push({ type: 'fields', q: 'Give one such subset.', format: 'numbers separated by commas', fields: [{ label: '', w: 16, answer: all[0].join(', '), check: s => { const v = s.split(/[^0-9]+/).filter(Boolean).map(Number); const pool = X.slice(); return v.length > 0 && v.every(a => { const i = pool.indexOf(a); if (i < 0) return false; pool.splice(i, 1); return true; }) && sum(v) === T; } }] });
          const S = `X \\ {${x}}`;
          parts.push({ type: 'multi', q: `SubsetSum(S, t) removes x = ${x} from S = X. Which two recursive calls should it make? (select both)`, options: R.shuffle([`SubsetSum(${S}, ${T} − ${x})`, `SubsetSum(${S}, ${T})`, `SubsetSum(X, ${T} − ${x})`, `SubsetSum(${S}, ${T} + ${x})`, `SubsetSum(X, ${T})`]).map(o => o), answer: [] });
          const last = parts[parts.length - 1]; last.answer = last.options.map((o, i) => (o === `SubsetSum(${S}, ${T} − ${x})` || o === `SubsetSum(${S}, ${T})`) ? i : -1).filter(i => i >= 0);
          return { prompt: `<p>X = ${fmtSet(X)}</p>`, parts, solution: `<p>${all.length ? `Subsets summing to ${T}: ${all.slice(0, 8).map(fmtSet).join(', ')}${all.length > 8 ? ', …' : ''}` : `No subset sums to ${T}.`}</p><p>Recursive calls: use x (target drops by x), or skip x (target unchanged). Both remove x from the set, which guarantees progress.</p>` };
        }
      },
      {
        id: 'seg', title: 'Text segmentation: count the partitions', gen() {
          const { s } = randSeg(); const w = segCount(s); const all = segAll(s);
          return { prompt: `<p>Using the dictionary below, in how many ways can <b style="font-size:1.15em;letter-spacing:.05em">${s}</b> be partitioned into words?</p><p class="hint">Dictionary: ${DICT.join(' ')}</p>`, parts: [{ type: 'fields', q: '', fields: [{ label: 'Number of partitions =', w: 3, answer: String(w[0]), check: ck.int(w[0]) }] }, mcPart('Which recurrence counts them? (CountSplits(i) = number of ways to split A[i..n])', 'CountSplits(i) = Σ_{j : IsWord(A[i..j])} CountSplits(j+1), with CountSplits(n+1) = 1', ['CountSplits(i) = max_{j : IsWord(A[i..j])} CountSplits(j+1) + 1', 'CountSplits(i) = CountSplits(i+1) + 1 if IsWord(A[i])', 'CountSplits(i) = OR_{j} IsWord(A[i..j]) ∧ CountSplits(j+1), with CountSplits(n+1) = 0'])], solution: `<p>${all.map(x => `<span class="pill">${x}</span>`).join('')}</p><p>Memo table CountSplits(1..n+1):</p>${arrHTML(w)}` };
        }
      },
    ],
  });
  function randSeg() {
    for (;;) {
      const k = R.int(3, 5); const words = range(k).map(() => R.pick(DICT.filter(w => w.length >= 2)));
      const s = words.join(''); if (s.length > 16) continue;
      const c = segCount(s)[0]; if (c >= 2 || R.chance(0.15)) return { s, c };
    }
  }
})();
