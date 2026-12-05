/* UNIT 9 — Normalization */
(() => {
  const S_ALL = () => DB.FDSCEN;
  const fdTxt = ([l, r], sep = ', ') => `${l.join(sep)} → ${r.join(sep)}`;
  const NF_OPTS = ['1NF but not 2NF', '2NF but not 3NF', '3NF'];
  const nfIdx = nf => nf === 1 ? 0 : nf === 2 ? 1 : 2;

  /* project F onto the attribute set Ri: minimal-left-side dependencies X → a with X ⊆ Ri */
  function project(Ri, F) {
    const out = [];
    DB.subsets(Ri).forEach(X => {
      const cl = DB.closure(X, F).set;
      Ri.filter(a => !X.includes(a) && cl.has(a)).forEach(a => { if (!out.some(([l, [b]]) => b === a && l.every(x => X.includes(x)))) out.push([X, [a]]); });
    });
    // merge same left sides for display
    const m = new Map(); out.forEach(([l, [a]]) => { const k = l.join(','); if (!m.has(k)) m.set(k, [l, []]); m.get(k)[1].push(a); });
    return [...m.values()];
  }
  const split1 = F => { const G = []; F.forEach(([l, r]) => r.forEach(a => { if (!l.includes(a)) G.push([l, [a]]); })); return G; };

  /* random abstract relation with a target normal form (1, 2 or 3) */
  function abstractRel(target) {
    for (let t = 0; t < 400; t++) {
      const A = ['A', 'B', 'C', 'D', 'E'].slice(0, R.int(4, 5)); const F = [];
      const n = R.int(2, 4), seen = new Set();
      while (F.length < n) { const l = R.sample(A, R.chance(0.45) ? 2 : 1).sort(); const r = R.pick(A.filter(a => !l.includes(a))); const k = l.join('') + r; if (seen.has(k)) continue; seen.add(k); F.push([l, [r]]); }
      const N = DB.normalForm(A, F); const nf = N.nf === 'BCNF' ? 3 : N.nf;
      if (nf === target && N.keys[0].length < A.length) return { A, F, N };
    }
    return null;
  }
  /* a sub-relation of a scenario (the full one, or an entity-sized projection) */
  function scenRel() {
    const S = R.pick(S_ALL());
    if (R.chance(0.4)) return { S, A: S.attrs, F: split1(S.F), name: S.name };
    for (let t = 0; t < 60; t++) {
      const A = S.attrs.filter(() => R.chance(0.55)); if (A.length < 3 || A.length > 6) continue;
      const F = split1(project(A, S.F)); if (!F.length) continue;
      const keys = DB.candidateKeys(A, F); if (keys[0].length === A.length) continue;
      return { S, A, F, name: 'R' };
    }
    return { S, A: S.attrs, F: split1(S.F), name: S.name };
  }

  /* 3NF design for a scenario: one relation per determinant, named after it */
  const relName = (l, S) => l.length === 1 && /_id$|_no$/.test(l[0]) ? l[0].replace(/_(id|no)$/, '') : l.length === 1 ? l[0] : S.name;
  function design(S) {
    const rels = DB.synth3NF(S.attrs, S.F);
    return rels.map(Ri => { const P = project(Ri, S.F); const keys = DB.candidateKeys(Ri, split1(P)); return { name: relName(keys[0], S), attrs: Ri, key: keys[0] }; });
  }
  const relHTMLs = (rels) => rels.map(r => `${r.name}(${r.attrs.map(a => r.key && r.key.includes(a) ? `<u>${a}</u>` : a).join(', ')})`).join('<br>');
  function badDesigns(S, good) {
    const out = [];
    // keep a transitive dependency together (2NF only): merge a relation into the one that holds its key as a non-key attribute
    const byKey = good.filter(g => g.key.length === 1);
    for (const g of byKey) { const host = good.find(h => h !== g && h.attrs.includes(g.key[0]) && !h.key.includes(g.key[0]) && h.key.length === 1); if (host) { out.push(good.filter(x => x !== g && x !== host).concat([{ name: host.name, attrs: [...host.attrs, ...g.attrs.filter(a => !host.attrs.includes(a))], key: host.key }])); break; } }
    // drop the link (foreign key) from the relation that references an entity: the facts can't be connected again
    const main = good.find(g => g.key.length > 1) || good[0];
    const fkHost = good.find(h => h.attrs.some(a => !h.key.includes(a) && good.some(g => g !== h && g.key.length === 1 && g.key[0] === a)));
    if (fkHost) { const fk = fkHost.attrs.find(a => !fkHost.key.includes(a) && good.some(g => g !== fkHost && g.key[0] === a)); out.push(good.map(g => g === fkHost ? { name: g.name, attrs: g.attrs.filter(a => a !== fk), key: g.key } : g)); }
    // a dependent attribute stored with the wrong key (in the main relation instead of with its determinant)
    const ent = good.find(g => g !== main && g.key.length === 1 && g.attrs.length > 1);
    if (ent) { const a = ent.attrs.find(x => !ent.key.includes(x)); out.push(good.map(g => g === ent ? { name: g.name, attrs: g.attrs.filter(x => x !== a), key: g.key } : g === main ? { name: g.name, attrs: [...g.attrs, a], key: g.key } : g)); }
    // everything in one relation
    out.push([{ name: S.name, attrs: S.attrs, key: DB.candidateKeys(S.attrs, S.F)[0] }]);
    return out;
  }

  /* natural join of two projections of an instance */
  function rejoin(cols, rows, c1, c2) {
    const proj = cs => { const idx = cs.map(c => cols.indexOf(c)); const seen = new Set(); return rows.map(r => idx.map(i => r[i])).filter(r => { const k = r.join('|'); if (seen.has(k)) return false; seen.add(k); return true; }); };
    const p1 = proj(c1), p2 = proj(c2); const common = c1.filter(c => c2.includes(c));
    const out = [];
    p1.forEach(a => p2.forEach(b => { if (common.every(c => a[c1.indexOf(c)] === b[c2.indexOf(c)])) out.push(cols.map(c => c1.includes(c) ? a[c1.indexOf(c)] : b[c2.indexOf(c)])); }));
    const orig = new Set(rows.map(r => r.join('|')));
    return { p1, p2, out, spurious: out.filter(r => !orig.has(r.join('|'))) };
  }
  function abcInstance() {
    const rows = []; const n = R.int(4, 5);
    for (let t = 0; rows.length < n && t < 50; t++) { const r = [R.pick(['s1', 's2', 's3']), R.pick(['c1', 'c2', 'c3']), R.pick(['Butte', 'Helena'])]; if (!rows.some(x => x.join() === r.join())) rows.push(r); }
    return rows;
  }

  const ONE_NF = [
    [['student_id', 'courses'], [[1, 'CS101, CS132'], [2, 'MATH171']], false, 'courses holds a list to parse.'],
    [['student_id', 'course'], [[1, 'CS101'], [1, 'CS132'], [2, 'MATH171']], true, 'One course per cell; the list became rows.'],
    [['order_id', 'items'], [[500, '2×Mug; 1×Pen'], [501, '1×Lamp']], false, 'items packs several (product, quantity) facts into one cell.'],
    [['book_id', 'authors'], [[7, 'Kim & Lee'], [8, 'Ng']], false, 'Two authors in one cell.'],
    [['member_id', 'phone'], [[1, '406-555-0101'], [2, '406-555-0199']], true, 'Each cell is one phone number.'],
    [['emp_id', 'skills'], [[1, '["sql","python"]'], [2, '["excel"]']], false, 'An array stored as text is still a list to parse.'],
    [['course_id', 'grade'], [['CS101', 'B+'], ['CS132', 'A']], true, 'B+ is one value of the grade attribute.'],
    [['room_id', 'room'], [[1, 'SB 214'], [2, 'SB 301']], true, 'One room code per cell.'],
    [['player_id', 'scores'], [[1, '70, 80, 90'], [2, '60']], false, 'scores holds a list.'],
    [['product_id', 'colors'], [[20, 'red/blue'], [21, 'green']], false, 'Several colours packed in one cell.'],
    [['patient_id', 'visit_date'], [[3, '2026-03-02'], [3, '2026-03-09']], true, 'Each row holds one date.'],
    [['team_id', 'players'], [[1, 'Ana, Ben, Cy'], [2, 'Dee']], false, 'A roster list in one cell.'],
    [['event_id', 'starts_at'], [[1, '2026-04-01 18:00'], [2, '2026-04-02 09:30']], true, 'One timestamp per cell.'],
    [['order_id', 'shipped'], [[500, 'yes'], [501, 'no']], true, 'One true/false value per cell.'],
    [['dept_id', 'employees'], [[1, '101 102 105'], [2, '103']], false, 'Employee IDs packed into one cell, separated by spaces.'],
    [['recipe_id', 'ingredient', 'amount'], [[1, 'flour', '2 cups'], [1, 'sugar', '1 cup']], true, 'One ingredient per row; amount is one value of its attribute.'],
    [['flight', 'stops'], [['MT12', 'DEN-SLC'], ['MT14', 'none']], false, 'A route of several stops is stored as a string to parse.'],
    [['customer_id', 'name'], [[1, 'Ana Diaz'], [2, 'Ben Ortiz']], true, 'One name value per cell (the intended attribute is the full name).'],
  ];
  const FACTS = [
    ['2NF forbids a non-prime attribute from depending on a proper subset of any candidate key.', true, 'That is a partial dependency.'],
    ['A relation whose candidate keys are all single attributes is automatically in 2NF (if it is in 1NF).', true, 'A single attribute has no proper non-empty subset, so no partial dependency is possible.'],
    ['3NF requires, for every nontrivial X → A, that X is a superkey or A is prime.', true, 'The prime-attribute exception is what separates 3NF from BCNF.'],
    ['Only the primary key matters when checking 2NF and 3NF.', false, 'Use every candidate key: both for partial dependencies and for deciding which attributes are prime.'],
    ['A transitive dependency key → X → A with A non-prime violates 3NF.', true, 'X is not a superkey and A is not prime.'],
    ['An update anomaly means the same fact is stored in several rows, so changing it requires several edits.', true, 'Missing one leaves inconsistent copies.'],
    ['An insertion anomaly means a fact can\'t be recorded on its own because the row would lack a key value.', true, 'E.g. a new room\'s floor before any signup uses that room.'],
    ['A deletion anomaly means deleting one fact also removes another, unrelated fact.', true, 'E.g. deleting the last signup for a workshop loses its topic.'],
    ['Any decomposition of a relation into smaller relations is lossless.', false, 'Splitting on attributes that don\'t determine either side can create spurious rows on rejoin.'],
    ['Splitting R into R1 and R2 is lossless when the common attributes determine all of R1 or all of R2.', true, 'Then the common attributes are a key of one side, and the join can\'t invent rows.'],
    ['A lossy decomposition loses rows when the pieces are joined back.', false, 'It usually <b>adds</b> spurious rows; the original information is lost because you can\'t tell which rows are real.'],
    ['Each fact should be stored in the relation whose key determines it.', true, 'That is the guiding rule of normalization.'],
    ['A table with a column holding comma-separated values is not in 1NF.', true, 'Each cell should hold one value of the intended attribute.'],
    ['Every relation in 3NF is also in 2NF.', true, 'The normal forms are cumulative.'],
    ['Normalizing to 3NF always removes the need for joins.', false, 'Normalization usually adds tables, so queries join them back via foreign keys.'],
    ['In T(X, Y, Z) with candidate keys XY and XZ and Z → Y, the relation is in 3NF.', true, 'Z is not a superkey, but Y is prime (it is in the key XY), so the prime-attribute exception applies.'],
    ['When you decompose, the attribute that links the pieces should be a key in one piece and a foreign key in the other.', true, 'That is what lets the join reconstruct the original rows.'],
    ['A partial dependency can only exist when some candidate key has two or more attributes.', true, 'Only a composite key has a proper non-empty subset.'],
    ['If every attribute of R is prime, R is in 3NF.', true, 'Every right side is prime, so the 3NF test passes for every dependency.'],
    ['3NF allows X → A with X not a superkey as long as X is part of the primary key.', false, 'What matters is whether A (the right side) is prime, and every candidate key counts.'],
    ['An insertion anomaly is the same as a duplicate-key error.', false, 'It means a fact has no place to be stored on its own, because the row would need values for an unrelated key.'],
    ['Splitting R(A, B, C) into (A, B) and (B, C) is always lossless.', false, 'Only if B → A or B → C holds as a rule.'],
    ['A non-prime attribute that depends on the whole composite key violates 2NF.', false, 'Depending on the whole key is exactly what 2NF wants; a violation is dependence on a proper part.'],
    ['A relation with a composite primary key cannot be in 3NF.', false, 'Composite keys are fine; what matters is how the non-key attributes depend on them.'],
    ['To reach 3NF you must remove every functional dependency from the relation.', false, 'Dependencies on a superkey are what a good relation keeps; you remove the others by moving them to their own relation.'],
    ['Lossless decomposition is checked on the current rows only.', false, 'It must hold for every valid instance, so it is decided from the dependencies (rules).'],
    ['A relation in 2NF has no update anomalies.', false, 'Transitive dependencies (2NF but not 3NF) still repeat facts.'],
  ];

  defUnit({
    id: 'norm', num: 9, exam: 2, title: 'Normalization', sub: 'Anomalies, 1NF / 2NF / 3NF with all candidate keys and the prime-attribute exception, decomposition and lossless joins',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Name the update, insertion and deletion anomalies of a wide table. (2) Apply 1NF, 2NF, 3NF using <b>every</b> candidate key and the prime-attribute exception. (3) <b>Decompose</b> so each fact is stored with its determinant; label primary and foreign keys. (4) Reason about rejoining: lossless or spurious rows.</div>
<h2>Definitions</h2>
<table><tr><th>Form</th><th>Condition</th></tr>
<tr><td>1NF</td><td>Each cell holds one value of the intended attribute, not a list to parse.</td></tr>
<tr><td>2NF</td><td>1NF, and no non-prime attribute depends on a <b>proper subset</b> of any candidate key (no partial dependency).</td></tr>
<tr><td>3NF</td><td>For each nontrivial X → A: X is a superkey <b>or</b> A is prime. (Implies 2NF.)</td></tr></table>
<div class="box warn"><b>Checklist.</b> (1) Find <b>all</b> candidate keys (closures). (2) Prime = in some candidate key. (3) For each dependency X → A with A non-prime: X a proper part of a key → 2NF violation; X not a superkey → 3NF violation. (4) A dependency whose right side is prime never violates 3NF.</div>
<h2>Anomalies, on signup(member_id, member_name, workshop_id, topic, room_id, room_floor, signed_up_on)</h2>
<ul><li><b>Update:</b> a workshop's topic is repeated on every signup; changing it means editing all of them.</li><li><b>Insertion:</b> a new room and its floor can't be recorded until some signup uses it (the key member_id, workshop_id would be missing).</li><li><b>Deletion:</b> deleting a workshop's last signup also loses its topic and room.</li></ul>
<h2>Decomposing</h2>
<p>Store each fact with its determinant: one relation per left side, with the left side as its key. Keep the determinant in the original relation as a foreign key, so joins rebuild the rows.</p>
${code(`member(member_id, member_name)
room(room_id, room_floor)
workshop(workshop_id, topic, room_id → room)
signup(member_id → member, workshop_id → workshop, signed_up_on)   -- key: (member_id, workshop_id)`)}
<p><b>Lossless</b> (for a split into R1, R2): the shared attributes determine all of R1 or all of R2. Otherwise joining the pieces can create <b>spurious</b> rows.</p>`,
    explore: [
      {
        title: 'Normal-form checker', desc: 'Turn dependencies on and off. Each one is classified against the candidate keys; the verdict updates.',
        mount(el) {
          const A = ['A', 'B', 'C', 'D', 'E'];
          const POOL = [[['A'], ['B']], [['B'], ['C']], [['A', 'D'], ['E']], [['D'], ['E']], [['C'], ['A']], [['E'], ['D']], [['A', 'B'], ['D']], [['C', 'D'], ['E']]];
          const PRESET = [['partial dependency', [0, 2, 3]], ['transitive', [0, 1, 2]], ['prime exception', [6, 1, 4, 2]], ['3NF', [2, 4, 0]]];
          let on = [0, 1, 2];
          el.innerHTML = `<div class="controls">${PRESET.map((p, i) => `<button class="btn sm pre" data-i="${i}">${p[0]}</button>`).join('')}</div><div class="controls"><span class="tog fds">${POOL.map((f, i) => `<button class="btn sm" data-i="${i}">${fdTxt(f, '')}</button>`).join('')}</span></div><div class="out"></div>`;
          const draw = () => {
            $$('.fds button', el).forEach(b => b.classList.toggle('on', on.includes(+b.dataset.i)));
            const F = on.map(i => POOL[i]); const N = DB.normalForm(A, F); const prime = N.prime;
            const rows = N.fds.map(([l, [a]]) => {
              const sup = DB.isSuper(l, A, F), pr = prime.has(a); const partial = !pr && N.keys.some(k => l.every(x => k.includes(x)) && l.length < k.length);
              return `<tr><td><code>${l.join('')} → ${a}</code></td><td>${sup ? 'yes' : 'no'}</td><td>${pr ? 'yes' : 'no'}</td><td class="${partial ? 'bad' : ''}">${partial ? 'yes: violates 2NF' : 'no'}</td><td class="${!sup && !pr ? 'bad' : 'good'}">${sup ? 'ok (superkey)' : pr ? 'ok (A is prime)' : 'violates 3NF'}</td></tr>`;
            }).join('');
            const implied = N.viol2.filter(v => v[2]);
            const nf = N.nf === 'BCNF' ? 3 : N.nf;
            $('.out', el).innerHTML = `<p>R(${A.join(', ')}). Candidate keys: <b>${N.keys.map(k => k.join('')).join(', ')}</b>. Prime: ${[...prime].sort().join(', ')}. Non-prime: ${A.filter(a => !prime.has(a)).join(', ') || '(none)'}.</p><table class="tbl"><tr><th>X → A</th><th>X superkey?</th><th>A prime?</th><th>partial (X ⊂ key, A non-prime)?</th><th>3NF test</th></tr>${rows}</table>${implied.length ? `<p class="small">Implied partial dependencies: ${implied.map(v => `<code>${v[0].join('')} → ${v[1][0]}</code>`).join(', ')}.</p>` : ''}<div class="stepnote">Verdict: <b>${NF_OPTS[nfIdx(nf)]}</b>${N.nf === 3 ? ' (in 3NF thanks to the prime-attribute exception; not BCNF)' : ''}.</div>`;
          };
          $$('.fds button', el).forEach(b => b.onclick = () => { const i = +b.dataset.i; on = on.includes(i) ? on.filter(x => x !== i) : [...on, i]; draw(); });
          $$('.pre', el).forEach(b => b.onclick = () => { on = PRESET[+b.dataset.i][1].slice(); draw(); });
          draw();
        }
      },
      {
        title: 'Anomalies in a wide table', desc: 'The signup table repeats facts. Try each change and see what goes wrong; then see the same change on the decomposed tables.',
        mount(el) {
          const S = DB.FDSCEN.find(s => s.name === 'workshop_signup');
          const ddl = 'CREATE TABLE workshop_signup (member_id integer, member_name text, workshop_id integer, topic text, room_id integer, room_floor integer, signed_up_on date, PRIMARY KEY (member_id, workshop_id));';
          const rows = [[1, 'Ana', 10, 'SQL', 3, 2, '2026-03-02'], [2, 'Ben', 10, 'SQL', 3, 2, '2026-03-03'], [2, 'Ben', 11, 'Excel', 4, 1, '2026-03-03'], [3, 'Cy', 10, 'SQL', 3, 2, '2026-03-05'], [3, 'Cy', 12, 'Python', 3, 2, '2026-03-06']];
          const data = `INSERT INTO workshop_signup VALUES ${rows.map(r => `(${r.map(v => typeof v === 'string' ? `'${v}'` : v).join(', ')})`).join(', ')};`;
          const ACT = [
            ['Update', 'UPDATE workshop_signup SET topic = \'Advanced SQL\' WHERE member_id = 1 AND workshop_id = 10;', 'Only one copy of workshop 10\'s topic changed; the other rows still say SQL. The table now contradicts workshop_id → topic. (<b>update anomaly</b>) In the decomposed design the topic is stored once, in workshop.'],
            ['Insert', 'INSERT INTO workshop_signup (room_id, room_floor) VALUES (5, 3);', 'Room 5 is on floor 3, but that fact can\'t be stored without a member and a workshop: the key columns would be NULL. (<b>insertion anomaly</b>) In the decomposed design it is one row in room.'],
            ['Delete', 'DELETE FROM workshop_signup WHERE workshop_id = 11;', 'Ben\'s only Excel signup is gone, and with it the facts that workshop 11 is Excel in room 4, and room 4 is on floor 1. (<b>deletion anomaly</b>) In the decomposed design only the signup row is deleted.'],
          ];
          el.innerHTML = `<div class="controls"><button class="btn sm reset">↺ Reset</button>${ACT.map((a, i) => `<button class="btn sm act" data-i="${i}">${a[0]}</button>`).join('')}</div><div class="out"></div>`;
          let E;
          const show = (msg, res) => { $('.out', el).innerHTML = (msg || '') + DB.tableHTML(E, 'workshop_signup', { rowNums: true }) + (res || ''); };
          const reset = () => { E = DB.fromSql(ddl + data); show('<p class="muted">Facts repeated: workshop 10 → SQL, room 3 (three times); room 3 → floor 2 (four times).</p>'); };
          $$('.act', el).forEach(b => b.onclick = () => { reset(); const [, sql, why] = ACT[+b.dataset.i]; const out = DB.runHTML(E, sql, { inPlace: true }); show(`${code(esc(sql))}${out}<div class="stepnote">${why}</div>`); });
          $('.reset', el).onclick = reset; reset();
        }
      },
      {
        title: 'Split and rejoin', desc: 'Split R(student, course, city) two ways and join the pieces back. Spurious rows are rows that were never in R.',
        mount(el) {
          const cols = ['student', 'course', 'city'];
          const SPLITS = [[['student', 'course'], ['student', 'city']], [['student', 'course'], ['course', 'city']], [['student', 'city'], ['course', 'city']]];
          let rows = abcInstance(), k = 0;
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><button class="btn sm fd">make student → city true</button><span class="tog sp">${SPLITS.map((s, i) => `<button class="btn sm" data-i="${i}">(${s[0].join(', ')}) + (${s[1].join(', ')})</button>`).join('')}</span></div><div class="out"></div>`;
          const draw = () => {
            $$('.sp button', el).forEach(b => b.classList.toggle('on', +b.dataset.i === k));
            const [c1, c2] = SPLITS[k]; const J = rejoin(cols, rows, c1, c2); const sp = new Set(J.spurious.map(r => r.join('|')));
            const common = c1.filter(c => c2.includes(c));
            const holds = !DB.fdViolation(rows, [cols.indexOf(common[0])], [cols.indexOf(c1.find(c => c !== common[0]))]) || !DB.fdViolation(rows, [cols.indexOf(common[0])], [cols.indexOf(c2.find(c => c !== common[0]))]);
            $('.out', el).innerHTML = `<div class="rels">${DB.relHTML('R', cols, rows)}${DB.relHTML('R1', c1, J.p1)}${DB.relHTML('R2', c2, J.p2)}${DB.relHTML('R1 ⋈ R2', cols, J.out, { rowCls: (i, r) => sp.has(r.join('|')) ? 'hl5' : '' })}</div><div class="stepnote">${J.spurious.length ? `<b class="bad">${J.spurious.length} spurious row(s)</b> (shaded): the shared attribute ${common[0]} does not determine either piece in this data.` : `<b class="good">No spurious rows</b>${holds ? `: here ${common[0]} determines the rest of one piece.` : ' in this data.'}`} A split is guaranteed lossless only when the shared attributes determine one piece <i>by rule</i>.</div>`;
          };
          $$('.sp button', el).forEach(b => b.onclick = () => { k = +b.dataset.i; draw(); });
          $('.newg', el).onclick = () => { rows = abcInstance(); draw(); };
          $('.fd', el).onclick = () => { const m = new Map(); rows.forEach(r => { if (!m.has(r[0])) m.set(r[0], r[2]); r[2] = m.get(r[0]); }); const seen = new Set(); rows = rows.filter(r => { const s = r.join('|'); if (seen.has(s)) return false; seen.add(s); return true; }); draw(); };
          draw();
        }
      },
    ],
    practice: [
      {
        id: 'nf', title: 'Which normal form?', gen() {
          let A, F, label, N;
          const target = R.int(1, 3); let SX = null; if (!R.chance(0.55)) for (let t = 0; t < 15 && !SX; t++) { const X = scenRel(); const n0 = DB.normalForm(X.A, X.F).nf; if ((n0 === 'BCNF' ? 3 : n0) === target) SX = X; }
          if (!SX) { const X = abstractRel(target); A = X.A; F = X.F; N = X.N; label = `<p>R(${A.join(', ')}) is in 1NF, with ${F.map(f => `<code>${fdTxt(f, '')}</code>`).join(' &nbsp; ')}</p>`; }
          else { const X = SX; A = X.A; F = X.F; N = DB.normalForm(A, F); label = `<p>${X.name}(${A.join(', ')}) is in 1NF, with</p><ul>${F.map(f => `<li><code>${fdTxt(f)}</code></li>`).join('')}</ul>`; }
          const nf = N.nf === 'BCNF' ? 3 : N.nf; const sep = A[0].length > 1 ? ', ' : '';
          const keys = N.keys.map(k => k.join(sep || '')).map(k => sep ? `{${k}}` : k);
          const bad = nf === 1 ? N.viol2[0] : nf === 2 ? N.viol3[0] : null;
          return {
            prompt: label,
            parts: [mcFixed('The relation is', NF_OPTS, nfIdx(nf), { inline: true })],
            solution: `<p>Candidate keys: <b>${keys.join(', ')}</b>. Prime: ${[...N.prime].join(', ')}.</p><p>${nf === 1 ? `<code>${bad[0].join(sep)} → ${bad[1][0]}</code> is a partial dependency: ${bad[0].join(sep)} is a proper part of a key and ${bad[1][0]} is non-prime${bad[2] ? ' (implied by the listed dependencies)' : ''}. Not 2NF.` : nf === 2 ? `No partial dependencies, but <code>${bad[0].join(sep)} → ${bad[1][0]}</code>: ${bad[0].join(sep)} is not a superkey and ${bad[1][0]} is non-prime. Not 3NF.` : `Every dependency has a superkey on the left or a prime attribute on the right${N.nf === 3 ? ' (at least one relies on the prime-attribute exception)' : ''}.`}</p>`
          };
        }
      },
      {
        id: 'violates', title: 'Classify each dependency', gen() {
          const X = abstractRel(R.pick([1, 2, 2, 3])); const { A, F, N } = X;
          const fd = R.pick(F); const [l, [a]] = fd; const sup = DB.isSuper(l, A, F), pr = N.prime.has(a);
          const partial = !pr && N.keys.some(k => l.every(x => k.includes(x)) && l.length < k.length);
          return {
            prompt: `<p>R(${A.join(', ')}) with ${F.map(f => `<code>${fdTxt(f, '')}</code>`).join(' &nbsp; ')}. Candidate keys: <b>${N.keys.map(k => k.join('')).join(', ')}</b>.</p>`,
            parts: [YN(`For <code>${l.join('')} → ${a}</code>: is ${l.join('')} a superkey?`, sup), YN(`Is ${a} prime?`, pr), YN(`Does <code>${l.join('')} → ${a}</code> violate 3NF?`, !sup && !pr)],
            solution: `<p>${l.join('')}⁺ = {${A.filter(x => DB.closure(l, F).set.has(x)).join(', ')}}: ${sup ? 'a superkey' : 'not a superkey'}. ${a} is ${pr ? 'in a candidate key, so prime' : 'in no candidate key, so non-prime'}. ${sup ? 'Superkey on the left: fine.' : pr ? 'Prime right side: allowed by the 3NF exception.' : `Neither: violates 3NF${partial ? ' (and it is a partial dependency, so 2NF too)' : ''}.`}</p>`
          };
        }
      },
      {
        id: 'anomaly', title: 'Name the anomaly', gen() {
          const S = R.pick(DB.FDSCEN); const key = DB.candidateKeys(S.attrs, S.F)[0];
          const fd = R.pick(S.F.filter(([l]) => !DB.isSuper(l, S.attrs, S.F))); const [l, r] = fd; const a = R.pick(r);
          const k = R.int(0, 2); const L = l.join(', ');
          const txt = [
            `The ${a} of a given ${L} is copied into every ${S.name} row with that ${L}. A clerk changes it in one row only.`,
            `We want to record a new ${L} and its ${a}, but there is no ${S.name} involving it yet, so the row would have no value for the key (${key.join(', ')}).`,
            `A given ${L} appears in only one ${S.name} row. Deleting that row also removes the only record of its ${a}.`,
          ][k];
          return { prompt: `<p><b>${S.name}</b>(${S.attrs.join(', ')}), key (${key.join(', ')}), with <code>${fdTxt([l, [a]])}</code>.</p>`, parts: [mcFixed(txt + ' Which anomaly is this?', ['update anomaly', 'insertion anomaly', 'deletion anomaly'], k, { inline: true })], solution: `<p><b>${['Update', 'Insertion', 'Deletion'][k]} anomaly.</b> The fact ${L} → ${a} is stored in ${S.name} although ${L} is not a key there. Moving it to its own relation keyed by ${L} removes all three anomalies.</p>` };
        }
      },
      {
        id: 'decomp', title: 'Choose the 3NF decomposition', gen() {
          const S = R.pick(DB.FDSCEN); const good = design(S); const bads = R.shuffle(badDesigns(S, good)).slice(0, 3);
          const opts = R.shuffle([good, ...bads]); const fdDep = R.pick(S.F.filter(([l]) => l.length === 1)); const a = fdDep[1][0];
          const holder = good.find(g => g.attrs.includes(a) && g.key.join() === fdDep[0].join());
          return {
            prompt: `<p><b>${S.name}</b>(${S.attrs.join(', ')})</p><ul>${S.rules.map(x => `<li>${x}</li>`).join('')}</ul>`,
            parts: [mcFixed('Which design is in 3NF, lossless, and stores each fact with its determinant?', opts.map(relHTMLs), opts.indexOf(good)), mcPart(`In that design, which relation stores ${a}?`, holder.name, good.filter(g => g !== holder).map(g => g.name).concat([S.name + '_extra']).slice(0, 3))],
            solution: `<p>Dependencies: ${S.F.map(f => `<code>${fdTxt(f)}</code>`).join('; ')}.</p><p>${relHTMLs(good)}</p><p>One relation per determinant, keyed by it; each determinant stays in the relation that references it (a foreign key), so joins rebuild every original row. The other designs either keep a transitive dependency, put an attribute with the wrong key, drop the linking attribute (lossy), or keep the wide table.</p>`
          };
        }
      },
      {
        id: 'lossless', title: 'Lossless split?', gen() {
          const want = R.chance(0.5); let A, F, R1, R2, ok;
          for (let t = 0; t < 200; t++) {
            A = ['A', 'B', 'C', 'D', 'E'].slice(0, R.int(4, 5)); F = []; for (let k = R.int(2, 3); F.length < k;) { const l = R.sample(A, R.chance(0.35) ? 2 : 1).sort(); const r = R.pick(A.filter(x => !l.includes(x))); if (!F.some(f => f[0].join() === l.join() && f[1][0] === r)) F.push([l, [r]]); }
            if (!F.length) continue;
            const common = R.sample(A, 1); const rest = R.shuffle(A.filter(x => !common.includes(x))); const cut = R.int(1, rest.length - 1);
            R1 = [...common, ...rest.slice(0, cut)].sort(); R2 = [...common, ...rest.slice(cut)].sort();
            ok = DB.losslessBinary(R1, R2, F); if (ok === want) break;
          }
          const c = R1.filter(x => R2.includes(x)); const cl = DB.closure(c, F).set;
          return {
            prompt: `<p>R(${A.join(', ')}) with ${F.map(f => `<code>${fdTxt(f, '')}</code>`).join(' &nbsp; ')}</p><p>Split into R1(${R1.join(', ')}) and R2(${R2.join(', ')}).</p>`,
            parts: [YN('Is the split lossless (guaranteed for every valid instance)?', ok)],
            solution: `<p>Shared: ${c.join(', ')}. {${c.join(', ')}}⁺ = {${A.filter(x => cl.has(x)).join(', ')}}. ${ok ? `It contains all of ${R1.every(x => cl.has(x)) ? 'R1' : 'R2'}, so ${c.join('')} is a key of that piece and the join can't create spurious rows.` : 'It contains neither all of R1 nor all of R2, so some valid instance rejoins with spurious rows.'}</p>`
          };
        }
      },
      {
        id: 'spurious', title: 'Rejoin and count', gen() {
          const cols = ['student', 'course', 'city']; const clean = R.chance(0.45); let rows, SPL, J;
          for (let t = 0; t < 60; t++) { rows = abcInstance(); SPL = R.pick([[['student', 'course'], ['course', 'city']], [['student', 'city'], ['course', 'city']], [['student', 'course'], ['student', 'city']]]); J = rejoin(cols, rows, SPL[0], SPL[1]); if (!J.spurious.length === clean) break; }
          return {
            prompt: DB.relHTML('R', cols, rows) + `<p>R1 = π<sub>${SPL[0].join(', ')}</sub>(R), R2 = π<sub>${SPL[1].join(', ')}</sub>(R) (duplicates removed).</p>`,
            parts: [{ type: 'fields', q: 'How many rows does R1 ⋈ R2 (natural join) have?', fields: [{ label: 'rows', w: 3, answer: String(J.out.length), check: ck.int(J.out.length) }] }, YN('Does the join give back exactly R?', !J.spurious.length)],
            solution: `<div class="rels">${DB.relHTML('R1', SPL[0], J.p1)}${DB.relHTML('R2', SPL[1], J.p2)}${DB.relHTML('R1 ⋈ R2', cols, J.out, { rowCls: (i, r) => J.spurious.some(s => s.join() === r.join()) ? 'hl5' : '' })}</div><p>${J.spurious.length ? `${J.spurious.length} spurious row(s), shaded.` : 'No spurious rows in this instance.'}</p>`
          };
        }
      },
      {
        id: 'onenf', title: 'Is it in 1NF?', gen() {
          const [cols, rows, ok, why] = R.pick(ONE_NF);
          return { prompt: DB.relHTML('', cols, rows), parts: [YN('Is this table in 1NF?', ok)], solution: `<p><b>${ok ? 'Yes' : 'No'}.</b> ${why}</p>` };
        }
      },
      {
        id: 'facts', title: 'True or false: normalization', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
