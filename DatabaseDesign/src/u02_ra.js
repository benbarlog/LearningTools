/* UNIT 2 — Relational algebra */
(() => {
  /* ---------- a tiny relational-algebra evaluator (set semantics) ---------- */
  const dedupe = rows => { const s = new Set(); return rows.filter(r => { const k = JSON.stringify(r); if (s.has(k)) return false; s.add(k); return true; }); };
  const rel = (name, attrs, rows) => ({ name, attrs, rows: dedupe(rows) });
  const cmp = (a, o, b) => o === '=' ? a === b : o === '≠' ? a !== b : o === '<' ? a < b : o === '>' ? a > b : o === '≤' ? a <= b : a >= b;
  // predicate: {a, o, v} (constant) or {a, o, b} (attribute)
  const predTxt = p => `${p.a} ${p.o} ${p.b != null ? p.b : typeof p.v === 'string' ? `'${p.v}'` : p.v}`;
  const predSql = p => `${p.a.replace(/^.*\./, x => x)} ${({ '≠': '<>', '≤': '<=', '≥': '>=' })[p.o] || p.o} ${p.b != null ? p.b : typeof p.v === 'string' ? `'${p.v}'` : p.v}`;
  function ev(e, env, steps) {
    let out;
    switch (e.op) {
      case 'rel': out = env[e.name]; break;
      case 'sel': { const R = ev(e.e, env, steps); const i = R.attrs.indexOf(e.p.a), j = e.p.b != null ? R.attrs.indexOf(e.p.b) : -1; out = rel(null, R.attrs, R.rows.filter(r => cmp(r[i], e.p.o, j >= 0 ? r[j] : e.p.v))); if (steps) steps.push({ e, out, msg: `σ keeps the ${out.rows.length} of ${R.rows.length} tuples where ${predTxt(e.p)}; the attributes stay the same.` }); break; }
      case 'proj': { const R = ev(e.e, env, steps); const idx = e.attrs.map(a => R.attrs.indexOf(a)); const raw = R.rows.map(r => idx.map(i => r[i])); out = rel(null, e.attrs, raw); if (steps) steps.push({ e, out, msg: `π keeps only ${e.attrs.join(', ')}. That gives ${raw.length} tuples, ${raw.length - out.rows.length ? `${raw.length - out.rows.length} of them duplicates, removed, so ${out.rows.length} remain` : 'with no duplicates'}.` }); break; }
      case 'ren': { const R = ev(e.e, env, steps); out = rel(e.to, e.attrs || R.attrs, R.rows); if (steps) steps.push({ e, out, msg: `ρ renames${e.attrs ? ` the attributes to (${e.attrs.join(', ')})` : ''}; the tuples do not change.` }); break; }
      case 'prod': case 'theta': {
        const L = ev(e.l, env, steps), Rr = ev(e.r, env, steps);
        const q = (R, a, side) => (L.attrs.includes(a) && Rr.attrs.includes(a)) ? `${side.name || side}.${a}` : a;
        const attrs = L.attrs.map(a => q(L, a, e.l.name || 'L')).concat(Rr.attrs.map(a => q(Rr, a, e.r.name || 'R')));
        let rows = []; L.rows.forEach(a => Rr.rows.forEach(b => rows.push(a.concat(b))));
        const all = rows.length;
        if (e.op === 'theta') { const i = attrs.indexOf(e.p.a), j = attrs.indexOf(e.p.b); rows = rows.filter(r => cmp(r[i], e.p.o, r[j])); }
        out = rel(null, attrs, rows);
        if (steps) steps.push({ e, out, msg: e.op === 'prod' ? `× pairs every tuple of the left (${L.rows.length}) with every tuple of the right (${Rr.rows.length}): ${all} tuples, ${attrs.length} attributes.` : `⋈<sub>θ</sub> = σ<sub>θ</sub>(×): of the ${all} pairs, ${out.rows.length} satisfy ${predTxt(e.p)}. Both copies of the compared attributes are kept.` });
        break;
      }
      case 'nat': {
        const L = ev(e.l, env, steps), Rr = ev(e.r, env, steps);
        const sh = L.attrs.filter(a => Rr.attrs.includes(a));
        const attrs = L.attrs.concat(Rr.attrs.filter(a => !sh.includes(a)));
        const rows = []; L.rows.forEach(a => Rr.rows.forEach(b => { if (sh.every(x => a[L.attrs.indexOf(x)] === b[Rr.attrs.indexOf(x)])) rows.push(a.concat(b.filter((v, k) => !sh.includes(Rr.attrs[k])))); }));
        out = rel(null, attrs, rows);
        if (steps) steps.push({ e, out, msg: sh.length ? `⋈ matches on <b>every</b> shared name: ${sh.join(', ')}. ${out.rows.length} pairs agree, and one copy of each shared attribute is kept.` : `No shared attribute names, so ⋈ is just × (${out.rows.length} tuples).` });
        break;
      }
      case 'union': case 'inter': case 'diff': {
        const L = ev(e.l, env, steps), Rr = ev(e.r, env, steps);
        if (L.attrs.length !== Rr.attrs.length) throw new Error('not union-compatible');
        const ks = new Set(Rr.rows.map(r => JSON.stringify(r)));
        const rows = e.op === 'union' ? L.rows.concat(Rr.rows) : L.rows.filter(r => e.op === 'inter' ? ks.has(JSON.stringify(r)) : !ks.has(JSON.stringify(r)));
        out = rel(null, L.attrs, rows);
        if (steps) steps.push({ e, out, msg: e.op === 'union' ? `∪: tuples in either input (duplicates once): ${out.rows.length}.` : e.op === 'inter' ? `∩: tuples in both inputs: ${out.rows.length}.` : `−: tuples of the <b>left</b> input that are not in the right: ${out.rows.length}.` });
        break;
      }
    }
    return out;
  }
  const SYM = { union: '∪', inter: '∩', diff: '−' };
  function txt(e) {
    switch (e.op) {
      case 'rel': return e.name;
      case 'sel': return `σ<sub>${esc(predTxt(e.p))}</sub>(${txt(e.e)})`;
      case 'proj': return `π<sub>${e.attrs.join(', ')}</sub>(${txt(e.e)})`;
      case 'ren': return `ρ<sub>${e.to}${e.attrs ? '(' + e.attrs.join(', ') + ')' : ''}</sub>(${txt(e.e)})`;
      case 'prod': return `${wrap(e.l)} × ${wrap(e.r)}`;
      case 'nat': return `${wrap(e.l)} ⋈ ${wrap(e.r)}`;
      case 'theta': return `${wrap(e.l)} ⋈<sub>${esc(predTxt(e.p))}</sub> ${wrap(e.r)}`;
      default: return `${wrap(e.l)} ${SYM[e.op]} ${wrap(e.r)}`;
    }
  }
  const wrap = e => ['rel', 'sel', 'proj', 'ren'].includes(e.op) ? txt(e) : `(${txt(e)})`;
  const ra = e => `<span class="ra">${txt(e)}</span>`;
  const relTbl = (R, name) => DB.relHTML(name || R.name || '', R.attrs, R.rows);
  const tupTxt = r => '(' + r.map(v => typeof v === 'string' ? v : v).join(', ') + ')';

  /* ---------- random instances ---------- */
  const VAL = { A: [1, 2, 3, 4], B: ['x', 'y', 'z'], C: [10, 20, 30], D: ['p', 'q', 'r'] };
  function randRel(name, attrs, n) { const rows = []; for (let t = 0; t < 50 && rows.length < n; t++) { rows.push(attrs.map(a => R.pick(VAL[a]))); } return rel(name, attrs, rows); }
  function env2() {
    for (let t = 0; t < 50; t++) {
      const Rr = randRel('R', ['A', 'B', 'C'], R.int(4, 6)), S = randRel('S', ['B', 'D'], R.int(3, 5));
      if (Rr.rows.length >= 4 && S.rows.length >= 3) return { R: Rr, S };
    }
  }
  const P = (a, o, v) => ({ a, o, v });
  function randPred(rl) { const a = R.pick(['A', 'B', 'C'].filter(x => rl.attrs.includes(x))); return a === 'B' ? P('B', R.pick(['=', '≠']), R.pick(VAL.B)) : P(a, R.pick(['>', '<', '≥', '=']), R.pick(a === 'A' ? [2, 3] : [20])); }
  function randExpr(env) {
    const Rn = { op: 'rel', name: 'R' }, Sn = { op: 'rel', name: 'S' };
    const kind = R.int(0, 6);
    switch (kind) {
      case 0: return { op: 'proj', attrs: R.sample(['A', 'B', 'C'], R.int(1, 2)).sort(), e: { op: 'sel', p: randPred(env.R), e: Rn } };
      case 1: return { op: 'proj', attrs: R.pick([['A', 'D'], ['D'], ['B', 'D'], ['A']]), e: { op: 'nat', l: Rn, r: Sn } };
      case 2: return { op: 'sel', p: R.pick([P('D', '=', R.pick(VAL.D)), randPred(env.R)]), e: { op: 'nat', l: Rn, r: Sn } };
      case 3: return { op: 'diff', l: { op: 'proj', attrs: ['B'], e: Rn }, r: { op: 'proj', attrs: ['B'], e: Sn } };
      case 4: return { op: 'diff', l: { op: 'proj', attrs: ['B'], e: Sn }, r: { op: 'proj', attrs: ['B'], e: { op: 'sel', p: randPred(env.R), e: Rn } } };
      case 5: return { op: 'proj', attrs: ['A', 'D'], e: { op: 'theta', p: { a: 'R.B', o: '=', b: 'S.B' }, l: Rn, r: Sn } };
      default: return { op: R.pick(['union', 'inter']), l: { op: 'proj', attrs: ['B'], e: Rn }, r: { op: 'proj', attrs: ['B'], e: Sn } };
    }
  }

  /* ---------- library translations ---------- */
  function libEnv() {
    const members = R.sample(DB.NAMES.slice(0, 8), 4).map((n, i) => [i + 1, n]);
    const items = [[7, 'Camera'], [8, 'Tripod'], [9, 'Atlas']];
    const co = []; for (let k = 0; k < 6; k++) co.push([R.pick(members)[0], R.pick(items)[0]]);
    return { member: rel('member', ['member_id', 'name'], members), item: rel('item', ['item_id', 'label'], items), checkout: rel('checkout', ['member_id', 'item_id'], co) };
  }
  const M = { op: 'rel', name: 'member' }, C = { op: 'rel', name: 'checkout' }, I = { op: 'rel', name: 'item' };
  const TRANS = [
    () => { const id = R.pick([7, 8, 9]); return { q: `IDs of members who checked out item ${id}`, right: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', id), e: C } }, wrong: [{ op: 'sel', p: P('item_id', '=', id), e: { op: 'proj', attrs: ['member_id'], e: C } }, { op: 'proj', attrs: ['item_id'], e: { op: 'sel', p: P('member_id', '=', id), e: C } }, { op: 'proj', attrs: ['member_id'], e: C }], why: `Select the checkouts of item ${id} first, then project member_id. Projecting first throws away item_id, so the selection could no longer test it.` }; },
    () => ({ q: 'IDs of members who never checked anything out', right: { op: 'diff', l: { op: 'proj', attrs: ['member_id'], e: M }, r: { op: 'proj', attrs: ['member_id'], e: C } }, wrong: [{ op: 'diff', l: { op: 'proj', attrs: ['member_id'], e: C }, r: { op: 'proj', attrs: ['member_id'], e: M } }, { op: 'diff', l: M, r: { op: 'proj', attrs: ['member_id'], e: C } }, { op: 'proj', attrs: ['member_id'], e: { op: 'nat', l: M, r: C } }], why: 'Difference is directional: all member IDs <b>minus</b> the IDs that appear in checkout. Both sides must be projected to the same single attribute to be union-compatible.' }),
    () => ({ q: 'Names of members who checked out a Camera', right: { op: 'proj', attrs: ['name'], e: { op: 'sel', p: P('label', '=', 'Camera'), e: { op: 'nat', l: { op: 'nat', l: M, r: C }, r: I } } }, wrong: [{ op: 'proj', attrs: ['name'], e: { op: 'sel', p: P('label', '=', 'Camera'), e: { op: 'prod', l: M, r: I } } }, { op: 'proj', attrs: ['name'], e: { op: 'nat', l: M, r: { op: 'sel', p: P('label', '=', 'Camera'), e: I } } }, { op: 'sel', p: P('label', '=', 'Camera'), e: { op: 'proj', attrs: ['name'], e: { op: 'nat', l: { op: 'nat', l: M, r: C }, r: I } } }], why: 'member and item share no attribute, so they connect only through checkout: member ⋈ checkout ⋈ item. Without checkout the join is a product (every member paired with every Camera). Projecting before the selection loses label.' }),
    () => { const [a, b] = R.sample([7, 8, 9], 2); return { q: `IDs of members who checked out <b>both</b> item ${a} and item ${b}`, right: { op: 'inter', l: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', a), e: C } }, r: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', b), e: C } } }, wrong: [{ op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: { a: 'item_id', o: '=', v: a, and: b }, e: C } }, { op: 'union', l: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', a), e: C } }, r: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', b), e: C } } }, { op: 'diff', l: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', a), e: C } }, r: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', b), e: C } } }], why: `One checkout tuple has only one item_id, so "item_id = ${a} AND item_id = ${b}" matches nothing. Find the members for each item separately and intersect. Union would mean "either"; difference would mean "${a} but not ${b}".` }; },
    () => { const id = R.pick([7, 8, 9]); return { q: `IDs of members who checked out item ${id} but never item ${id === 7 ? 8 : 7}`, right: { op: 'diff', l: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', id), e: C } }, r: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', id === 7 ? 8 : 7), e: C } } }, wrong: [{ op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '≠', id === 7 ? 8 : 7), e: { op: 'sel', p: P('item_id', '=', id), e: C } } }, { op: 'diff', l: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', id === 7 ? 8 : 7), e: C } }, r: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', id), e: C } } }, { op: 'inter', l: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '=', id), e: C } }, r: { op: 'proj', attrs: ['member_id'], e: { op: 'sel', p: P('item_id', '≠', id === 7 ? 8 : 7), e: C } } }], why: '"Never" is about all of a member\'s checkouts, not one tuple, so it needs a difference: members with the first item minus members with the second. A row-level ≠ test only looks at one checkout at a time.' }; },
  ];
  // the "and" pseudo-predicate prints as a conjunction (used in a distractor only)
  const predTxt0 = predTxt;

  const FACTS = [
    ['σ (selection) can change the number of attributes.', false, 'σ keeps every input attribute and only drops tuples.'],
    ['π (projection) can reduce the number of tuples.', true, 'Projection removes duplicate output tuples, so π_A(R) can be smaller than R.'],
    ['R ⋈ S matches only on declared foreign-key columns.', false, 'Natural join matches on every shared attribute name, including accidental ones like "name".'],
    ['If R and S share no attribute names, R ⋈ S = R × S.', true, 'With nothing to match on, every pair qualifies.'],
    ['R − S = S − R for any compatible R and S.', false, 'Difference is directional: R − S is the tuples of R not in S.'],
    ['R ∩ S = R − (R − S).', true, 'Removing from R the tuples not in S leaves the tuples in both.'],
    ['Union requires the two inputs to have the same number of attributes with compatible domains.', true, 'That is union compatibility; rename (ρ) to align names if needed.'],
    ['|R × S| = |R| · |S|.', true, 'Every tuple of R pairs with every tuple of S.'],
    ['A theta join R ⋈_θ S is the same as σ_θ(R × S).', true, 'That is its definition; both copies of compared attributes are kept.'],
    ['ρ (rename) changes which tuples are in the result.', false, 'Rename changes names only.'],
    ['σ_{p AND q}(R) = σ_p(σ_q(R)).', true, 'Selections compose, so you can split or merge conditions.'],
    ['π_A(σ_{B=1}(R)) = σ_{B=1}(π_A(R)).', false, 'After π_A, attribute B is gone, so the outer selection cannot test it.'],
    ['The SQL query SELECT name FROM member WHERE city = \'Butte\' always equals π_name(σ_city=\'Butte\'(member)).', false, 'SQL keeps duplicate rows; π removes them. You need SELECT DISTINCT to match.'],
    ['Relational algebra expressions are read from the inside out.', true, 'The innermost operator runs first; its output feeds the next.'],
    ['The result of a natural join keeps two copies of each shared attribute.', false, 'Natural join keeps one copy; a theta join keeps both.'],
    ['|R ∪ S| = |R| + |S| always.', false, 'Tuples in both inputs appear once, so |R ∪ S| = |R| + |S| − |R ∩ S|.'],
  ];

  defUnit({
    id: 'ra', num: 2, exam: 1, title: 'Relational algebra', sub: 'σ, π, ρ, ×, ⋈, θ-join, ∪, ∩, −: trace outputs, match shared names, translate English and SQL',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Trace an expression on small relations: give the output <b>schema</b> and <b>tuples</b> (or how many). (2) Natural join: which attributes match, how many tuples. (3) Projection and duplicate removal. (4) ∪ / ∩ / − on compatible schemas, including the direction of difference. (5) Write or choose the expression for an English question, and match it to SQL.</div>
<h2>Operators</h2>
<table><tr><th>Op</th><th>Notation</th><th>Effect</th><th>Output attributes</th></tr>
<tr><td>Selection</td><td class="ra">σ<sub>p</sub>(R)</td><td>keep tuples where p is true</td><td>same as R</td></tr>
<tr><td>Projection</td><td class="ra">π<sub>A,B</sub>(R)</td><td>keep listed attributes, <b>remove duplicate tuples</b></td><td>A, B</td></tr>
<tr><td>Rename</td><td class="ra">ρ<sub>x(A,B)</sub>(R)</td><td>rename the result and/or attributes; tuples unchanged</td><td>new names</td></tr>
<tr><td>Product</td><td class="ra">R × S</td><td>every pair: |R|·|S| tuples</td><td>all of R then all of S</td></tr>
<tr><td>Natural join</td><td class="ra">R ⋈ S</td><td>pairs that agree on <b>every shared name</b></td><td>shared names once</td></tr>
<tr><td>Theta join</td><td class="ra">R ⋈<sub>θ</sub> S</td><td>= σ<sub>θ</sub>(R × S)</td><td>both copies kept</td></tr>
<tr><td>Union / intersection</td><td class="ra">R ∪ S, R ∩ S</td><td>in either / in both (once)</td><td>R's names</td></tr>
<tr><td>Difference</td><td class="ra">R − S</td><td>in R and <b>not</b> in S</td><td>R's names</td></tr></table>
<div class="box good"><b>Tracing recipe.</b> Read inside out. After every operator write the attribute list, then the tuples. π: cross out duplicates. ⋈: first list the shared names, then match on <i>all</i> of them. −: start from the left input.</div>
<div class="box good"><b>Translating recipe.</b> "who did X" → select the rows that show X, then project the answer attribute. "both X and Y" → ∩ of two projections (one tuple cannot have two item_ids). "never" / "X but not Y" → difference of projections. "connect member to item" → go through checkout: member ⋈ checkout ⋈ item.</div>
<div class="box warn"><b>Traps.</b> Natural join uses <b>all shared names</b>, not just keys: if both tables have <code>name</code>, tuples must agree on name too. With no shared names, ⋈ becomes ×. ∪, ∩, − need <b>compatible schemas</b> (same number of attributes, compatible domains in order); rename to align. π before σ can remove the attribute σ needs. SQL keeps duplicates; π does not (use SELECT DISTINCT).</div>
<h2>RA ↔ SQL</h2>
<table><tr><th>RA</th><th>SQL</th></tr><tr><td class="ra">σ<sub>p</sub></td><td>WHERE p</td></tr><tr><td class="ra">π<sub>A,B</sub></td><td>SELECT DISTINCT A, B</td></tr><tr><td class="ra">ρ</td><td>AS</td></tr><tr><td class="ra">R × S</td><td>FROM R, S &nbsp;or&nbsp; R CROSS JOIN S</td></tr><tr><td class="ra">R ⋈<sub>θ</sub> S</td><td>R JOIN S ON θ</td></tr><tr><td class="ra">R ⋈ S</td><td>R NATURAL JOIN S</td></tr><tr><td class="ra">∪ ∩ −</td><td>UNION, INTERSECT, EXCEPT</td></tr></table>`,
    explore: [
      {
        title: 'Expression stepper', desc: 'Evaluates an expression from the inside out. Each step shows the intermediate relation and a sentence on what the operator did.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New expression</button><button class="btn sm primary step">Step ▶</button><button class="btn sm all">Run all</button><button class="btn sm reset">Reset</button></div><div class="expr"></div><div class="rels inp"></div><div class="out"></div>`;
          let env, e, steps, k;
          const draw = () => {
            $('.expr', el).innerHTML = `<p style="font-size:1.15em">${ra(e)}</p>`;
            $('.inp', el).innerHTML = relTbl(env.R, 'R') + relTbl(env.S, 'S');
            $('.out', el).innerHTML = steps.slice(0, k).map((s, i) => `<div class="card" style="padding:8px 12px;margin:6px 0"><div class="small muted">Step ${i + 1}: ${ra(s.e)}</div><div class="stepnote">${s.msg}</div>${relTbl(s.out)}</div>`).join('') + (k === steps.length ? `<p class="good">Done: the result has ${steps[k - 1].out.rows.length} tuple${steps[k - 1].out.rows.length === 1 ? '' : 's'} over (${steps[k - 1].out.attrs.join(', ')}).</p>` : '');
          };
          const fresh = () => { env = env2(); e = randExpr(env); steps = []; ev(e, env, steps); steps = steps.filter(s => s.e.op !== 'rel'); k = 0; draw(); };
          $('.newg', el).onclick = fresh; $('.reset', el).onclick = () => { k = 0; draw(); };
          $('.step', el).onclick = () => { if (k < steps.length) k++; draw(); }; $('.all', el).onclick = () => { k = steps.length; draw(); };
          fresh();
        }
      },
      {
        title: 'Same inputs, three joins', desc: 'member and account both have an attribute called name. Compare the product, a theta join on the IDs, and the natural join (which also matches the accidental shared name).',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button></div><div class="out"></div>`;
          const go = () => {
            const ids = [1, 2, 3, 4]; const names = R.sample(['Ana', 'Ben', 'Cy', 'Dee'], 4);
            const Rr = rel('member', ['id', 'name'], ids.slice(0, R.int(3, 4)).map((i, k) => [i, names[k]]));
            const S = rel('account', ['id', 'name', 'balance'], R.sample(ids, 3).map(i => [i, R.chance(0.6) ? names[i - 1] : R.pick(names), R.int(1, 9) * 10]));
            const env = { member: Rr, account: S };
            const Mm = { op: 'rel', name: 'member' }, A = { op: 'rel', name: 'account' };
            const exps = [{ op: 'prod', l: Mm, r: A }, { op: 'theta', p: { a: 'member.id', o: '=', b: 'account.id' }, l: Mm, r: A }, { op: 'nat', l: Mm, r: A }];
            $('.out', el).innerHTML = `<div class="rels">${relTbl(Rr)}${relTbl(S)}</div>` + exps.map(x => { const st = []; const out = ev(x, env, st); return `<div class="card" style="padding:8px 12px;margin:8px 0"><b>${ra(x)}</b><div class="stepnote">${st[st.length - 1].msg}</div>${relTbl(out)}</div>`; }).join('') + `<p class="small">The natural join drops a pair whose names differ even though the IDs match. That is why the course warns that natural join uses <b>all</b> shared names.</p>`;
          };
          $('.newg', el).onclick = go; go();
        }
      },
      {
        title: 'Set operations and direction', desc: 'Pick an operator. Rows of the result are highlighted in the inputs: green = kept.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><span class="tog">${['R ∪ S', 'R ∩ S', 'R − S', 'S − R'].map((t, i) => `<button class="btn sm opb ${i === 2 ? 'on' : ''}" data-i="${i}">${t}</button>`).join('')}</span></div><div class="out"></div>`;
          let Rr, S, mode = 2;
          const draw = () => {
            const inS = r => S.rows.some(s => JSON.stringify(s) === JSON.stringify(r)), inR = r => Rr.rows.some(s => JSON.stringify(s) === JSON.stringify(r));
            const keepR = r => mode === 0 ? true : mode === 1 ? inS(r) : mode === 2 ? !inS(r) : false;
            const keepS = r => mode === 0 ? !inR(r) : mode === 1 ? false : mode === 3 ? !inR(r) : false;
            const res = [...Rr.rows.filter(keepR), ...S.rows.filter(keepS)];
            const both = Rr.rows.filter(inS).length;
            $('.out', el).innerHTML = `<div class="rels">${DB.relHTML('R', Rr.attrs, Rr.rows, { rowCls: i => keepR(Rr.rows[i]) ? 'hl4' : '' })}${DB.relHTML('S', S.attrs, S.rows, { rowCls: i => keepS(S.rows[i]) ? 'hl4' : '' })}${DB.relHTML('result', Rr.attrs, res)}</div><div class="stepnote">${['Union: everything from R, plus the tuples of S not already in R. ', 'Intersection: tuples in both. ', 'R − S: start from R, delete what is in S. ', 'S − R: start from S, delete what is in R. Different from R − S! '][mode]}|R| = ${Rr.rows.length}, |S| = ${S.rows.length}, |R ∩ S| = ${both}, so |R ∪ S| = ${Rr.rows.length + S.rows.length - both}, |R − S| = ${Rr.rows.length - both}, |S − R| = ${S.rows.length - both}.</div>`;
          };
          const go = () => { Rr = randRel('R', ['A', 'B'], R.int(4, 5)); S = randRel('S', ['A', 'B'], R.int(3, 5)); for (let t = 0; t < 20 && !Rr.rows.some(r => S.rows.some(s => JSON.stringify(s) === JSON.stringify(r))); t++) S.rows.push(R.pick(Rr.rows)); S.rows = dedupe(S.rows); draw(); };
          $$('.opb', el).forEach(b => b.onclick = () => { mode = +b.dataset.i; $$('.opb', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
          $('.newg', el).onclick = go; go();
        }
      },
    ],
    practice: [
      {
        id: 'trace', title: 'Trace an expression', gen() {
          let env, e, out;
          for (let t = 0; t < 40; t++) { env = env2(); e = randExpr(env); out = ev(e, env); if (out.rows.length >= 1 || R.chance(0.15)) break; }
          // candidate tuples for "which are in the result"
          const all = []; const seen = new Set(out.rows.map(r => JSON.stringify(r)));
          out.rows.forEach(r => all.push({ r, in: true }));
          for (let t = 0; t < 60 && all.length < out.rows.length + 3; t++) { const r = out.attrs.map(a => R.pick(VAL[a.replace(/^.*\./, '')] || VAL.A)); const k = JSON.stringify(r); if (!seen.has(k)) { seen.add(k); all.push({ r, in: false }); } }
          const opts = R.shuffle(all).slice(0, Math.min(6, all.length));
          if (!opts.some(o => o.in) && out.rows.length) opts[0] = { r: out.rows[0], in: true };
          const steps = []; ev(e, env, steps);
          const schemaWrong = [out.attrs.concat(['C']).filter((v, i, a) => a.indexOf(v) === i), ['A', 'B', 'C'], ['A', 'B', 'C', 'B', 'D'], ['A', 'B', 'C', 'D'], ['B'], ['B', 'D']].map(x => '(' + x.join(', ') + ')');
          return {
            prompt: `<p>Evaluate <span style="font-size:1.1em">${ra(e)}</span></p><div class="rels">${relTbl(env.R, 'R')}${relTbl(env.S, 'S')}</div>`,
            parts: [mcPart('What are the output attributes?', '(' + out.attrs.join(', ') + ')', schemaWrong),
            { type: 'fields', q: 'How many tuples are in the result?', fields: [{ label: '', w: 4, answer: String(out.rows.length), check: ck.int(out.rows.length) }] },
            { type: 'multi', q: 'Select every tuple that is in the result.', options: opts.map(o => tupTxt(o.r)), answer: opts.map((o, i) => o.in ? i : -1).filter(i => i >= 0), inline: true }],
            solution: steps.filter(s => s.e.op !== 'rel').map((s, i) => `<div class="small muted">Step ${i + 1}: ${ra(s.e)}</div><div class="stepnote">${s.msg}</div>${relTbl(s.out)}`).join('')
          };
        }
      },
      {
        id: 'natjoin', title: 'Natural join: shared names', gen() {
          const acc = R.chance(0.5);
          const names = R.sample(['Ana', 'Ben', 'Cy', 'Dee', 'Eli'], 4);
          const Rr = rel('customer', ['cid', 'name', 'city'], names.map((n, i) => [i + 1, n, R.pick(['Butte', 'Helena'])]));
          const sAttrs = acc ? ['cid', 'name', 'total'] : ['cid', 'order_no', 'total'];
          const S = rel('orders', sAttrs, range(R.int(4, 5)).map(k => { const c = R.int(1, 5); return acc ? [c, R.chance(0.7) && c <= 4 ? names[c - 1] : R.pick(names), R.int(1, 9) * 5] : [c, 100 + k, R.int(1, 9) * 5]; }));
          const env = { customer: Rr, orders: S };
          const j = ev({ op: 'nat', l: { op: 'rel', name: 'customer' }, r: { op: 'rel', name: 'orders' } }, env);
          const shared = Rr.attrs.filter(a => S.attrs.includes(a));
          const byId = Rr.rows.reduce((n, r) => n + S.rows.filter(s => s[0] === r[0]).length, 0);
          return {
            prompt: `<div class="rels">${relTbl(Rr)}${relTbl(S)}</div><p>Consider <span class="ra">customer ⋈ orders</span>.</p>`,
            parts: [{ type: 'multi', q: 'Which attributes does the natural join match on?', options: ['cid', 'name', 'city', 'total', 'order_no'].filter(a => Rr.attrs.includes(a) || S.attrs.includes(a)), answer: ['cid', 'name', 'city', 'total', 'order_no'].filter(a => Rr.attrs.includes(a) || S.attrs.includes(a)).map((a, i) => shared.includes(a) ? i : -1).filter(i => i >= 0), inline: true },
            { type: 'fields', q: 'How many tuples does it return?', fields: [{ label: '', w: 4, answer: String(j.rows.length), check: ck.int(j.rows.length) }] },
            { type: 'fields', q: 'How many attributes does the result have?', fields: [{ label: '', w: 4, answer: String(j.attrs.length), check: ck.int(j.attrs.length) }] }],
            solution: `<p>Shared names: <b>${shared.join(', ')}</b>. ${acc ? `Because <code>name</code> is shared too, a pair must agree on cid <i>and</i> name. Matching on cid alone would give ${byId} tuples.` : 'Only cid is shared.'} One copy of each shared attribute is kept: ${Rr.attrs.length} + ${S.attrs.length} − ${shared.length} = ${j.attrs.length} attributes.</p>${relTbl(j)}`
          };
        }
      },
      {
        id: 'proj', title: 'Projection removes duplicates', gen() {
          const env = env2(); const Rr = env.R;
          const attrs = R.pick([['A'], ['B'], ['C'], ['A', 'B'], ['B', 'C']]);
          const out = ev({ op: 'proj', attrs, e: { op: 'rel', name: 'R' } }, env);
          const sqlRows = Rr.rows.length;
          return {
            prompt: `${relTbl(Rr, 'R')}`,
            parts: [{ type: 'fields', q: `How many tuples are in <span class="ra">π<sub>${attrs.join(', ')}</sub>(R)</span>?`, fields: [{ label: '', w: 4, answer: String(out.rows.length), check: ck.int(out.rows.length) }] },
            { type: 'fields', q: `How many rows does <code>SELECT ${attrs.join(', ')} FROM R</code> return (no DISTINCT)?`, fields: [{ label: '', w: 4, answer: String(sqlRows), check: ck.int(sqlRows) }] }],
            solution: `<p>π keeps the ${attrs.join(', ')} column${attrs.length > 1 ? 's' : ''} and removes repeated tuples: ${out.rows.map(tupTxt).join(', ')} → <b>${out.rows.length}</b>. SQL keeps one output row per input row (<b>${sqlRows}</b>) unless you write SELECT DISTINCT.</p>`
          };
        }
      },
      {
        id: 'setops', title: 'Union, intersection, difference', gen() {
          let Rr, S; for (let t = 0; t < 30; t++) { Rr = randRel('R', ['A', 'B'], R.int(4, 6)); S = randRel('S', ['A', 'B'], R.int(3, 5)); const both = Rr.rows.filter(r => S.rows.some(s => JSON.stringify(s) === JSON.stringify(r))).length; if (both >= 1 && both < Math.min(Rr.rows.length, S.rows.length)) break; }
          const env = { R: Rr, S }; const n = op => ev({ op: op[0], l: { op: 'rel', name: op[1] }, r: { op: 'rel', name: op[2] } }, env).rows.length;
          const qs = [['union', 'R', 'S', 'R ∪ S'], ['inter', 'R', 'S', 'R ∩ S'], ['diff', 'R', 'S', 'R − S'], ['diff', 'S', 'R', 'S − R']];
          return {
            prompt: `<div class="rels">${relTbl(Rr, 'R')}${relTbl(S, 'S')}</div>`,
            parts: [{ type: 'fields', q: 'How many tuples are in each result?', fields: qs.map(q => ({ label: `|${q[3]}|`, w: 3, answer: String(n(q)), check: ck.int(n(q)) })) }],
            solution: `<p>In both: ${Rr.rows.filter(r => S.rows.some(s => JSON.stringify(s) === JSON.stringify(r))).map(tupTxt).join(', ')}. ${qs.map(q => `|${q[3]}| = ${n(q)}`).join(' · ')}. Note |R − S| ≠ |S − R| in general: difference starts from its <b>left</b> input.</p>`
          };
        }
      },
      {
        id: 'compat', title: 'Union-compatible?', gen() {
          const cases = [
            ['π<sub>member_id</sub>(member)', 'π<sub>member_id</sub>(checkout)', true, 'Both are one integer attribute.'],
            ['π<sub>member_id, name</sub>(member)', 'π<sub>member_id</sub>(checkout)', false, 'Two attributes versus one.'],
            ['member', 'checkout', false, 'member(member_id, name) has 2 attributes; checkout(member_id, item_id) has 2 as well, but name is text and item_id is an integer: incompatible domains.'],
            ['π<sub>name</sub>(member)', 'π<sub>label</sub>(item)', true, 'One text attribute each. Names differ, but compatibility is about count and domains; the result uses the left names.'],
            ['π<sub>member_id</sub>(member)', 'π<sub>label</sub>(item)', false, 'Integer versus text.'],
            ['π<sub>item_id</sub>(checkout)', 'π<sub>item_id</sub>(item)', true, 'Same single integer attribute.'],
            ['π<sub>member_id, item_id</sub>(checkout)', 'π<sub>item_id, member_id</sub>(checkout)', true, 'Both have two integer attributes, so they are compatible, but the columns line up by position: member_id with item_id. The result is usually meaningless; reorder the projection first.'],
            ['π<sub>name</sub>(member)', 'π<sub>member_id</sub>(member)', false, 'Text versus integer.'],
            ['π<sub>member_id, item_id</sub>(checkout)', 'π<sub>member_id, name</sub>(member)', false, 'Two attributes each, but the second is an integer on the left and text on the right.'],
            ['σ<sub>item_id = 7</sub>(checkout)', 'σ<sub>item_id = 8</sub>(checkout)', true, 'Selection keeps every attribute, so both sides have checkout\'s schema.'],
            ['checkout', 'π<sub>member_id, item_id</sub>(checkout)', true, 'Projecting all attributes in the same order gives the same schema.'],
            ['π<sub>item_id, label</sub>(item)', 'π<sub>member_id, name</sub>(member)', true, 'Both are (integer, text) in that order. Names differ, but compatibility only needs matching count and domains.'],
            ['member', 'item', true, 'Both are (integer, text): compatible, even though the union would mix members and items.'],
            ['π<sub>label</sub>(item)', 'π<sub>item_id</sub>(checkout)', false, 'Text versus integer.'],
            ['π<sub>member_id</sub>(member)', 'π<sub>member_id, item_id</sub>(checkout)', false, 'One attribute versus two.'],
            ['ρ<sub>x(id)</sub>(π<sub>item_id</sub>(item))', 'π<sub>member_id</sub>(member)', true, 'Rename changes names only; both sides are still one integer attribute.'],
          ];
          const [a, b, ok, why] = R.pick(cases);
          return { prompt: `<p>member(<u>member_id</u> integer, name text), item(<u>item_id</u> integer, label text), checkout(<u>member_id, item_id</u> integers)</p>`, parts: [YN(`Can you compute <span class="ra">${a} ∪ ${b}</span>?`, ok)], solution: `<p>${ok ? 'Yes.' : 'No.'} ${why}</p>` };
        }
      },
      {
        id: 'translate', title: 'English → relational algebra', gen() {
          const T = R.pick(TRANS)(); const env = libEnv();
          const show = e => e.op === 'sel' && e.p.and ? `σ<sub>item_id = ${e.p.v} ∧ item_id = ${e.p.and}</sub>(${txt(e.e)})` : txt(e);
          const wr = x => (x.op === 'proj' && x.e.op === 'sel' && x.e.p.and) ? `π<sub>${x.attrs.join(', ')}</sub>(${show(x.e)})` : txt(x);
          const right = txt(T.right);
          return { prompt: `<p>member(<u>member_id</u>, name) · item(<u>item_id</u>, label) · checkout(<u>member_id, item_id</u>)</p>`, parts: [mcPart(`Which expression gives the ${T.q}?`, `<span class="ra">${right}</span>`, T.wrong.map(x => `<span class="ra">${wr(x)}</span>`))], solution: `<p><span class="ra">${right}</span></p><p>${T.why}</p>` };
        }
      },
      {
        id: 'tosql', title: 'Relational algebra ↔ SQL', gen() {
          const city = R.pick(DB.CITIES.slice(0, 3)), id = R.pick([7, 8, 9]);
          const cases = [
            [`π<sub>name</sub>(σ<sub>city = '${city}'</sub>(member))`, `SELECT DISTINCT name FROM member WHERE city = '${city}'`, [`SELECT name FROM member WHERE city = '${city}'`, `SELECT DISTINCT city FROM member WHERE name = '${city}'`, `SELECT DISTINCT * FROM member WHERE city = '${city}'`], 'π removes duplicates, so the SQL needs DISTINCT. Without it, two members named Ana in the same city give two rows.'],
            [`member ⋈ checkout`, `SELECT * FROM member NATURAL JOIN checkout`, ['SELECT * FROM member, checkout', 'SELECT * FROM member JOIN checkout ON TRUE', 'SELECT * FROM member UNION SELECT * FROM checkout'], 'Natural join = NATURAL JOIN (or JOIN … USING the shared columns). A comma join is a product.'],
            [`π<sub>member_id</sub>(member) − π<sub>member_id</sub>(checkout)`, 'SELECT member_id FROM member EXCEPT SELECT member_id FROM checkout', ['SELECT member_id FROM checkout EXCEPT SELECT member_id FROM member', 'SELECT member_id FROM member INTERSECT SELECT member_id FROM checkout', 'SELECT member_id FROM member WHERE member_id <> member_id'], 'Difference is EXCEPT, in the same direction.'],
            [`σ<sub>item_id = ${id}</sub>(checkout)`, `SELECT * FROM checkout WHERE item_id = ${id}`, [`SELECT item_id FROM checkout WHERE item_id = ${id}`, `SELECT * FROM checkout ORDER BY item_id`, `SELECT DISTINCT item_id FROM checkout`], 'σ keeps all attributes: SELECT * with a WHERE.'],
            ['member × item', 'SELECT * FROM member CROSS JOIN item', ['SELECT * FROM member NATURAL JOIN item', 'SELECT * FROM member UNION SELECT * FROM item', 'SELECT * FROM member JOIN item ON member.member_id = item.item_id'], 'A product pairs every row: CROSS JOIN, or FROM member, item.'],
            [`π<sub>member_id</sub>(σ<sub>item_id = 7</sub>(checkout)) ∩ π<sub>member_id</sub>(σ<sub>item_id = 8</sub>(checkout))`, 'SELECT member_id FROM checkout WHERE item_id = 7 INTERSECT SELECT member_id FROM checkout WHERE item_id = 8', ['SELECT member_id FROM checkout WHERE item_id = 7 AND item_id = 8', 'SELECT member_id FROM checkout WHERE item_id = 7 OR item_id = 8', 'SELECT member_id FROM checkout WHERE item_id = 7 UNION SELECT member_id FROM checkout WHERE item_id = 8'], 'Intersection = INTERSECT. "item_id = 7 AND item_id = 8" is never true for a single row.'],
          ];
          const [r, right, wrong, why] = R.pick(cases);
          return { prompt: `<p>member(member_id, name, city) · item(item_id, label) · checkout(member_id, item_id)</p>`, parts: [mcPart(`Which SQL computes <span class="ra">${r}</span>?`, `<code>${esc(right)}</code>`, wrong.map(w => `<code>${esc(w)}</code>`))], solution: `<p><code>${esc(right)}</code></p><p>${why}</p>` };
        }
      },
      {
        id: 'facts', title: 'True or false: relational algebra', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
