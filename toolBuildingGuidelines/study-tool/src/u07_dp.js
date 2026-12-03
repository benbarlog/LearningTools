/* UNIT 7 — 1D dynamic programming */
(() => {
  const run = (order, f) => { const M = {}; const steps = []; for (const i of order) { const r = f(i, M); M[i] = r.v; steps.push(Object.assign({ i }, r)); } return { M, steps }; };
  const mn = a => Math.min(...a), mx = a => Math.max(...a);
  const FAM = {
    stairs: {
      name: 'Climbing stairs (count ways)', letter: 'W',
      make() { return { S: R.pick([[1, 2], [1, 2], [1, 2, 3], [1, 3], [2, 3]]), n: R.int(5, 11) }; },
      text: I => `You climb a staircase with <b>${I.n}</b> steps, taking <b>${I.S.join(' or ')}</b> steps at a time. In how many distinct ways can you reach the top?`,
      sub: 'W(i) = the number of distinct ways to climb exactly i steps',
      subWrong: ['W(i) = the minimum number of moves to climb i steps', 'W(i) = the number of ways to climb from step i to step i + 1', 'W(i) = the number of steps of size i used'],
      rec: I => `W(i) = ${I.S.map(s => `W(i − ${s})`).join(' + ')} for i ≥ 1 (terms with negative index count as 0); W(0) = 1`,
      recWrong: I => [`W(i) = ${I.S.map(s => `W(i − ${s})`).join(' · ')}; W(0) = 1`, `W(i) = 1 + min(${I.S.map(s => `W(i − ${s})`).join(', ')}); W(0) = 0`, `W(i) = ${I.S.map(s => `W(i − ${s})`).join(' + ')} + 1; W(0) = 0`, `W(i) = max(${I.S.map(s => `W(i − ${s})`).join(', ')}); W(0) = 1`],
      solve(I) {
        const idx = range(0, I.n + 1);
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i === 0 ? { v: 1, deps: [], expr: 'W(0) = 1 (base: one way to climb nothing)', base: true } : (() => { const ds = I.S.filter(s => s <= i).map(s => i - s); const v = sum(ds.map(d => M[d])); return { v, deps: ds, expr: `W(${i}) = ${ds.map(d => `W(${d})`).join(' + ') || '0'} = ${ds.map(d => M[d]).join(' + ') || '0'} = ${v}` }; })()));
      },
    },
    mincost: {
      name: 'Min-cost stairs', letter: 'C',
      make() { const n = R.int(6, 9); return { n, cost: range(n).map(() => R.int(1, 20)) }; },
      text: I => `cost[i] is the cost of step i (0-indexed): cost = [${I.cost.join(', ')}]. After paying for a step you may climb 1 or 2 steps. You may start on step 0 or step 1. What is the minimum cost to reach the top (index ${I.n})?`,
      sub: 'C(i) = the minimum cost to reach step i',
      subWrong: ['C(i) = the cost of step i', 'C(i) = the minimum cost to climb from step i to step i + 1', 'C(i) = the maximum cost of any path to step i'],
      rec: () => 'C(i) = min(C(i−1) + cost[i−1], C(i−2) + cost[i−2]) for i ≥ 2; C(0) = C(1) = 0',
      recWrong: () => ['C(i) = cost[i] + min(C(i−1), C(i−2)); C(0) = C(1) = 0', 'C(i) = min(C(i−1), C(i−2)) for i ≥ 2; C(0) = cost[0]', 'C(i) = C(i−1) + C(i−2) + cost[i]; C(0) = C(1) = 0', 'C(i) = max(C(i−1) + cost[i−1], C(i−2) + cost[i−2]); C(0) = C(1) = 0'],
      solve(I) {
        const idx = range(0, I.n + 1), c = I.cost;
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i < 2 ? { v: 0, deps: [], expr: `C(${i}) = 0 (base: you may start here)`, base: true } : (() => { const a = M[i - 1] + c[i - 1], b = M[i - 2] + c[i - 2]; return { v: Math.min(a, b), deps: [i - 1, i - 2], expr: `C(${i}) = min(C(${i - 1}) + ${c[i - 1]}, C(${i - 2}) + ${c[i - 2]}) = min(${a}, ${b}) = ${Math.min(a, b)}` }; })()));
      },
    },
    coins: {
      name: 'Minimum coins', letter: 'MC',
      make() { return { D: R.pick([[1, 3, 4], [1, 3, 4], [1, 5, 6], [1, 4, 5], [1, 3, 7], [1, 2, 5]]), n: R.int(6, 14) }; },
      text: I => `Coins come in denominations <b>${I.D.join(', ')}</b>. What is the fewest number of coins that make <b>${I.n}</b>?`,
      sub: 'MC(i) = the minimum number of coins needed to make amount i',
      subWrong: ['MC(i) = the number of coins of denomination i', 'MC(i) = the number of ways to make amount i', 'MC(i) = the largest coin used to make amount i'],
      rec: I => `MC(i) = 1 + min(${I.D.map(d => `MC(i − ${d})`).join(', ')}) over terms with i − d ≥ 0; MC(0) = 0`,
      recWrong: I => [`MC(i) = min(${I.D.map(d => `MC(i − ${d})`).join(', ')}); MC(0) = 0`, `MC(i) = 1 + max(${I.D.map(d => `MC(i − ${d})`).join(', ')}); MC(0) = 0`, `MC(i) = ${I.D.map(d => `MC(i − ${d})`).join(' + ')}; MC(0) = 1`, `MC(i) = 1 + MC(i − ${I.D[I.D.length - 1]}); MC(0) = 0 (always take the biggest coin)`],
      solve(I) {
        const idx = range(0, I.n + 1);
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i === 0 ? { v: 0, deps: [], expr: 'MC(0) = 0', base: true } : (() => { const ds = I.D.filter(d => d <= i).map(d => i - d); const v = 1 + mn(ds.map(d => M[d])); return { v, deps: ds, expr: `MC(${i}) = 1 + min(${ds.map(d => `MC(${d})=${M[d]}`).join(', ')}) = ${v}` }; })()));
      },
    },
    hotel: {
      name: 'Hotel road trip (Quiz 6)', letter: 'MinCost', base1: true,
      make() { const n = R.int(6, 9), k = R.pick([2, 2, 3]); const H = range(n).map(() => R.int(1, 9)); H[0] = 0; H[n - 1] = 0; return { n, k, H }; },
      text: I => `Momo drives from mile 1 to mile ${I.n}, going 1 to <b>${I.k}</b> miles per day. Stopping at mile i costs HotelCosts[i] = [${I.H.join(', ')}] (1-indexed; the first and last are 0). What is the minimum total hotel cost?`,
      sub: 'MinCost(i) = the minimum total cost of traveling from mile 1 to mile i, including the hotel at mile i',
      subWrong: ['MinCost(i) = HotelCosts[i]', 'MinCost(i) = the minimum cost from mile i to mile n, excluding mile i', 'MinCost(i) = the number of nights needed to reach mile i'],
      rec: I => `MinCost(i) = HotelCosts[i] + min(${range(1, I.k + 1).map(j => `MinCost(i − ${j})`).join(', ')}) over indices ≥ 1; MinCost(1) = 0`,
      recWrong: I => [`MinCost(i) = min(${range(1, I.k + 1).map(j => `MinCost(i − ${j})`).join(', ')}); MinCost(1) = 0`, `MinCost(i) = HotelCosts[i] + ${range(1, I.k + 1).map(j => `MinCost(i − ${j})`).join(' + ')}; MinCost(1) = 0`, `MinCost(i) = HotelCosts[i] + max(${range(1, I.k + 1).map(j => `MinCost(i − ${j})`).join(', ')}); MinCost(1) = 0`, `MinCost(i) = HotelCosts[i] + min(${range(1, I.k + 1).map(j => `MinCost(i + ${j})`).join(', ')}); MinCost(n) = 0`],
      solve(I) {
        const idx = range(1, I.n + 1), H = I.H;
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i === 1 ? { v: 0, deps: [], expr: 'MinCost(1) = 0', base: true } : (() => { const ds = range(1, I.k + 1).map(j => i - j).filter(d => d >= 1); const v = H[i - 1] + mn(ds.map(d => M[d])); return { v, deps: ds, expr: `MinCost(${i}) = ${H[i - 1]} + min(${ds.map(d => `${M[d]}`).join(', ')}) = ${v}` }; })()));
      },
    },
    digits: {
      name: 'Max sum with 1- or 2-digit terms (HW7)', letter: 'MS',
      make() { const n = R.int(5, 8); return { n, A: range(n).map(() => R.int(1, 9)) }; },
      text: I => `Insert + signs into the digits A = [${I.A.join(', ')}] so that every term has 1 or 2 digits. What is the maximum possible sum? (Example: [1,9,1,2] gives 1 + 91 + 2 = 94.)`,
      sub: 'MS(i) = the maximum sum obtainable from the first i digits A[1..i]',
      subWrong: ['MS(i) = the value of the i-th term', 'MS(i) = the maximum two-digit number ending at i', 'MS(i) = the number of ways to split A[1..i]'],
      rec: () => 'MS(i) = max(MS(i−1) + A[i], MS(i−2) + 10·A[i−1] + A[i]) for i ≥ 2; MS(0) = 0, MS(1) = A[1]',
      recWrong: () => ['MS(i) = MS(i−1) + MS(i−2); MS(0) = 0, MS(1) = A[1]', 'MS(i) = max(MS(i−1), MS(i−2)) + A[i]; MS(0) = 0', 'MS(i) = max(MS(i−1) + A[i], MS(i−2) + A[i−1] + A[i]); MS(0) = 0, MS(1) = A[1]', 'MS(i) = MS(i−2) + 10·A[i−1] + A[i]; MS(0) = 0'],
      solve(I) {
        const idx = range(0, I.n + 1), A = I.A;
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i === 0 ? { v: 0, deps: [], expr: 'MS(0) = 0', base: true } : i === 1 ? { v: A[0], deps: [], expr: `MS(1) = A[1] = ${A[0]}`, base: true } : (() => { const a = M[i - 1] + A[i - 1], b = M[i - 2] + 10 * A[i - 2] + A[i - 1]; return { v: Math.max(a, b), deps: [i - 1, i - 2], expr: `MS(${i}) = max(${M[i - 1]} + ${A[i - 1]}, ${M[i - 2]} + ${A[i - 2]}${A[i - 1]}) = max(${a}, ${b}) = ${Math.max(a, b)}` }; })()));
      },
    },
    rod: {
      name: 'Rod cutting', letter: 'MaxRevenue',
      make() { const n = R.int(5, 8); const p = range(1, n + 1).map(i => Math.max(1, Math.round(i * R.int(2, 4) * (0.7 + Math.random() * 0.7)))); return { n, p }; },
      text: I => `A rod of length ${I.n} can be cut into integer pieces. A piece of length i sells for p<sub>i</sub>: ${I.p.map((v, i) => `p<sub>${i + 1}</sub>=${v}`).join(', ')}. What is the maximum revenue?`,
      sub: 'MaxRevenue(i) = the maximum revenue obtainable from a rod of length i',
      subWrong: ['MaxRevenue(i) = p<sub>i</sub>', 'MaxRevenue(i) = the best length of the first piece', 'MaxRevenue(i) = the revenue from cutting the rod at position i'],
      rec: () => 'MaxRevenue(i) = max over 1 ≤ j ≤ i of (p<sub>j</sub> + MaxRevenue(i − j)); MaxRevenue(0) = 0',
      recWrong: () => ['MaxRevenue(i) = p<sub>i</sub> + MaxRevenue(i − 1); MaxRevenue(0) = 0', 'MaxRevenue(i) = max(MaxRevenue(i − 1), MaxRevenue(i − 2)); MaxRevenue(0) = 0', 'MaxRevenue(i) = Σ<sub>j ≤ i</sub> (p<sub>j</sub> + MaxRevenue(i − j)); MaxRevenue(0) = 0', 'MaxRevenue(i) = min over j of (p<sub>j</sub> + MaxRevenue(i − j)); MaxRevenue(0) = 0'],
      solve(I) {
        const idx = range(0, I.n + 1), p = I.p;
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i === 0 ? { v: 0, deps: [], expr: 'MaxRevenue(0) = 0', base: true } : (() => { const c = range(1, i + 1).map(j => p[j - 1] + M[i - j]); const v = mx(c); return { v, deps: range(0, i), expr: `R(${i}) = max(${range(1, i + 1).map(j => `${p[j - 1]}+${M[i - j]}`).join(', ')}) = ${v}` }; })()));
      },
    },
    ski: {
      name: 'Ski jumps: take a jump, skip the next', letter: 'MaxHeight', base1: true,
      make() { const n = R.int(6, 9); return { n, H: range(n).map(() => R.int(1, 9)) }; },
      text: I => `Jumps 1..${I.n} have heights H = [${I.H.join(', ')}]. Taking jump i means you can't take jump i + 1. Maximize the total height.`,
      sub: 'MaxHeight(i) = the maximum total height using only jumps i through n',
      subWrong: ['MaxHeight(i) = H[i]', 'MaxHeight(i) = the maximum height using jumps 1 through i, ending with jump i', 'MaxHeight(i) = the number of jumps taken from i onward'],
      rec: () => 'MaxHeight(i) = max(H[i] + MaxHeight(i + 2), MaxHeight(i + 1)); MaxHeight(n + 1) = MaxHeight(n + 2) = 0',
      recWrong: () => ['MaxHeight(i) = H[i] + MaxHeight(i + 1); MaxHeight(n + 1) = 0', 'MaxHeight(i) = max(H[i] + MaxHeight(i + 1), MaxHeight(i + 2)); MaxHeight(n + 1) = 0', 'MaxHeight(i) = max(H[i], MaxHeight(i + 1)); MaxHeight(n + 1) = 0', 'MaxHeight(i) = max(H[i] + MaxHeight(i − 2), MaxHeight(i − 1)); MaxHeight(0) = 0'],
      solve(I) {
        const n = I.n, H = I.H, idx = range(1, n + 2), order = idx.slice().reverse();
        return Object.assign({ idx, dir: 'rl', ans: 1 }, run(order, (i, M) => i === n + 1 ? { v: 0, deps: [], expr: `MaxHeight(${n + 1}) = 0`, base: true } : (() => { const take = H[i - 1] + (i + 2 <= n + 1 ? M[i + 2] : 0), skip = M[i + 1]; return { v: Math.max(take, skip), deps: [i + 1, i + 2].filter(x => x <= n + 1), expr: `MaxHeight(${i}) = max(${H[i - 1]} + ${i + 2 <= n + 1 ? M[i + 2] : 0}, ${skip}) = ${Math.max(take, skip)}` }; })()));
      },
    },
    frog: {
      name: 'Frog crossing stones', letter: 'F', base1: true,
      make() { const n = R.int(6, 9); return { n, h: range(n).map(() => R.int(10, 60)) }; },
      text: I => `Stones 1..${I.n} have heights h = [${I.h.join(', ')}]. From stone i you can jump to i + 1 or i + 2, costing |h<sub>j</sub> − h<sub>i</sub>|. What is the minimum total cost from stone 1 to stone ${I.n}?`,
      sub: 'F(i) = the minimum total cost to get from stone 1 to stone i',
      subWrong: ['F(i) = |h<sub>i</sub> − h<sub>i−1</sub>|', 'F(i) = the minimum number of jumps to reach stone i', 'F(i) = the maximum cost to reach stone i'],
      rec: () => 'F(i) = min(F(i−1) + |h<sub>i</sub> − h<sub>i−1</sub>|, F(i−2) + |h<sub>i</sub> − h<sub>i−2</sub>|); F(1) = 0, F(2) = |h<sub>2</sub> − h<sub>1</sub>|',
      recWrong: () => ['F(i) = min(F(i−1), F(i−2)) + |h<sub>i</sub> − h<sub>i−1</sub>|; F(1) = 0', 'F(i) = F(i−1) + F(i−2); F(1) = 0, F(2) = 1', 'F(i) = max(F(i−1) + |h<sub>i</sub> − h<sub>i−1</sub>|, F(i−2) + |h<sub>i</sub> − h<sub>i−2</sub>|); F(1) = 0', 'F(i) = min(F(i+1) + |h<sub>i+1</sub> − h<sub>i</sub>|, F(i+2) + |h<sub>i+2</sub> − h<sub>i</sub>|); F(n) = 0'],
      solve(I) {
        const h = I.h, idx = range(1, I.n + 1);
        return Object.assign({ idx, dir: 'lr', ans: I.n }, run(idx, (i, M) => i === 1 ? { v: 0, deps: [], expr: 'F(1) = 0', base: true } : i === 2 ? { v: Math.abs(h[1] - h[0]), deps: [1], expr: `F(2) = |${h[1]} − ${h[0]}| = ${Math.abs(h[1] - h[0])}`, base: true } : (() => { const a = M[i - 1] + Math.abs(h[i - 1] - h[i - 2]), b = M[i - 2] + Math.abs(h[i - 1] - h[i - 3]); return { v: Math.min(a, b), deps: [i - 1, i - 2], expr: `F(${i}) = min(${M[i - 1]} + ${Math.abs(h[i - 1] - h[i - 2])}, ${M[i - 2]} + ${Math.abs(h[i - 1] - h[i - 3])}) = ${Math.min(a, b)}` }; })()));
      },
    },
    bowling: {
      name: 'Bowling for points (final exam)', letter: 'MaxPoints', base1: true,
      make() { const n = R.int(5, 7); return { n, P: range(n).map(() => R.int(-4, 9)) }; },
      text: I => `Pins 1..${I.n} have values P = [${I.P.join(', ')}]. Each ball can skip a pin, hit one pin i (scoring P[i]), or hit two adjacent pins i, i+1 (scoring P[i]·P[i+1]). Each pin is hit at most once. Maximize the score.`,
      sub: 'MaxPoints(i) = the maximum score obtainable from pins i through n',
      subWrong: ['MaxPoints(i) = P[i]·P[i+1]', 'MaxPoints(i) = the maximum score from pins 1 through i that hits pin i', 'MaxPoints(i) = the number of balls thrown at pins i..n'],
      rec: () => 'MaxPoints(i) = max(MaxPoints(i+1), P[i] + MaxPoints(i+1), P[i]·P[i+1] + MaxPoints(i+2)) (last option only if i &lt; n); MaxPoints(n+1) = 0',
      recWrong: () => ['MaxPoints(i) = P[i] + P[i]·P[i+1] + MaxPoints(i+2); MaxPoints(n+1) = 0', 'MaxPoints(i) = max(P[i] + MaxPoints(i+1), P[i]·P[i+1] + MaxPoints(i+2)); MaxPoints(n+1) = 0', 'MaxPoints(i) = max(MaxPoints(i+1), P[i]·P[i+1] + MaxPoints(i+1)); MaxPoints(n+1) = 0', 'MaxPoints(i) = max(MaxPoints(i−1), P[i] + MaxPoints(i−1), P[i]·P[i−1] + MaxPoints(i−2)); MaxPoints(0) = 0'],
      solve(I) {
        const n = I.n, P = I.P, idx = range(1, n + 2), order = idx.slice().reverse();
        return Object.assign({ idx, dir: 'rl', ans: 1 }, run(order, (i, M) => i === n + 1 ? { v: 0, deps: [], expr: `MaxPoints(${n + 1}) = 0`, base: true } : (() => { const opts = [M[i + 1], P[i - 1] + M[i + 1]]; if (i < n) opts.push(P[i - 1] * P[i] + M[i + 2]); const v = mx(opts); return { v, deps: [i + 1, i + 2].filter(x => x <= n + 1 && (x === i + 1 || i < n)), expr: `MaxPoints(${i}) = max(${opts.join(', ')}) = ${v}` }; })()));
      },
    },
  };
  const FAMS = Object.keys(FAM);
  function dpTable(sol, letter, o = {}) {
    return `<div class="arr big">${sol.idx.map(i => `<div class="cell ${o.cls ? o.cls(i) : ''}">${o.hide && o.hide(i) ? '?' : sol.M[i]}<span class="ix">${letter.length > 3 ? '' : letter}(${i})</span></div>`).join('')}</div>`;
  }
  /* WIS */
  function wisMake() {
    const n = 6; let iv = range(n).map(() => { const s = R.int(0, 13), L = R.int(2, 6); return { s, f: s + L, w: R.int(1, 9) }; });
    iv.sort((a, b) => a.f - b.f || a.s - b.s);
    const p = iv.map((x, i) => { let j = i - 1; while (j >= 0 && iv[j].f > x.s) j--; return j + 1; });
    const OPT = [0]; iv.forEach((x, i) => OPT.push(Math.max(x.w + OPT[p[i]], OPT[i])));
    return { iv, p, OPT };
  }
  function wisSVG(iv) {
    const W = 600, maxT = Math.max(...iv.map(x => x.f)), sc = (W - 70) / maxT; let s = `<svg viewBox="0 0 ${W} ${iv.length * 30 + 30}" class="graph" width="${W}">`;
    for (let t = 0; t <= maxT; t++) s += `<line x1="${50 + t * sc}" y1="4" x2="${50 + t * sc}" y2="${iv.length * 30 + 8}" style="stroke:var(--border)"/><text x="${50 + t * sc}" y="${iv.length * 30 + 20}" style="font-size:10px;fill:var(--muted)">${t}</text>`;
    iv.forEach((x, i) => { const y = 10 + i * 30; s += `<text x="20" y="${y + 9}" style="font-size:12px;font-weight:700;fill:var(--text)">${i + 1}</text><rect x="${50 + x.s * sc}" y="${y}" width="${(x.f - x.s) * sc}" height="18" rx="5" style="fill:var(--hl2);stroke:var(--accent)"/><text x="${50 + (x.s + x.f) / 2 * sc}" y="${y + 9}" style="font-size:11px;font-weight:700;fill:var(--text)">w=${x.w}</text>`; });
    return s + '</svg>';
  }
  /* meaningless recurrences */
  function weird() {
    const n = R.int(6, 8), H = range(n).map(() => R.int(1, 9)), fwd = R.chance(0.5), op = R.pick(['min', 'max']), alpha = R.int(1, 3), gap = R.pick([2, 3]);
    const b = [R.int(-5, 9), R.int(-5, 9), R.int(-5, 9)];
    const name = fwd ? 'huh' : 'doh';
    const f = {};
    let def, loopRight, loopWrong;
    if (fwd) {
      def = `${name}(i) = { ${b[0]} if i = 1; ${b[1]} if i = 2; ${b[2]} if i = 3; ${op}(${alpha}·H[i] + ${name}(i−1), ${name}(i−${gap})) if i &gt; 3 }`;
      f[1] = b[0]; f[2] = b[1]; f[3] = b[2]; for (let i = 4; i <= n; i++) f[i] = Math[op](alpha * H[i - 1] + f[i - 1], f[i - gap]);
      loopRight = 'for i = 4 to n'; loopWrong = ['for i = n − 3 down to 1', 'for i = n down to 4', 'for i = 1 to n − 3'];
    } else {
      def = `${name}(i) = { ${b[0]} if i = n; ${b[1]} if i = n−1; ${b[2]} if i = n−2; ${op}(${alpha}·H[i] + ${name}(i+1), ${name}(i+${gap})) if i &lt; n−2 }`;
      f[n] = b[0]; f[n - 1] = b[1]; f[n - 2] = b[2]; for (let i = n - 3; i >= 1; i--) f[i] = Math[op](alpha * H[i - 1] + f[i + 1], f[i + gap]);
      loopRight = 'for i = n − 3 down to 1'; loopWrong = ['for i = 4 to n', 'for i = 1 to n − 3', 'for i = n down to 4'];
    }
    const target = fwd ? n : 1;
    return { n, H, fwd, def, f, name, loopRight, loopWrong, target };
  }

  defUnit({
    id: 'dp', num: 7, exam: 1, title: 'Dynamic programming (1D)', sub: 'Four steps: subproblem, recurrence, memo order, pseudocode, across many classic problems',
    learn: `
<h2>What gets asked</h2>
<div class="box">Exams split the four steps into separate questions: (1) write the <b>English subproblem definition</b>, (2) write the <b>recurrence with base cases</b>, (3) say <b>how to memoize</b> (array size and fill direction), (4) finish the <b>pseudocode</b>. There's also “evaluate this meaningless recurrence” (huh/doh) and HW-style problems (digit sums, longest monotone path).</div>
<h2>The four steps</h2>
<ol><li><b>Subproblem in English:</b> name it, give its parameters, and say exactly what it returns. “Let MinCost(i) be the minimum total cost of traveling from mile 1 to mile i, including the hotel at mile i.” Then say <b>which call answers the original problem</b> (MinCost(n)? MaxHeight(1)?).</li>
<li><b>Recurrence:</b> think about the <b>last (or first) decision</b>: what options exist, and what subproblem remains after each? Combine them with min/max/sum/OR. Base cases cover every index the recursive case can't handle.</li>
<li><b>Memoize:</b> a 1D array indexed like the subproblem. Fill in an order where every dependency is already computed. If M[i] depends on smaller i, fill left to right. If on larger i, right to left. (Formally: a reverse topological order of the dependency graph.)</li>
<li><b>Pseudocode:</b> fill the base cases, run a loop in the chosen direction applying the recurrence, then return the answer cell.</li></ol>
<p><b>Runtime</b> = (number of subproblems) × (work per subproblem): O(n) for 1–2 options, O(n²) for rod cutting.</p>
<h2>Family cheat sheet</h2>
<table><tr><th>Problem</th><th>Recurrence</th><th>Fill</th><th>Answer</th></tr>
<tr><td>Fibonacci</td><td>F(n) = F(n−1) + F(n−2), F(0)=0, F(1)=1</td><td>→</td><td>F(n)</td></tr>
<tr><td>Stairs (1 or 2)</td><td>W(i) = W(i−1) + W(i−2), W(0)=1</td><td>→</td><td>W(n)</td></tr>
<tr><td>Min-cost stairs</td><td>C(i) = min(C(i−1)+cost[i−1], C(i−2)+cost[i−2]), C(0)=C(1)=0</td><td>→</td><td>C(n)</td></tr>
<tr><td>Coins {1,3,4}</td><td>MC(i) = 1 + min(MC(i−1), MC(i−3), MC(i−4)), MC(0)=0</td><td>→</td><td>MC(n)</td></tr>
<tr><td>Hotel trip (1–2 miles)</td><td>MinCost(i) = H[i] + min(MinCost(i−1), MinCost(i−2)), MinCost(1)=0</td><td>→</td><td>MinCost(n)</td></tr>
<tr><td>1–2 digit terms</td><td>MS(i) = max(MS(i−1)+A[i], MS(i−2)+10A[i−1]+A[i])</td><td>→</td><td>MS(n)</td></tr>
<tr><td>Rod cutting</td><td>R(i) = max<sub>j</sub> p<sub>j</sub> + R(i−j), R(0)=0</td><td>→</td><td>R(n)</td></tr>
<tr><td>Ski jumps / house robber</td><td>MH(i) = max(H[i] + MH(i+2), MH(i+1)), MH(n+1)=MH(n+2)=0</td><td>←</td><td>MH(1)</td></tr>
<tr><td>Bowling</td><td>MP(i) = max(MP(i+1), P[i]+MP(i+1), P[i]P[i+1]+MP(i+2))</td><td>←</td><td>MP(1)</td></tr>
<tr><td>Weighted interval scheduling</td><td>OPT(i) = max(w<sub>i</sub> + OPT(p(i)), OPT(i−1)), OPT(0)=0</td><td>→</td><td>OPT(n)</td></tr>
<tr><td>Longest monotone path from k (HW11)</td><td>LP(i) = max over j with X[j]&gt;X[i], Y[j]&gt;Y[i] of Length(i,j) + LP(j); 0 if none</td><td>by decreasing x</td><td>LP(k)</td></tr></table>
<div class="box warn"><b>Traps:</b> missing base cases for small indices (MinCost(2), F(2)). Filling in the wrong direction. Returning M[1] when the answer is M[n] (or vice versa). <b>Greedy is not DP:</b> with coins {1,3,4} and n = 6, greedy gives 4+1+1 (3 coins) but the optimum is 3+3 (2 coins).</div>
<h2>Weighted interval scheduling</h2>
<p>Sort by finish time. p(i) = the largest index j &lt; i whose interval finishes by the time i starts (0 if none). Either take i (w<sub>i</sub> + OPT(p(i))) or skip it (OPT(i−1)).</p>`,
    explore: [
      {
        title: 'Memo-table animator', desc: 'Each step fills one cell. The yellow cells are the ones it reads, and the formula shows the computation. This is exactly what your loop does.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="fam">${FAMS.map(k => `<option value="${k}">${FAM[k].name}</option>`).join('')}</select><button class="btn sm newi">🎲 New instance</button><button class="btn sm primary step">Fill next cell ▶</button><button class="btn sm all">Fill all</button><button class="btn sm reset">Reset</button></div><div class="stmt"></div><div class="tb"></div><div class="out"></div>`;
          let fam, I, sol, k = 0;
          const draw = () => {
            const done = new Set(sol.steps.slice(0, k).map(s => s.i)); const cur = k > 0 ? sol.steps[k - 1] : null;
            $('.tb', el).innerHTML = dpTable(sol, fam.letter, { hide: i => !done.has(i), cls: i => [cur && cur.i === i ? 'cur m' : '', cur && cur.deps.includes(i) ? 'dep' : '', done.has(i) && !(cur && cur.i === i) ? 'done' : '', k === sol.steps.length && i === sol.ans ? 'ans' : ''].join(' ') });
            $('.out', el).innerHTML = `<p>${cur ? cur.expr : 'Press “Fill next cell”. Fill order: ' + (sol.dir === 'lr' ? 'left → right' : 'right → left')}</p>${k === sol.steps.length ? `<p class="good">Answer = ${fam.letter}(${sol.ans}) = ${sol.M[sol.ans]}</p>` : ''}<p class="small muted">Recurrence: ${fam.rec(I)}</p>`;
          };
          const fresh = () => { fam = FAM[$('.fam', el).value]; I = fam.make(); sol = fam.solve(I); k = 0; $('.stmt', el).innerHTML = `<p>${fam.text(I)}</p><p class="small"><b>Subproblem:</b> ${fam.sub}</p>`; draw(); };
          $('.fam', el).onchange = fresh; $('.newi', el).onclick = fresh;
          $('.step', el).onclick = () => { if (k < sol.steps.length) k++; draw(); };
          $('.all', el).onclick = () => { k = sol.steps.length; draw(); };
          $('.reset', el).onclick = () => { k = 0; draw(); };
          fresh();
        }
      },
      {
        title: 'Why memoize: Fibonacci call counts', desc: 'The naive recursion tree recomputes the same subproblems over and over. The colors show repeats of the same argument.',
        mount(el) {
          el.innerHTML = `<div class="controls">${slider('n =', 2, 7, 6)}</div><div class="vis"></div><div class="out"></div>`;
          const cols = ['h1', 'h2', 'h3', 'h4', 'h5', '', 'h1', 'h2'];
          const upd = n => {
            const nodes = []; const W = 680;
            const build = (k, x, y, span, par) => { const id = nodes.length; nodes.push({ k, x, y, par }); if (k >= 2) { build(k - 1, x - span / 2, y + 48, span / 2, id); build(k - 2, x + span / 2, y + 48, span / 2, id); } };
            build(n, W / 2, 20, W / 4.2, -1);
            const H = Math.max(...nodes.map(d => d.y)) + 24;
            let s = `<svg viewBox="0 0 ${W} ${H}" class="graph" width="${W}">`;
            nodes.forEach(d => { if (d.par >= 0) { const p = nodes[d.par]; s += `<line class="edge" x1="${p.x}" y1="${p.y}" x2="${d.x}" y2="${d.y}"/>`; } });
            nodes.forEach(d => { s += `<g class="node ${cols[d.k]}"><circle cx="${d.x}" cy="${d.y}" r="${n > 6 ? 10 : 13}"/><text x="${d.x}" y="${d.y}" style="font-size:${n > 6 ? 9 : 11}px">f${d.k}</text></g>`; });
            $('.vis', el).innerHTML = s + '</svg>';
            const calls = k => { const a = [1, 1]; for (let i = 2; i <= k; i++) a[i] = a[i - 1] + a[i - 2] + 1; return a[k]; };
            $('.out', el).innerHTML = `<p>Naive calls for fibo(${n}): <b>${nodes.length}</b>; with memoization only <b>${n + 1}</b> distinct subproblems.</p><table class="tbl"><tr><th>n</th>${[10, 20, 30, 40].map(x => `<th>${x}</th>`).join('')}</tr><tr><td>naive calls</td>${[10, 20, 30, 40].map(x => `<td>${calls(x).toLocaleString()}</td>`).join('')}</tr><tr><td>memoized</td>${[10, 20, 30, 40].map(x => `<td>${x + 1}</td>`).join('')}</tr></table><p class="small muted">T(n) = T(n−1) + T(n−2) + 1 grows like φ<sup>n</sup> ≈ 1.618<sup>n</sup>. Memoized, it's Θ(n).</p>`;
          };
          bindSlider($('label', el), upd); upd(6);
        }
      },
      {
        title: 'Greedy vs DP for coins', desc: 'Greedy (always take the largest coin that fits) can fail. Find amounts where it does.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">Coins <select class="D"><option>1,3,4</option><option>1,5,6</option><option>1,4,5</option><option>1,5,10,25</option><option>1,7,10</option></select></label></div><div class="out"></div>`;
          const upd = () => {
            const D = $('.D', el).value.split(',').map(Number); const N = 30; const mc = [0]; for (let i = 1; i <= N; i++) mc[i] = 1 + Math.min(...D.filter(d => d <= i).map(d => mc[i - d]));
            const gr = i => { let c = 0; for (const d of D.slice().sort((a, b) => b - a)) { c += Math.floor(i / d); i %= d; } return c; };
            $('.out', el).innerHTML = `<div class="arr">${range(1, N + 1).map(i => `<div class="cell ${gr(i) > mc[i] ? 'm' : ''}">${mc[i]}/${gr(i)}<span class="ix">${i}</span></div>`).join('')}</div><p class="small">Each cell shows DP/greedy coin counts. Highlighted cells are where greedy is wrong.</p>`;
          };
          $('.D', el).onchange = upd; upd();
        }
      },
    ],
    practice: [
      {
        id: 'answer', title: 'Solve a DP problem (final answer)', gen() {
          const key = R.pick(FAMS), fam = FAM[key], I = fam.make(), sol = fam.solve(I);
          return { prompt: `<p>${fam.text(I)}</p>`, parts: [{ type: 'fields', q: '', fields: [{ label: 'Answer =', w: 6, answer: String(sol.M[sol.ans]), check: ck.int(sol.M[sol.ans]) }] }], solution: `<p><b>Subproblem:</b> ${fam.sub}.<br><b>Recurrence:</b> ${fam.rec(I)}</p>${dpTable(sol, fam.letter, { cls: i => i === sol.ans ? 'ans' : '' })}<div class="log">${sol.steps.map(s => `<div>${s.expr}</div>`).join('')}</div>` };
        }
      },
      {
        id: 'table', title: 'Fill the memo table', gen() {
          const key = R.pick(FAMS.filter(k => k !== 'rod' || R.chance(0.5))), fam = FAM[key], I = fam.make(), sol = fam.solve(I);
          return { prompt: `<p>${fam.text(I)}</p><p><b>Subproblem:</b> ${fam.sub}.<br><b>Recurrence:</b> ${fam.rec(I)}</p><p>Fill in every entry of the memo array.</p>`, parts: [{ type: 'fields', q: '', fields: sol.idx.map(i => ({ label: `${fam.letter}(${i})`, w: 4, answer: String(sol.M[i]), check: ck.int(sol.M[i]) })) }], solution: `<div class="log">${sol.steps.map(s => `<div>${s.expr}</div>`).join('')}</div><p>Answer: ${fam.letter}(${sol.ans}) = ${sol.M[sol.ans]}</p>` };
        }
      },
      {
        id: 'steps', title: 'The four steps (subproblem → recurrence → order → answer)', gen() {
          const key = R.pick(FAMS), fam = FAM[key], I = fam.make(), sol = fam.solve(I);
          const ansLab = `${fam.letter}(${sol.ans === 1 ? '1' : sol.ans === 0 ? '0' : 'n'})`;
          const ansOpts = [...new Set([`${fam.letter}(n)`, `${fam.letter}(1)`, `${fam.letter}(0)`, `${fam.letter}(n − 1)`, `${fam.letter}(n + 1)`])];
          return {
            prompt: `<p>${fam.text(I)}</p>`,
            parts: [mcPart('1. Which English subproblem definition works?', fam.sub, fam.subWrong), mcPart('2. Which recurrence is correct?', fam.rec(I), fam.recWrong(I)), mcFixed('3. In what order should the memo array be filled?', ['Left to right (increasing i)', 'Right to left (decreasing i)'], sol.dir === 'lr' ? 0 : 1), mcPart('4. Which entry answers the original problem?', ansLab, ansOpts), { type: 'fields', q: '5. Compute it.', fields: [{ label: 'Answer =', w: 6, answer: String(sol.M[sol.ans]), check: ck.int(sol.M[sol.ans]) }] }],
            solution: `<div class="log">${sol.steps.map(s => `<div>${s.expr}</div>`).join('')}</div>`
          };
        }
      },
      {
        id: 'weird', title: 'Meaningless recurrence (huh / doh)', gen() {
          const w = weird();
          return {
            prompt: `<p>Given an array H[1..n] with n = ${w.n}: H = [${w.H.join(', ')}], consider</p><p><b>${w.def}</b></p>`,
            parts: [mcFixed(`To memoize ${w.name}, fill the array`, ['Left to right (increasing i)', 'Right to left (decreasing i)'], w.fwd ? 0 : 1), mcPart('Which loop header computes the recursive cases?', w.loopRight, w.loopWrong), mcPart('Which entry should the algorithm return to get the final answer?', `M[${w.fwd ? 'n' : '1'}]`, ['M[1]', 'M[n]', 'M[n − 2]', 'M[3]', 'M[0]']), { type: 'fields', q: `Compute ${w.name}(${w.target}).`, fields: [{ label: `${w.name}(${w.target}) =`, w: 5, answer: String(w.f[w.target]), check: ck.int(w.f[w.target]) }] }],
            solution: `<div class="arr">${range(1, w.n + 1).map(i => `<div class="cell ${i === w.target ? 'ans' : ''}">${w.f[i]}<span class="ix">${i}</span></div>`).join('')}</div><p>${w.fwd ? 'Each value depends on smaller indices, so fill left to right from the base cases at 1..3.' : 'Each value depends on larger indices, so fill right to left from the base cases at n, n−1, n−2.'}</p>`
          };
        }
      },
      {
        id: 'wis', title: 'Weighted interval scheduling: p(i) and OPT', gen() {
          const { iv, p, OPT } = wisMake();
          return {
            prompt: `<p>Intervals are sorted by finish time (an interval can start exactly when another finishes). Maximize the total weight of non-overlapping intervals.</p>${wisSVG(iv)}<p class="small">${iv.map((x, i) => `${i + 1}: [${x.s}, ${x.f}] w=${x.w}`).join(' · ')}</p>`,
            parts: [{ type: 'fields', q: 'p(i) = the largest j &lt; i with f<sub>j</sub> ≤ s<sub>i</sub> (0 if none):', fields: iv.map((x, i) => ({ label: `p(${i + 1})`, w: 2, answer: String(p[i]), check: ck.int(p[i]) })) },
            { type: 'fields', q: 'OPT(i) = max(w<sub>i</sub> + OPT(p(i)), OPT(i−1)), with OPT(0) = 0:', fields: iv.map((x, i) => ({ label: `OPT(${i + 1})`, w: 3, answer: String(OPT[i + 1]), check: ck.int(OPT[i + 1]) })) }],
            solution: `<div class="log">${iv.map((x, i) => `<div>OPT(${i + 1}) = max(${x.w} + OPT(${p[i]}) = ${x.w + OPT[p[i]]}, OPT(${i}) = ${OPT[i]}) = ${OPT[i + 1]}</div>`).join('')}</div>`
          };
        }
      },
      {
        id: 'greedy', title: 'Does greedy work here?', gen() {
          const want = R.chance(0.5); let D, n, mc, g;
          for (let t = 0; t < 200; t++) {
            D = R.pick([[1, 3, 4], [1, 5, 6], [1, 4, 5], [1, 5, 10, 25], [1, 7, 10], [1, 6, 9]]); n = R.int(5, 20);
            mc = [0]; for (let i = 1; i <= n; i++) mc[i] = 1 + Math.min(...D.filter(d => d <= i).map(d => mc[i - d]));
            let r = n; g = 0; for (const d of D.slice().sort((a, b) => b - a)) { g += Math.floor(r / d); r %= d; }
            if ((g === mc[n]) === want) break;
          }
          return { prompt: `<p>Coins: {${D.join(', ')}}. Amount n = ${n}.</p>`, parts: [YN('Does greedy (repeatedly take the largest coin ≤ remaining) use the minimum number of coins?', g === mc[n]), { type: 'fields', q: 'Minimum number of coins:', fields: [{ label: '', w: 3, answer: String(mc[n]), check: ck.int(mc[n]) }] }], solution: `<p>Greedy uses ${g} coins and the DP optimum is ${mc[n]}.</p>` };
        }
      },
    ],
  });
})();
