/* UNIT 8 — Functional dependencies */
(() => {
  /* Scenario relations (shared with Unit 9 through DB.FDSCEN). F: [lhs, rhs] over attribute names. */
  const FDSCEN = [
    { name: 'visit', attrs: ['patient_id', 'patient_name', 'doctor_id', 'doctor_name', 'clinic_id', 'clinic_city', 'visit_date', 'fee'],
      rules: ['Each patient ID identifies one patient name.', 'Each doctor ID identifies one doctor name and the one clinic where that doctor works.', 'Each clinic ID identifies one city; a city can have several clinics.', 'A patient sees a given doctor at most once per date, and that visit has one fee.', 'Names are not unique.'],
      F: [[['patient_id'], ['patient_name']], [['doctor_id'], ['doctor_name', 'clinic_id']], [['clinic_id'], ['clinic_city']], [['patient_id', 'doctor_id', 'visit_date'], ['fee']]],
      ent: { patient: ['patient_id', 'patient_name'], doctor: ['doctor_id', 'doctor_name', 'clinic_id'], clinic: ['clinic_id', 'clinic_city'] } },
    { name: 'offering', attrs: ['course_id', 'title', 'dept_id', 'dept_name', 'section_no', 'term', 'instructor_id', 'instructor_name'],
      rules: ['Each course ID identifies one title and one department.', 'Each department ID identifies one department name.', 'A course has numbered sections each term; a (course, section number, term) has one instructor.', 'Each instructor ID identifies one instructor name.', 'Titles and names are not unique.'],
      F: [[['course_id'], ['title', 'dept_id']], [['dept_id'], ['dept_name']], [['course_id', 'section_no', 'term'], ['instructor_id']], [['instructor_id'], ['instructor_name']]] },
    { name: 'shipment', attrs: ['order_id', 'customer_id', 'customer_email', 'ship_date', 'carrier_id', 'carrier_name', 'product_id', 'product_name', 'qty'],
      rules: ['Each order belongs to one customer, ships on one date with one carrier.', 'Each customer ID identifies one email.', 'Each carrier ID identifies one carrier name.', 'Each product ID identifies one product name.', 'An order contains a product at most once, with one quantity.'],
      F: [[['order_id'], ['customer_id', 'ship_date', 'carrier_id']], [['customer_id'], ['customer_email']], [['carrier_id'], ['carrier_name']], [['product_id'], ['product_name']], [['order_id', 'product_id'], ['qty']]] },
    { name: 'game_entry', attrs: ['player_id', 'player_name', 'team_id', 'team_city', 'game_id', 'game_date', 'points'],
      rules: ['Each player ID identifies one player name and the one team the player is on.', 'Each team ID identifies one city.', 'Each game ID identifies one date.', 'A player has one points total per game.', 'Names and cities are not unique.'],
      F: [[['player_id'], ['player_name', 'team_id']], [['team_id'], ['team_city']], [['game_id'], ['game_date']], [['player_id', 'game_id'], ['points']]] },
    { name: 'rental', attrs: ['car_id', 'model', 'seats', 'customer_id', 'customer_name', 'start_date', 'branch_id', 'branch_phone', 'price'],
      rules: ['Each car ID identifies one model and the one branch that owns the car.', 'Each model has one number of seats.', 'Each customer ID identifies one customer name.', 'Each branch ID identifies one phone number.', 'A car starts at most one rental per date; that rental has one customer and one price.'],
      F: [[['car_id'], ['model', 'branch_id']], [['model'], ['seats']], [['customer_id'], ['customer_name']], [['branch_id'], ['branch_phone']], [['car_id', 'start_date'], ['customer_id', 'price']]] },
    { name: 'workshop_signup', attrs: ['member_id', 'member_name', 'workshop_id', 'topic', 'room_id', 'room_floor', 'signed_up_on'],
      rules: ['Each member ID identifies one name.', 'Each workshop ID identifies one topic and one room.', 'Each room ID identifies one floor.', 'A member signs up for a workshop at most once, on one date.'],
      F: [[['member_id'], ['member_name']], [['workshop_id'], ['topic', 'room_id']], [['room_id'], ['room_floor']], [['member_id', 'workshop_id'], ['signed_up_on']]] },
  ];
  DB.FDSCEN = FDSCEN;

  const fdTxt = ([l, r]) => `${l.join(', ')} → ${r.join(', ')}`;
  const abstractF = (A, n) => {
    for (let t = 0; t < 200; t++) {
      const F = []; const seen = new Set();
      while (F.length < n) {
        const l = R.sample(A, R.chance(0.35) ? 2 : 1).sort(); const r = R.pick(A.filter(a => !l.includes(a)));
        const k = l.join('') + r; if (seen.has(k)) continue; seen.add(k); F.push([l, [r]]);
      }
      const keys = DB.candidateKeys(A, F); if (keys[0].length < A.length && keys[0].length <= 3) return F;
    }
    return [[[A[0]], [A[1]]], [[A[1]], [A[2]]]];
  };
  const Fhtml = F => F.map(f => `<code>${fdTxt(f).replace(/, /g, '')}</code>`).join(' &nbsp; ');
  const Fnamed = F => `<ul>${F.map(f => `<li><code>${fdTxt(f)}</code></li>`).join('')}</ul>`;

  /* small instance over A..D for "does X → Y hold here?" */
  const DOM = { A: [1, 2, 3], B: ['a', 'b'], C: ['red', 'blue', 'green'], D: ['x', 'y', 'z'] };
  function instanceFor(X, Y, holds, n) {
    const cols = ['A', 'B', 'C', 'D'];
    for (let t = 0; t < 300; t++) {
      const rows = range(n).map(() => cols.map(c => R.pick(DOM[c])));
      const xi = X.map(x => cols.indexOf(x)), yi = Y.map(y => cols.indexOf(y));
      if (holds) { const m = new Map(); rows.forEach(r => { const k = xi.map(i => r[i]).join('|'); if (!m.has(k)) m.set(k, yi.map(i => r[i])); yi.forEach((i, j) => r[i] = m.get(k)[j]); }); }
      const uniq = new Set(rows.map(r => r.join('|'))).size === rows.length;
      const v = DB.fdViolation(rows, xi, yi);
      const agreeing = rows.some((r, i) => rows.some((s, j) => j > i && xi.every(k => r[k] === s[k])));
      if (uniq && (holds ? !v && agreeing : !!v)) return { cols, rows, xi, yi, v };
    }
    return null;
  }
  /* random instance consistent with a scenario's FDs */
  function scenInstance(S, n) {
    const keys = DB.candidateKeys(S.attrs, S.F);
    const dom = a => /date/.test(a) ? ['2026-03-02', '2026-03-03', '2026-03-09'] : /name/.test(a) ? R.sample(DB.NAMES.slice(0, 6), 3) : /city/.test(a) ? DB.CITIES.slice(0, 3) : /(fee|price|points|qty)/.test(a) ? [10, 20, 30, 40] : /(email|phone)/.test(a) ? ['x1', 'x2', 'x3'].map(x => a.split('_')[0][0] + x) : [1, 2, 3];
    const D = Object.fromEntries(S.attrs.map(a => [a, dom(a)]));
    for (let t = 0; t < 100; t++) {
      let rows = range(n).map(() => S.attrs.map(a => R.pick(D[a])));
      for (let pass = 0; pass < 6; pass++) S.F.forEach(([l, r]) => { const m = new Map(); const li = l.map(a => S.attrs.indexOf(a)), ri = r.map(a => S.attrs.indexOf(a)); rows.forEach(row => { const k = li.map(i => row[i]).join('|'); if (!m.has(k)) m.set(k, ri.map(i => row[i])); ri.forEach((i, j) => row[i] = m.get(k)[j]); }); });
      const ki = keys[0].map(a => S.attrs.indexOf(a)); const seen = new Set(); rows = rows.filter(r => { const k = ki.map(i => r[i]).join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
      if (rows.length >= n - 1) return rows;
    }
    return [];
  }

  const FACTS = [
    ['X → Y means: any two rows that agree on X must agree on Y, in every valid state of the database.', true, 'It is a rule about all valid data, not a fact about the current rows.'],
    ['If X → Y holds in today\'s rows, it is a functional dependency of the schema.', false, 'Sample agreement only fails to disprove it. A domain rule is what justifies it.'],
    ['One pair of rows that agree on X but differ on Y disproves X → Y.', true, 'A single counterexample is enough.'],
    ['If X → Y and Y → Z, then X → Z.', true, 'Transitivity: follow the chain.'],
    ['If AB → C, then A → C.', false, 'A larger determinant does not mean a part of it suffices. (The reverse holds: A → C implies AB → C.)'],
    ['If A → BC, then A → B and A → C.', true, 'Decomposition: a determinant determines each part of what it determines.'],
    ['If A → C and B → C, then AB → C.', true, 'Adding attributes to the left side keeps a dependency true.'],
    ['A superkey is an attribute set whose closure contains every attribute of the relation.', true, 'Equivalently, it determines the whole row.'],
    ['A candidate key is a superkey with the fewest attributes among all superkeys.', false, 'It is a <b>minimal</b> superkey: no proper subset is a superkey. Candidate keys can have different sizes.'],
    ['An attribute that never appears on the right side of any dependency must be part of every candidate key.', true, 'Nothing else can determine it.'],
    ['A prime attribute is an attribute in at least one candidate key.', true, 'Check every candidate key, not just the primary key.'],
    ['A trivial dependency such as AB → A carries no information about the data.', true, 'It holds in every relation.'],
    ['If name → city holds in a sample of 5 rows, then two people with the same name always live in the same city.', false, 'The sample can\'t establish a rule; only the domain can.'],
    ['The closure X+ is the set of all attributes that X determines using the given dependencies.', true, 'Start from X and keep adding right sides whose left side is already inside.'],
    ['A relation can have more than one candidate key.', true, 'E.g. with A → B and B → A over (A, B, C) with C needed: AC and BC.'],
    ['If A → B, then B → A.', false, 'Dependencies are not symmetric: each student ID has one name, but a name can belong to several IDs.'],
    ['If AB → C, then A → C or B → C.', false, 'Both parts may be needed together, as (student, section) → grade.'],
    ['Every attribute set that contains a candidate key is a candidate key.', false, 'It is a superkey, but not minimal unless it equals the key.'],
    ['If the closure of A is {A, B}, then A → C fails in some valid state.', true, 'C is not derivable from A, so the rules allow two rows with the same A and different C.'],
    ['A primary key is always the only candidate key.', false, 'It is the one candidate key chosen; others may exist and still count for normal forms.'],
    ['X → Y can hold even if no two rows in the current table agree on X.', true, 'Then the sample says nothing either way; the rule comes from the domain.'],
  ];

  defUnit({
    id: 'fd', num: 8, exam: 2, title: 'Functional dependencies', sub: 'X → Y as a rule for every valid state, counterexamples, closures, superkeys, candidate keys and prime attributes',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Decide whether X → Y holds in a small instance; give a <b>counterexample</b> (two rows) when it fails. (2) Separate "holds in this sample" from "is a rule of the domain". (3) Turn stated rules into dependencies. (4) Compute a <b>closure</b>, identify <b>superkeys</b>, <b>candidate keys</b> and <b>prime</b> / non-prime attributes.</div>
<h2>Definition</h2>
<p><b>X → Y</b>: rows that agree on X must agree on Y, in <b>every valid state</b> of the database.</p>
<table><tr><th>Row</th><th>X</th><th>Y</th><th>Z</th></tr><tr><td>1</td><td>5</td><td>p</td><td>sun</td></tr><tr><td>2</td><td>5</td><td>q</td><td>rain</td></tr><tr><td>3</td><td>7</td><td>p</td><td>snow</td></tr></table>
<p>X → Y fails here: rows 1 and 2 agree on X = 5 but differ on Y. One such pair is enough. Y → X also fails (rows 1, 3). Z → X holds in this sample, but that does not make it a rule.</p>
<div class="box warn"><b>Sample vs rule.</b> A table can only <i>disprove</i> a dependency. Whether it is a rule comes from the requirements: "each doctor ID identifies one clinic" gives doctor_id → clinic_id; "names are not unique" means name → anything fails in general.</div>
<h2>Closure and keys</h2>
<p><b>Closure X⁺</b>: start with X; while some dependency L → R has L ⊆ X⁺, add R. X is a <b>superkey</b> when X⁺ is every attribute. A <b>candidate key</b> is a minimal superkey (remove any attribute and it stops being one). <b>Prime</b> attributes are in at least one candidate key.</p>
<div class="box good"><b>Finding candidate keys.</b> Attributes that appear on no right side must be in every key. Start from them, take the closure, and add attributes only as needed. Check smaller sets first; skip any superset of a key you already found.</div>
<p>Example: R(A, B, C, D) with A → B, B → C. D is on no right side and A is on no right side, so AD must be in every key. AD⁺ = {A, D, B, C}: AD is the only candidate key. Prime: A, D. Non-prime: B, C.</p>`,
    explore: [
      {
        title: 'Test a dependency on data', desc: 'Pick the left and right sides. Click a cell to change its value. A failing pair of rows is highlighted.',
        mount(el) {
          const cols = ['A', 'B', 'C', 'D'];
          let rows = instanceFor(['A'], ['C'], false, 6).rows, X = ['A'], Y = ['C'];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button></div><div class="controls">left side: <span class="tog lx">${cols.map(c => `<button class="btn sm" data-c="${c}">${c}</button>`).join('')}</span> → right side: <span class="tog ry">${cols.map(c => `<button class="btn sm" data-c="${c}">${c}</button>`).join('')}</span></div><div class="out"></div>`;
          const draw = () => {
            $$('.lx button', el).forEach(b => b.classList.toggle('on', X.includes(b.dataset.c)));
            $$('.ry button', el).forEach(b => b.classList.toggle('on', Y.includes(b.dataset.c)));
            const xi = X.map(c => cols.indexOf(c)), yi = Y.map(c => cols.indexOf(c));
            const v = X.length && Y.length ? DB.fdViolation(rows, xi, yi) : null;
            const trivial = Y.every(y => X.includes(y));
            $('.out', el).innerHTML = DB.relHTML('', cols, rows, { rowNums: true, rowCls: i => v && v.includes(i) ? 'hl5' : '', cellCls: (i, j) => 'click' + (xi.includes(j) ? ' newc' : '') }) + `<div class="stepnote">${!X.length || !Y.length ? 'Pick both sides.' : v ? `<b class="bad">${X.join('')} → ${Y.join('')} fails here</b>: rows ${v[0] + 1} and ${v[1] + 1} agree on ${X.join(', ')} but differ on ${Y.filter(y => rows[v[0]][cols.indexOf(y)] !== rows[v[1]][cols.indexOf(y)]).join(', ')}.` : `<b class="good">${X.join('')} → ${Y.join('')} holds in these rows</b>${trivial ? ' (it is trivial: the right side is inside the left side)' : ''}. That does not make it a rule for all valid data.`}</div>`;
            $$('table.rel tr', el).forEach((tr, i) => { if (!i) return; [...tr.children].slice(1).forEach((td, j) => td.onclick = () => { const d = DOM[cols[j]]; rows[i - 1][j] = d[(d.indexOf(rows[i - 1][j]) + 1) % d.length]; draw(); }); });
          };
          const flip = (arr, c) => arr.includes(c) ? arr.filter(x => x !== c) : [...arr, c].sort();
          $$('.lx button', el).forEach(b => b.onclick = () => { X = flip(X, b.dataset.c); draw(); });
          $$('.ry button', el).forEach(b => b.onclick = () => { Y = flip(Y, b.dataset.c); draw(); });
          $('.newg', el).onclick = () => { rows = instanceFor(['A'], ['C'], R.chance(0.5), 6).rows; draw(); };
          draw();
        }
      },
      {
        title: 'Closure stepper and keys', desc: 'Choose a starting set and step through its closure. The panel lists every candidate key and the prime attributes.',
        mount(el) {
          let A, F, X, k = 0;
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New dependencies</button></div><div class="fds"></div><div class="controls">X = <span class="tog xs"></span><button class="btn sm step">Next step ▶</button><button class="btn sm all">All steps</button></div><div class="out"></div>`;
          const draw = () => {
            $('.fds', el).innerHTML = `<p>R(${A.join(', ')}) with ${Fhtml(F)}</p>`;
            $('.xs', el).innerHTML = A.map(a => `<button class="btn sm ${X.includes(a) ? 'on' : ''}" data-a="${a}">${a}</button>`).join('');
            $$('.xs button', el).forEach(b => b.onclick = () => { X = X.includes(b.dataset.a) ? X.filter(x => x !== b.dataset.a) : [...X, b.dataset.a].sort(); k = 0; draw(); });
            const c = DB.closure(X, F); const shown = c.steps.slice(0, k); const cur = new Set(X); shown.forEach(s => s.add.forEach(a => cur.add(a)));
            const done = k >= c.steps.length; const keys = DB.candidateKeys(A, F); const prime = [...new Set(keys.flat())].sort();
            $('.out', el).innerHTML = `<div class="log">${['start: {' + X.join(', ') + '}', ...shown.map((s, i) => `${fdTxt(s.fd).replace(/, /g, '')} applies (left side inside) → add ${s.add.join(', ')}`)].map((t, i, a) => `<div class="${i === a.length - 1 ? 'last' : ''}">${t}</div>`).join('')}</div>`
              + `<div class="stepnote">${X.length ? `${X.join('')}⁺ so far = {${A.filter(a => cur.has(a)).join(', ')}}${done ? ` — <b>final</b>. ${c.set.size === A.length ? `${X.join('')} is a <b>superkey</b>${keys.some(kk => DB.sameSet(kk, X)) ? ' and a <b>candidate key</b> (no proper subset is a superkey)' : ', but not minimal: it contains the key ' + keys.find(kk => kk.every(a => X.includes(a))).join('')}.` : `${X.join('')} is not a superkey (missing ${A.filter(a => !c.set.has(a)).join(', ')}).`}` : ''}` : 'Pick X.'}</div>`
              + `<p>Candidate keys: <b>${keys.map(kk => kk.join('')).join(', ')}</b>. Prime: ${prime.join(', ')}. Non-prime: ${A.filter(a => !prime.includes(a)).join(', ') || '(none)'}.</p>`;
          };
          const fresh = () => { A = ['A', 'B', 'C', 'D', 'E'].slice(0, R.int(4, 5)); F = abstractF(A, R.int(3, 4)); X = [A[0]]; k = 0; draw(); };
          $('.step', el).onclick = () => { k++; draw(); };
          $('.all', el).onclick = () => { k = 99; draw(); };
          $('.newg', el).onclick = fresh; fresh();
        }
      },
    ],
    practice: [
      {
        id: 'holds', title: 'Does X → Y hold in these rows?', gen() {
          let I, X, Y; const holds = R.chance(0.5);
          for (let t = 0; t < 20 && !I; t++) { X = R.sample(['A', 'B', 'C', 'D'], R.chance(0.3) ? 2 : 1).sort(); Y = [R.pick(['A', 'B', 'C', 'D'].filter(c => !X.includes(c)))]; I = instanceFor(X, Y, holds, R.int(5, 6)); }
          const { rows, xi, yi } = I;
          const pairOk = s => { const n = (String(s).match(/\d+/g) || []).map(Number); if (n.length !== 2) return false; const [i, j] = [n[0] - 1, n[1] - 1]; return i !== j && rows[i] && rows[j] && xi.every(k => rows[i][k] === rows[j][k]) && yi.some(k => rows[i][k] !== rows[j][k]); };
          return {
            prompt: DB.relHTML('', I.cols, rows, { rowNums: true }) + `<p class="small muted">Row numbers are labels, not attributes.</p>`,
            parts: [YN(`Does <b>${X.join(', ')} → ${Y[0]}</b> hold in this instance?`, holds),
              { type: 'fields', q: 'If it fails, give two row numbers that show it; if it holds, write none.', fields: [{ label: 'rows', w: 8, answer: holds ? 'none' : `${I.v[0] + 1}, ${I.v[1] + 1}`, check: holds ? (s => /^\s*none\s*$/i.test(s)) : pairOk }] }],
            solution: holds ? `<p><b>Holds.</b> Every group of rows that agree on ${X.join(', ')} also agrees on ${Y[0]}. (That still does not prove it is a rule.)</p>` : `<p><b>Fails.</b> Rows ${I.v[0] + 1} and ${I.v[1] + 1} agree on ${X.join(', ')} but differ on ${Y[0]}. (Any such pair is accepted.)</p>`
          };
        }
      },
      {
        id: 'rule', title: 'Which dependencies follow from the rules?', gen() {
          const S = R.pick(FDSCEN); const want = R.chance(0.5);
          let X, Y, ok;
          for (let t = 0; t < 100; t++) {
            X = R.sample(S.attrs, R.chance(0.25) ? 2 : 1); Y = R.pick(S.attrs.filter(a => !X.includes(a)));
            ok = DB.closure(X, S.F).set.has(Y); if (ok === want) break;
          }
          const c = DB.closure(X, S.F);
          return {
            prompt: `<p><b>${S.name}</b>(${S.attrs.join(', ')})</p><ul>${S.rules.map(r => `<li>${r}</li>`).join('')}</ul>`,
            parts: [YN(`Must <b>${X.join(', ')} → ${Y}</b> hold in every valid state?`, ok)],
            solution: `<p>From the rules: ${Fnamed(S.F)}</p><p>{${X.join(', ')}}⁺ = {${S.attrs.filter(a => c.set.has(a)).join(', ')}}${c.steps.length ? ` (via ${c.steps.map(s => fdTxt(s.fd)).join('; ')})` : ''}. ${ok ? `It contains ${Y}, so the dependency follows.` : `${Y} is not in it, so the rules allow two rows that agree on ${X.join(', ')} but differ on ${Y}.`}</p>`
          };
        }
      },
      {
        id: 'sample', title: 'Holds in the sample vs is a rule', gen() {
          const S = R.pick(FDSCEN); const rows = scenInstance(S, R.int(4, 5));
          const holdsWant = R.chance(0.5), ruleWant = R.chance(0.5);
          let X, Y, h, r;
          for (let t = 0; t < 300; t++) {
            X = [R.pick(S.attrs)]; Y = R.pick(S.attrs.filter(a => a !== X[0]));
            h = !DB.fdViolation(rows, [S.attrs.indexOf(X[0])], [S.attrs.indexOf(Y)]); r = DB.closure(X, S.F).set.has(Y);
            if (r && !h) continue; // impossible: the instance obeys the rules
            if (h === holdsWant && (r === ruleWant || !h)) break;
          }
          return {
            prompt: `<p><b>${S.name}</b> rules:</p><ul>${S.rules.map(x => `<li>${x}</li>`).join('')}</ul>${DB.relHTML(S.name, S.attrs, rows, { rowNums: true })}`,
            parts: [YN(`Does <b>${X[0]} → ${Y}</b> hold in these rows?`, h), YN(`Is <b>${X[0]} → ${Y}</b> guaranteed by the rules (in every valid state)?`, r)],
            solution: `<p>${h ? `In these rows, no two rows agree on ${X[0]} and differ on ${Y}.` : `Two rows agree on ${X[0]} but differ on ${Y}, so it fails here — and so it can't be a rule.`} ${r ? `The rules imply it: {${X[0]}}⁺ contains ${Y}.` : `The rules do not imply it ({${X[0]}}⁺ = {${S.attrs.filter(a => DB.closure(X, S.F).set.has(a)).join(', ')}}), so ${h ? 'it is a coincidence of this sample' : 'a counterexample is allowed'}.`}</p>`
          };
        }
      },
      {
        id: 'closure', title: 'Compute a closure', gen() {
          const A = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, R.int(5, 6)); const F = abstractF(A, R.int(3, 5));
          const sup = R.chance(0.5); let X; for (let t = 0; t < 80; t++) { X = R.sample(A, R.int(1, 3)).sort(); const c0 = DB.closure(X, F); if (c0.steps.length >= 1 && (c0.set.size === A.length) === sup) break; }
          const c = DB.closure(X, F); const ans = A.filter(a => c.set.has(a));
          return {
            prompt: `<p>R(${A.join(', ')}) with ${Fhtml(F)}</p>`,
            parts: [{ type: 'fields', q: `Compute {${X.join(', ')}}⁺.`, format: 'letters, e.g. ABD', fields: [{ label: `${X.join('')}⁺ =`, w: 8, answer: ans.join(''), check: ck.set(ans.join('')) }] }, YN(`Is ${X.join('')} a superkey of R?`, ans.length === A.length)],
            solution: `<div class="log"><div>start: {${X.join(', ')}}</div>${c.steps.map(s => `<div>${fdTxt(s.fd).replace(/, /g, '')} → add ${s.add.join(', ')}</div>`).join('')}</div><p>${X.join('')}⁺ = {${ans.join(', ')}}: ${ans.length === A.length ? 'all attributes, so a superkey' : `missing ${A.filter(a => !c.set.has(a)).join(', ')}, so not a superkey`}.</p>`
          };
        }
      },
      {
        id: 'keys', title: 'Candidate keys and prime attributes', gen() {
          const abstract = R.chance(0.6);
          let A, F, label;
          if (abstract) { A = ['A', 'B', 'C', 'D', 'E'].slice(0, R.int(4, 5)); F = abstractF(A, R.int(3, 4)); label = `<p>R(${A.join(', ')}) with ${Fhtml(F)}</p>`; }
          else { const S = R.pick(FDSCEN); A = S.attrs; F = S.F; label = `<p><b>${S.name}</b>(${A.join(', ')})</p>${Fnamed(F)}`; }
          const keys = DB.candidateKeys(A, F); const prime = [...new Set(keys.flat())];
          const fmt = k => abstract ? k.join('') : '{' + k.join(', ') + '}';
          return {
            prompt: label,
            parts: [{ type: 'fields', q: 'List every candidate key.', format: abstract ? 'keys separated by commas, e.g. AB, CD' : 'each key in braces, e.g. {a, b} {c}', fields: [{ label: 'keys', w: abstract ? 10 : 30, answer: keys.map(fmt).join(abstract ? ', ' : ' '), check: s => DB.sameGroups(DB.parseGroups(s, A), keys) }] },
              { type: 'multi', q: 'Select every prime attribute.', options: A, answer: A.map((a, i) => prime.includes(a) ? i : -1).filter(i => i >= 0), inline: true }],
            solution: `<p>Attributes on no right side: ${A.filter(a => !F.some(([, r]) => r.includes(a))).join(', ') || '(none)'} — these are in every key.</p><p>Candidate keys: <b>${keys.map(fmt).join(', ')}</b> (${keys.map(k => `${fmt(k)}⁺ = all attributes`).join('; ')}; no proper subset works).</p><p>Prime: ${prime.join(', ')}. Non-prime: ${A.filter(a => !prime.includes(a)).join(', ') || '(none)'}.</p>`
          };
        }
      },
      {
        id: 'facts', title: 'True or false: dependencies and keys', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
