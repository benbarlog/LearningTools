/* UNIT 2 — Stable matching */
const SM = (() => {
  const hn = i => `h<sub>${i + 1}</sub>`, sn = j => `s<sub>${j + 1}</sub>`;
  const gen = n => ({ n, H: range(n).map(() => R.perm(n)), S: range(n).map(() => R.perm(n)) });
  const ranks = P => P.map(l => { const r = []; l.forEach((x, i) => r[x] = i); return r; });
  // proposer-side GS. returns match for proposers (p -> q) and event log
  function gs(P, Q) {
    const n = P.length, rQ = ranks(Q), next = new Array(n).fill(0), mP = new Array(n).fill(-1), mQ = new Array(n).fill(-1), log = [];
    for (;;) {
      const p = mP.findIndex((m, i) => m < 0 && next[i] < n);
      if (p < 0) break;
      const q = P[p][next[p]++];
      if (mQ[q] < 0) { mP[p] = q; mQ[q] = p; log.push({ p, q, t: 'accept' }); }
      else if (rQ[q][p] < rQ[q][mQ[q]]) { const d = mQ[q]; mP[d] = -1; mP[p] = q; mQ[q] = p; log.push({ p, q, t: 'swap', d }); }
      else log.push({ p, q, t: 'reject', keep: mQ[q] });
    }
    return { m: mP, log, next };
  }
  const hosp = I => gs(I.H, I.S).m;
  const stud = I => { const mS = gs(I.S, I.H).m; const mH = []; mS.forEach((h, s) => mH[h] = s); return mH; };
  function blocking(I, mH) {
    const rH = ranks(I.H), rS = ranks(I.S), mS = []; mH.forEach((s, h) => mS[s] = h);
    const out = [];
    for (let h = 0; h < I.n; h++) for (let s = 0; s < I.n; s++) if (mH[h] !== s && rH[h][s] < rH[h][mH[h]] && rS[s][h] < rS[s][mS[s]]) out.push([h, s]);
    return out;
  }
  function perms(n) { if (n === 0) return [[]]; const out = []; perms(n - 1).forEach(p => { for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]); }); return out; }
  const allStable = I => perms(I.n).filter(m => blocking(I, m).length === 0);
  const mStr = mH => '{' + mH.map((s, h) => `(${hn(h)}, ${sn(s)})`).join(', ') + '}';
  function table(I, o = {}) {
    const n = I.n, th = range(n).map(k => `<th>${['1st', '2nd', '3rd', '4th', '5th', '6th'][k]}</th>`).join('');
    const mH = o.m || [], mS = []; mH.forEach((s, h) => { if (s >= 0) mS[s] = h; });
    const blkH = new Set((o.blk || []).map(([h, s]) => h + ',' + s));
    const rowH = h => `<tr><th>${hn(h)}</th>${I.H[h].map((s, k) => { let c = ''; if (mH[h] === s) c = 'mt'; else if (blkH.has(h + ',' + s)) c = 'blk'; else if (o.crossH && k < o.crossH[h]) c = 'x'; if (o.curH === h && o.crossH && k === o.crossH[h] - 1) c += ' cur'; return `<td class="${c}">${sn(s)}</td>`; }).join('')}</tr>`;
    const rowS = s => `<tr><th>${sn(s)}</th>${I.S[s].map((h, k) => { let c = ''; if (mS[s] === h) c = 'mt'; else if (blkH.has(h + ',' + s)) c = 'blk'; if (o.crossS && k < o.crossS[s]) c += ' x'; return `<td class="${c}">${hn(h)}</td>`; }).join('')}</tr>`;
    return `<div class="row"><table class="prefs"><tr><th>${o.pLabel || 'Hospital'}</th>${th}</tr>${range(n).map(rowH).join('')}</table><table class="prefs"><tr><th>${o.qLabel || 'Student'}</th>${th}</tr>${range(n).map(rowS).join('')}</table></div>`;
  }
  const logLine = (e, P = hn, Q = sn) => e.t === 'accept' ? `${P(e.p)} proposes to ${Q(e.q)}: ${Q(e.q)} is free, so she accepts.`
    : e.t === 'swap' ? `${P(e.p)} proposes to ${Q(e.q)}: ${Q(e.q)} prefers ${P(e.p)} to ${P(e.d)}, so she swaps and ${P(e.d)} becomes free.`
      : `${P(e.p)} proposes to ${Q(e.q)}: ${Q(e.q)} prefers her current ${P(e.keep)}, so she rejects.`;
  return { gen, gs, hosp, stud, blocking, allStable, mStr, table, logLine, hn, sn, ranks };
})();

(() => {
  const { hn, sn } = SM;
  const CONCEPTS = [
    ['Gale–Shapley always terminates with a stable matching.', true, 'Each hospital proposes to each student at most once (≤ n² proposals). The output is perfect, and any blocking pair (h,s) is impossible because h would have proposed to s before its partner, and s only ever trades up.'],
    ['In hospital-proposing GS, once a student is matched she never becomes unmatched.', true, 'A student only switches when a better hospital proposes. She is never left alone.'],
    ['In hospital-proposing GS, once a hospital is matched it never becomes unmatched.', false, 'A hospital can be dumped when its student gets a better proposal.'],
    ['There are inputs on which GS makes only n proposals.', true, 'If every hospital has a different first choice, everyone is matched after the first n proposals. That is the best case, Θ(n).'],
    ['There are inputs on which GS makes Θ(n²) proposals.', true, 'With adversarial preferences, almost every hospital goes deep down its list. Worst case Θ(n²).'],
    ['There are inputs on which GS takes Θ(n³) time (with O(1) “does s prefer h to h′” lookups).', false, 'At most n² proposals, each O(1) with a ranking array, so the worst case is O(n²).'],
    ['If h ranks s first and s ranks h first, then (h, s) is in every stable matching.', true, 'If they weren\'t matched together, each prefers the other to their partner. That is a blocking pair.'],
    ['Every stable matching contains a pair who rank each other first.', false, 'Preferences may have no mutual first choices at all, yet a stable matching always exists.'],
    ['In every instance there is a stable matching containing a pair (h, s) who rank each other first.', false, 'Counterexample: h₁: s₁ s₂, h₂: s₂ s₁, s₁: h₂ h₁, s₂: h₁ h₂. No mutual first choices exist.'],
    ['A stable matching always exists for the roommates / canoe-pair problem (one group, everyone ranks everyone else).', false, 'Counterexample with 4 people: A, B, C each rank D last and like each other in a cycle (A: B C D, B: C A D, C: A B D). Whoever gets D forms a blocking pair with someone who prefers them.'],
    ['Hospital-proposing GS gives every hospital its best partner over all stable matchings.', true, 'Hospital-optimal (and student-pessimal).'],
    ['Hospital-proposing GS gives every student her best partner over all stable matchings.', false, 'It is student-pessimal: each student gets her worst stable partner.'],
    ['The order in which free hospitals propose can change GS\'s output.', false, 'The output is always the hospital-optimal stable matching, regardless of order.'],
    ['During GS, a hospital\'s partner only gets worse (or stays the same) over time.', true, 'Hospitals propose down their lists.'],
    ['During GS, a student\'s partner only gets better (or stays the same) over time.', true, 'Students only accept upgrades.'],
    ['If hospital-proposing and student-proposing GS return the same matching, the stable matching is unique.', true, 'Every stable matching is “between” the hospital-optimal and student-optimal ones, so if those coincide there is only one. This is the O(n²) algorithm for HW1 problem 3.'],
    ['A hospital may propose to the same student twice in GS.', false, 'It works through its list once, never repeating.'],
    ['“Simplified GS” (each free hospital takes its favorite still-unmatched student, no swaps) always returns a stable matching.', false, 'It ignores students\' preferences, e.g. h₁, h₂ both prefer s₁, s₁ prefers h₂, but h₁ takes s₁ first. Then (h₂, s₁) blocks.'],
    ['If every hospital gets its first choice, the matching is stable.', true, 'No hospital prefers anyone over its partner, so there can be no blocking pair.'],
    ['A perfect matching with no blocking pair is stable by definition.', true, 'Stable = perfect + no unstable pair.'],
  ];
  function stablePrompt(I, M) { return `<p>Preference lists for the hospital/student matching problem:</p>${SM.table(I)}<p>Matching <b>M = ${SM.mStr(M)}</b></p>`; }

  defUnit({
    id: 'sm', num: 2, exam: 1, title: 'Stable matching', sub: 'Blocking pairs, Gale–Shapley traces, uniqueness, runtime, variants',
    learn: `
<h2>What gets asked</h2>
<div class="box"><b>Every exam:</b> (1) Is this matching stable, and why? (2) Circle all the unstable pairs. (3) What does Gale–Shapley return? (4) True/false facts about GS. (5) Best/worst-case number of iterations. (6) Homework: re-define for a variant (canoe pairs = roommates) and decide whether a stable matching always exists, or test whether the stable matching is unique.</div>
<h2>Definitions</h2>
<p><b>Input:</b> n hospitals and n students. Each ranks every member of the other side in a strict order.<br><b>Output:</b> a <b>perfect matching</b> M (everyone matched exactly once) with <b>no unstable (blocking) pair</b>.</p>
<p><b>(h, s) is unstable for M</b> ⇔ h and s are not matched to each other, h prefers s to M(h), <i>and</i> s prefers h to M(s). Both conditions are required.</p>
<h2>Gale–Shapley (hospitals propose)</h2>
${code(`while some hospital h is unmatched and hasn't proposed to everyone:
    s = first student on h's list h hasn't proposed to
    if s is unmatched:           match (h, s)
    else if s prefers h to h':   unmatch (h', s); match (h, s)    // h' becomes free
    else:                        s rejects h`)}
<ul><li><b>Iterations = proposals ≤ n²</b>: each hospital proposes to each student at most once. Best case is n (all first choices distinct). Time is O(n²) using a ranking (inverse) array so “does s prefer h to h′?” is O(1).</li>
<li>Students, once matched, stay matched and only trade up. Hospitals go down their lists and can be dumped.</li>
<li>The output is <b>hospital-optimal and student-pessimal</b>, and it doesn't depend on proposal order.</li>
<li><b>Uniqueness test:</b> run GS both ways (hospitals propose, students propose). The stable matching is unique ⇔ both runs give the same matching. O(n²).</li></ul>
<h2>Speed method: checking stability in under a minute</h2>
<div class="box good">For each hospital h, look only at the students <b>to the left of h's partner</b> in h's row (the ones h prefers). For each such s, look at s's row: is h to the <b>left</b> of s's partner? If yes, (h, s) blocks. Hospitals matched to their first choice can be skipped entirely.</div>
<h2>Variants</h2>
<ul><li><b>Canoe pairs / roommates:</b> one set of 2n people, each ranks all the others. Output: a perfect matching with no two people who prefer each other to their partners. A stable matching <b>need not exist</b> (A: B C D, B: C A D, C: A B D, D: anything).</li>
<li>Mutual first choices must be matched in <i>every</i> stable matching, but they need not exist.</li></ul>`,
    explore: [
      {
        title: 'Gale–Shapley stepper', desc: 'Step through proposals. Crossed-out entries are students already proposed to, green is the current match. Switch who proposes to see hospital-optimal vs student-optimal.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">n <select class="n"><option>3</option><option selected>4</option><option>5</option></select></label>
            <label class="inline">Proposers <select class="side"><option value="h">Hospitals</option><option value="s">Students</option></select></label>
            <button class="btn sm newi">🎲 New preferences</button><button class="btn sm step primary">Step ▶</button><button class="btn sm run">Run to end</button><button class="btn sm reset">Reset</button></div>
            <div class="tbl"></div><div class="status"></div><div class="log"></div>`;
          let I = SM.gen(4), k = 0, res;
          const compute = () => { const side = $('.side', el).value; res = side === 'h' ? SM.gs(I.H, I.S) : SM.gs(I.S, I.H); };
          const draw = () => {
            const side = $('.side', el).value, n = I.n;
            const mP = new Array(n).fill(-1), mQ = new Array(n).fill(-1), cnt = new Array(n).fill(0);
            let cur = -1;
            res.log.slice(0, k).forEach(e => { cnt[e.p]++; cur = e.p; if (e.t !== 'reject') { if (e.t === 'swap') mP[e.d] = -1; mP[e.p] = e.q; mQ[e.q] = e.p; } });
            let mH;
            if (side === 'h') mH = mP; else { mH = new Array(n).fill(-1); mP.forEach((h, s) => { if (h >= 0) mH[h] = s; }); }
            const opt = side === 'h' ? { m: mH, crossH: cnt, curH: cur } : { m: mH, crossS: cnt };
            $('.tbl', el).innerHTML = SM.table(I, opt);
            const P = side === 'h' ? hn : sn, Q = side === 'h' ? sn : hn;
            $('.log', el).innerHTML = res.log.slice(0, k).map((e, i) => `<div class="${i === k - 1 ? 'last' : ''}">${i + 1}. ${SM.logLine(e, P, Q)}</div>`).join('') || '<div class="muted">Press Step.</div>';
            $('.log', el).scrollTop = 1e9;
            const finished = k >= res.log.length;
            const blk = finished ? SM.blocking(I, side === 'h' ? res.m : (() => { const m = []; res.m.forEach((h, s) => m[h] = s); return m; })()) : null;
            $('.status', el).innerHTML = `<p>Proposals so far: <b>${k}</b> of ${res.log.length}. ${finished ? `<span class="good">Done. Stable ✓ (${blk.length} blocking pairs).</span> Hospital-proposing and student-proposing results are ${SM.hosp(I).join() === SM.stud(I).join() ? '<b>the same</b>, so the stable matching is <b>unique</b>.' : '<b>different</b>, so there are multiple stable matchings.'} Total stable matchings: ${SM.allStable(I).length}.` : ''}</p>`;
          };
          const reset = () => { k = 0; compute(); draw(); };
          $('.newi', el).onclick = () => { I = SM.gen(+$('.n', el).value); reset(); };
          $('.n', el).onchange = $('.newi', el).onclick;
          $('.side', el).onchange = reset;
          $('.step', el).onclick = () => { if (k < res.log.length) k++; draw(); };
          $('.run', el).onclick = () => { k = res.log.length; draw(); };
          $('.reset', el).onclick = reset;
          reset();
        }
      },
      {
        title: 'Matching builder: find the blocking pairs', desc: 'Choose a partner for each hospital. Blocking pairs show up in red in both tables, which trains your eye for the exam “circle the unstable pairs” question.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newi">🎲 New preferences</button><button class="btn sm gsbtn">Fill with GS result</button></div><div class="sel controls"></div><div class="tbl"></div><div class="out"></div>`;
          let I = SM.gen(4), M = range(4);
          const draw = () => {
            $('.sel', el).innerHTML = range(I.n).map(h => `<label class="inline">${hn(h)} ↔ <select data-h="${h}">${range(I.n).map(s => `<option value="${s}" ${M[h] === s ? 'selected' : ''}>s${s + 1}</option>`).join('')}</select></label>`).join('');
            $$('.sel select', el).forEach(x => x.onchange = () => { const h = +x.dataset.h, s = +x.value; const other = M.indexOf(s); M[other] = M[h]; M[h] = s; draw(); });
            const blk = SM.blocking(I, M);
            $('.tbl', el).innerHTML = SM.table(I, { m: M, blk });
            $('.out', el).innerHTML = blk.length ? `<p class="bad">Unstable. Blocking pairs: ${blk.map(([h, s]) => `(${hn(h)}, ${sn(s)})`).join(', ')}</p><p class="small muted">For each: ${hn(blk[0][0])} prefers ${sn(blk[0][1])} to ${sn(M[blk[0][0]])}, and ${sn(blk[0][1])} prefers ${hn(blk[0][0])} to ${hn(M.indexOf(blk[0][1]))}.</p>` : `<p class="good">Stable: no blocking pairs.</p>`;
          };
          $('.newi', el).onclick = () => { I = SM.gen(4); M = R.perm(4); draw(); };
          $('.gsbtn', el).onclick = () => { M = SM.hosp(I); draw(); };
          draw();
        }
      }
    ],
    practice: [
      {
        id: 'stable', title: 'Is this matching stable? (+ find blocking pairs)', gen() {
          const n = R.int(3, 5), I = SM.gen(n), st = SM.allStable(I);
          const M = R.chance(0.4) ? R.pick(st) : R.perm(n);
          const blk = SM.blocking(I, M);
          const parts = [YN('Is M stable?', !blk.length)];
          if (blk.length) {
            const non = []; for (let h = 0; h < n; h++) for (let s = 0; s < n; s++) if (M[h] !== s && !blk.some(b => b[0] === h && b[1] === s)) non.push([h, s]);
            const opts = R.shuffle([...blk.slice(0, 4), ...R.sample(non, Math.max(2, 6 - Math.min(blk.length, 4)))]);
            parts.push({ type: 'multi', q: 'Select <b>all</b> unstable (blocking) pairs in this list.', options: opts.map(([h, s]) => `(${hn(h)}, ${sn(s)})`), answer: opts.map((p, i) => blk.some(b => b[0] === p[0] && b[1] === p[1]) ? i : -1).filter(i => i >= 0) });
          }
          const mS = []; M.forEach((s, h) => mS[s] = h);
          return {
            prompt: stablePrompt(I, M), parts,
            solution: blk.length ? `<p>Blocking pairs: ${blk.map(([h, s]) => `(${hn(h)}, ${sn(s)}): ${hn(h)} prefers ${sn(s)} to its partner ${sn(M[h])}, and ${sn(s)} prefers ${hn(h)} to her partner ${hn(mS[s])}`).join('; ')}.</p>${SM.table(I, { m: M, blk })}` : `<p>For every hospital h and every student s that h prefers to its partner, s prefers her own partner to h. So no pair blocks.</p>${SM.table(I, { m: M })}`
          };
        }
      },
      {
        id: 'gs', title: 'Run Gale–Shapley (hospitals propose)', gen() {
          const n = R.int(3, 5), I = SM.gen(n), r = SM.gs(I.H, I.S);
          return {
            prompt: `<p>Run hospital-proposing Gale–Shapley (free hospitals propose in index order; the result is the same for any order).</p>${SM.table(I)}`,
            parts: [{ type: 'fields', q: 'Who is each hospital matched to?', format: 'a student number like 2 or s2', fields: range(n).map(h => ({ label: hn(h) + ' ↔', w: 3, answer: 's' + (r.m[h] + 1), check: s => s.trim().toLowerCase().replace(/^s/, '') === String(r.m[h] + 1) })) },
            { type: 'fields', q: 'How many proposals (iterations of the while loop) were made?', fields: [{ label: '', w: 4, answer: String(r.log.length), check: ck.int(r.log.length) }] }],
            solution: `<div class="log">${r.log.map((e, i) => `<div>${i + 1}. ${SM.logLine(e)}</div>`).join('')}</div><p>Result: ${SM.mStr(r.m)}</p>`
          };
        }
      },
      {
        id: 'gsmc', title: 'Pick the GS output (exam multiple choice)', gen() {
          const n = R.int(3, 4), I = SM.gen(n), m = SM.hosp(I), st = SM.stud(I);
          const cand = [m, st, ...range(8).map(() => R.perm(n))].map(SM.mStr);
          return { prompt: `<p>What matching does hospital-proposing Gale–Shapley return?</p>${SM.table(I)}`, parts: [mcPart('', SM.mStr(m), cand, 4)], solution: `<div class="log">${SM.gs(I.H, I.S).log.map((e, i) => `<div>${i + 1}. ${SM.logLine(e)}</div>`).join('')}</div>` + (SM.mStr(st) !== SM.mStr(m) ? `<p class="muted">Trap: ${SM.mStr(st)} is the <i>student-proposing</i> result. It is stable too, but it's not what hospital-proposing GS returns.</p>` : '') };
        }
      },
      {
        id: 'unique', title: 'Is the stable matching unique?', gen() {
          const want = R.chance(0.5); let I;
          for (let t = 0; t < 60; t++) { I = SM.gen(R.int(3, 4)); if ((SM.hosp(I).join() === SM.stud(I).join()) === want) break; }
          const a = SM.hosp(I), b = SM.stud(I), u = a.join() === b.join();
          return { prompt: `<p>Does a stable matching <b>other than</b> the GS output exist for this input? (Equivalently: is the stable matching unique?)</p>${SM.table(I)}`, parts: [mcFixed('', ['Unique: only one stable matching', 'Not unique: another stable matching exists'], u ? 0 : 1)], solution: `<p>Hospital-proposing GS: ${SM.mStr(a)}<br>Student-proposing GS: ${SM.mStr(b)}</p><p>${u ? 'They are identical, so there is exactly one stable matching.' : 'They differ, so at least two stable matchings exist.'} (Total stable matchings: ${SM.allStable(I).length}.)</p>` };
        }
      },
      { id: 'concept', title: 'Gale–Shapley facts: true or false', gen() { const qs = R.sample(CONCEPTS, 3); return { prompt: '<p>True or false?</p>', parts: qs.map(([s, v, why]) => TF(s, v, { explain: why })) }; } },
    ],
  });
})();
