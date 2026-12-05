/* UNIT 5 — ER diagrams and relational mapping */
(() => {
  /* A binary relationship between entity sets A (left) and B (right).
     Markings: toA = arrow toward A (each B has at most one A partner), toB = arrow toward B,
     totA / totB = total participation (double line) of A / B. */
  const ENT = {
    department: { w: 'department', pl: 'departments', key: 'dept_id', at: [['dept_name', 'text']] },
    employee: { w: 'employee', pl: 'employees', key: 'emp_id', at: [['emp_name', 'text']] },
    customer: { w: 'customer', pl: 'customers', key: 'customer_id', at: [['name', 'text']] },
    purchase: { w: 'purchase', pl: 'purchases', key: 'purchase_id', at: [['total', 'numeric(8,2)']] },
    student: { w: 'student', pl: 'students', key: 'student_id', at: [['name', 'text']] },
    section: { w: 'section', pl: 'sections', key: 'section_id', at: [['term', 'text']] },
    person: { w: 'person', pl: 'people', key: 'person_id', at: [['name', 'text']] },
    passport: { w: 'passport', pl: 'passports', key: 'passport_no', at: [['expires_on', 'date']] },
    author: { w: 'author', pl: 'authors', key: 'author_id', at: [['name', 'text']] },
    book: { w: 'book', pl: 'books', key: 'isbn', at: [['title', 'text']] },
    team: { w: 'team', pl: 'teams', key: 'team_id', at: [['team_name', 'text']] },
    player: { w: 'player', pl: 'players', key: 'player_id', at: [['name', 'text']] },
    parking_spot: { w: 'parking spot', pl: 'parking spots', key: 'spot_id', at: [['lot', 'text']] },
    actor: { w: 'actor', pl: 'actors', key: 'actor_id', at: [['name', 'text']] },
    movie: { w: 'movie', pl: 'movies', key: 'movie_id', at: [['title', 'text']] },
    warehouse: { w: 'warehouse', pl: 'warehouses', key: 'warehouse_id', at: [['city', 'text']] },
    product: { w: 'product', pl: 'products', key: 'product_id', at: [['name', 'text']] },
    course: { w: 'course', pl: 'courses', key: 'course_id', at: [['title', 'text']] },
  };
  // a, b: entity names; r: relationship; ra: relationship attributes; ab: A's verb toward B; ba: B's verb toward A; def: the natural markings
  const SC = [
    { a: 'department', b: 'employee', r: 'works_in', ra: [['since', 'date']], ab: 'employs', ba: 'works in', def: { toA: 1, toB: 0, totA: 0, totB: 1 } },
    { a: 'customer', b: 'purchase', r: 'places', ra: [], ab: 'places', ba: 'is placed by', def: { toA: 1, toB: 0, totA: 0, totB: 1 } },
    { a: 'student', b: 'section', r: 'enrolls_in', ra: [['grade', 'text']], ab: 'enrolls in', ba: 'enrolls', def: { toA: 0, toB: 0, totA: 0, totB: 0 } },
    { a: 'person', b: 'passport', r: 'holds', ra: [['issued_on', 'date']], ab: 'holds', ba: 'belongs to', def: { toA: 1, toB: 1, totA: 0, totB: 1 } },
    { a: 'author', b: 'book', r: 'writes', ra: [['author_order', 'integer']], ab: 'writes', ba: 'is written by', def: { toA: 0, toB: 0, totA: 0, totB: 1 } },
    { a: 'team', b: 'player', r: 'plays_for', ra: [['jersey_no', 'integer']], ab: 'has', ba: 'plays for', def: { toA: 1, toB: 0, totA: 0, totB: 0 } },
    { a: 'employee', b: 'parking_spot', r: 'assigned', ra: [['since', 'date']], ab: 'is assigned', ba: 'is assigned to', def: { toA: 1, toB: 1, totA: 0, totB: 0 } },
    { a: 'actor', b: 'movie', r: 'acts_in', ra: [['role', 'text']], ab: 'acts in', ba: 'features', def: { toA: 0, toB: 0, totA: 0, totB: 1 } },
    { a: 'warehouse', b: 'product', r: 'stocks', ra: [['quantity', 'integer']], ab: 'stocks', ba: 'is stocked in', def: { toA: 0, toB: 0, totA: 0, totB: 0 } },
    { a: 'course', b: 'section', r: 'offers', ra: [], ab: 'offers', ba: 'belongs to', def: { toA: 1, toB: 0, totA: 0, totB: 1 } },
  ];
  const model = (s, mk) => Object.assign({ s, A: ENT[s.a], B: ENT[s.b], an: s.a, bn: s.b }, mk || s.def);
  const randMarks = () => ({ toA: R.int(0, 1), toB: R.int(0, 1), totA: R.int(0, 1), totB: R.int(0, 1) });

  /* ---------- English ---------- */
  const quant = (most1, total, Y) => most1 ? (total ? `exactly one ${Y.w}` : `at most one ${Y.w}`) : (total ? `one or more ${Y.pl}` : `zero or more ${Y.pl}`);
  const ruleA = m => `Each ${m.A.w} ${m.s.ab} ${quant(m.toB, m.totA, m.B)}.`;
  const ruleB = m => `Each ${m.B.w} ${m.s.ba} ${quant(m.toA, m.totB, m.A)}.`;
  const kindOf = m => m.toA && m.toB ? '1:1' : m.toA ? 'A1' : m.toB ? 'B1' : 'MN';
  const kindText = m => ({ '1:1': 'one-to-one', A1: `one ${m.A.w} to many ${m.B.pl}`, B1: `one ${m.B.w} to many ${m.A.pl}`, MN: 'many-to-many' })[kindOf(m)];
  const KIND_OPTS = m => ['one-to-one', `one ${m.A.w} to many ${m.B.pl}`, `one ${m.B.w} to many ${m.A.pl}`, 'many-to-many'];

  /* ---------- SVG ---------- */
  const W = 700, CY = 122, AX = 115, BX = 585, EW = 160, DX = 350;
  const rxOf = s => Math.max(30, s.length * 3.7 + 14);
  function attrSVG(list, cx) {
    const pos = list.length === 1 ? [[cx, 42]] : list.length === 2 ? [[cx - 55, 40], [cx + 55, 40]] : [[cx - 62, 26], [cx + 62, 26], [cx, 62]];
    return list.map(([n, key], i) => { const [x, y] = pos[i]; return `<line x1="${x}" y1="${y + 14}" x2="${cx + (x - cx) * 0.35}" y2="100"/><g class="attr"><ellipse cx="${x}" cy="${y}" rx="${rxOf(n)}" ry="14"/><text x="${x}" y="${y}" class="${key ? 'key' : ''}" font-size="12">${n}</text></g>`; }).join('');
  }
  function sideSVG(x1, x2, arrowAt, double) {
    const ln = (dy) => `<line x1="${x1}" y1="${CY + dy}" x2="${x2}" y2="${CY + dy}"/>`;
    let s = double ? ln(-3) + ln(3) : ln(0);
    if (arrowAt != null) { const d = arrowAt < (x1 + x2) / 2 ? 1 : -1; s += `<polygon class="arrowhead" points="${arrowAt},${CY} ${arrowAt + 13 * d},${CY - 7} ${arrowAt + 13 * d},${CY + 7}"/>`; }
    return s;
  }
  function erSVG(m, o = {}) {
    const lab = (e, n) => ENT[n] === e ? n : n;
    const ent = (cx, n, E) => `<g class="ent"><rect x="${cx - EW / 2}" y="100" width="${EW}" height="44" rx="2"/><text x="${cx}" y="${CY}">${lab(E, n)}</text></g>`;
    const ra = m.s.ra.length ? `<line class="dash" x1="${DX}" y1="150" x2="${DX}" y2="178"/><g class="attr rattr"><ellipse cx="${DX}" cy="192" rx="${rxOf(m.s.ra[0][0])}" ry="14"/><text x="${DX}" y="192" font-size="12">${m.s.ra[0][0]}</text></g>` : '';
    const atA = o.noAttrs ? '' : attrSVG([[m.A.key, 1], ...m.A.at.map(a => [a[0], 0])], AX);
    const atB = o.noAttrs ? '' : attrSVG([[m.B.key, 1], ...m.B.at.map(a => [a[0], 0])], BX);
    return `<svg class="er" viewBox="-20 ${o.noAttrs ? 80 : 0} ${W + 40} ${o.noAttrs ? (m.s.ra.length ? 135 : 90) : 215}" role="img" aria-label="ER diagram: ${esc(ruleA(m) + ' ' + ruleB(m))}">`
      + atA + atB
      + sideSVG(AX + EW / 2, DX - 62, m.toA ? AX + EW / 2 : null, m.totA)
      + sideSVG(DX + 62, BX - EW / 2, m.toB ? BX - EW / 2 : null, m.totB)
      + ent(AX, m.an, m.A) + ent(BX, m.bn, m.B)
      + `<g class="rel"><polygon points="${DX - 62},${CY} ${DX},${CY - 28} ${DX + 62},${CY} ${DX},${CY + 28}"/><text x="${DX}" y="${CY}" font-size="12">${m.s.r}</text></g>` + ra + '</svg>';
  }

  /* ---------- mapping ---------- */
  // returns { where: 'A'|'B'|'R', fkNN, fkUQ, tables: [{name, cols:[{n,t,pk,fk,nn,uq}]}] }
  function mapER(m) {
    const k = kindOf(m);
    const ent = (n, E) => ({ name: n, cols: [{ n: E.key, t: 'integer', pk: 1 }, ...E.at.map(([c, t]) => ({ n: c, t }))] });
    const TA = ent(m.an, m.A), TB = ent(m.bn, m.B);
    const ra = m.s.ra.map(([c, t]) => ({ n: c, t, rel: 1 }));
    if (k === 'MN') {
      const TR = { name: m.s.r, cols: [{ n: m.A.key, t: 'integer', pk: 1, fk: m.an }, { n: m.B.key, t: 'integer', pk: 1, fk: m.bn }, ...ra] };
      return { kind: k, where: 'R', tables: [TA, TB, TR], fkNN: true, fkUQ: false };
    }
    // FK side: the side whose entities have at most one partner. For 1:1 prefer the side with total participation.
    let side = k === 'A1' ? 'B' : k === 'B1' ? 'A' : (m.totB || !m.totA ? 'B' : 'A');
    const holder = side === 'B' ? TB : TA, target = side === 'B' ? m.an : m.bn, tE = side === 'B' ? m.A : m.B;
    const nn = !!(side === 'B' ? m.totB : m.totA), uq = k === '1:1';
    holder.cols.push({ n: tE.key, t: 'integer', fk: target, nn, uq }, ...ra);
    return { kind: k, where: side, tables: [TA, TB], fkNN: nn, fkUQ: uq, holder: holder.name, target };
  }
  const schemaLine = T => `${T.name}(${T.cols.map(c => { let s = c.pk ? `<u>${c.n}</u>` : c.n; if (c.fk) s += ` → ${c.fk}`; const tags = [c.nn && 'NOT NULL', c.uq && 'UNIQUE'].filter(Boolean); if (tags.length) s += ` <span class="small muted">${tags.join(', ')}</span>`; return s; }).join(', ')})`;
  const schemaHTML = M => M.tables.map(schemaLine).join('<br>');
  function ddlOf(T) {
    const pk = T.cols.filter(c => c.pk);
    const lines = T.cols.map(c => {
      let s = `  ${c.n} ${c.t}`;
      if (c.pk && pk.length === 1) s += ' PRIMARY KEY';
      if (c.nn) s += ' NOT NULL'; if (c.uq) s += ' UNIQUE';
      if (c.fk) s += ` REFERENCES ${c.fk}(${c.n})`;
      return s;
    });
    if (pk.length > 1) lines.push(`  PRIMARY KEY (${pk.map(c => c.n).join(', ')})`);
    return `CREATE TABLE ${T.name} (\n${lines.join(',\n')}\n);`;
  }

  /* ---------- behaviour tests for the table that stores the relationship ---------- */
  const sample = t => t === 'text' ? "'x'" : t === 'date' ? "'2026-01-15'" : t === 'integer' ? '3' : '9.5';
  function mapTask(m) {
    const M = mapER(m);
    const byName = n => M.tables.find(t => t.name === n);
    if (M.kind === 'MN') {
      const TR = byName(m.s.r), a = m.A.key, b = m.B.key;
      const parent = [byName(m.an), byName(m.bn)].map(ddlOf).join('\n') + `\nINSERT INTO ${m.an} (${a}) VALUES (1), (2);\nINSERT INTO ${m.bn} (${b}) VALUES (1), (2);`;
      const ins = (x, y) => `INSERT INTO ${m.s.r} (${a}, ${b}) VALUES (${x}, ${y})`;
      return {
        M, table: m.s.r, parent, ref: ddlOf(TR), cols: TR.cols,
        tests: [
          [ins(1, 1), `SELECT ${a}, ${b} FROM ${m.s.r}`, `a ${m.A.w}–${m.B.w} pair can be recorded`],
          [ins(1, 1) + '; ' + ins(1, 1), null, 'the same pair twice is rejected'],
          [ins(1, 1) + '; ' + ins(1, 2), null, `one ${m.A.w} with two ${m.B.pl} is accepted`],
          [ins(1, 1) + '; ' + ins(2, 1), null, `one ${m.B.w} with two ${m.A.pl} is accepted`],
          [ins(9, 1), null, `a ${m.A.w} that does not exist is rejected`],
          [ins(1, 9), null, `a ${m.B.w} that does not exist is rejected`],
          [ins('NULL', 1), null, `a pair without a ${m.A.w} is rejected`],
        ],
      };
    }
    const H = byName(M.holder), hk = H.cols[0].n, fk = H.cols.find(c => c.fk).n, tName = M.target;
    const tT = byName(tName), tk = tT.cols[0].n;
    const parent = ddlOf(tT) + `\nINSERT INTO ${tName} (${tk}) VALUES (1), (2);`;
    const hw = ENT[M.holder], tw = ENT[tName];
    const ins = (id, f) => `INSERT INTO ${M.holder} (${hk}, ${fk}) VALUES (${id}, ${f})`;
    const tests = [
      [ins(1, 1), `SELECT ${hk}, ${fk} FROM ${M.holder}`, `a ${hw.w} with ${tw.w} 1 is accepted`],
      [ins(1, 9), null, `a ${hw.w} whose ${tw.w} does not exist is rejected`],
      [ins(1, 1) + '; ' + ins(2, 1), null, M.fkUQ ? `two ${hw.pl} with the same ${tw.w} are rejected` : `two ${hw.pl} with the same ${tw.w} are accepted`],
      [ins(1, 1) + '; ' + ins(2, 2), null, `two ${hw.pl} with different ${tw.pl} are accepted`],
      [ins(1, 'NULL'), null, M.fkNN ? `a ${hw.w} without a ${tw.w} is rejected` : `a ${hw.w} without a ${tw.w} is accepted`],
      [ins(1, 1) + '; ' + ins(1, 2), null, `two ${hw.pl} with the same ${hk} are rejected`],
    ];
    if (M.fkUQ && !M.fkNN) tests.push([ins(1, 'NULL') + '; ' + ins(2, 'NULL'), null, `several ${hw.pl} without a ${tw.w} are accepted`]);
    const extra = H.cols.filter(c => !c.pk && !c.fk);
    if (extra.length) tests.push([`INSERT INTO ${M.holder} (${hk}, ${fk}, ${extra.map(c => c.n).join(', ')}) VALUES (3, 1, ${extra.map(c => sample(c.t)).join(', ')})`, null, `all columns can be filled in`]);
    return { M, table: M.holder, parent, ref: ddlOf(H), cols: H.cols, tests };
  }

  /* ---------- instances ---------- */
  const RULES = m => [
    m.toA && { id: 'toA', txt: `Each ${m.B.w} has at most one ${m.A.w} (arrow toward ${m.an})`, bad: (P, nA, nB) => range(1, nB + 1).some(b => P.filter(p => p[1] === b).length > 1) },
    m.toB && { id: 'toB', txt: `Each ${m.A.w} has at most one ${m.B.w} (arrow toward ${m.bn})`, bad: (P, nA) => range(1, nA + 1).some(a => P.filter(p => p[0] === a).length > 1) },
    m.totA && { id: 'totA', txt: `Every ${m.A.w} has at least one ${m.B.w} (double line at ${m.an})`, bad: (P, nA) => range(1, nA + 1).some(a => !P.some(p => p[0] === a)) },
    m.totB && { id: 'totB', txt: `Every ${m.B.w} has at least one ${m.A.w} (double line at ${m.bn})`, bad: (P, nA, nB) => range(1, nB + 1).some(b => !P.some(p => p[1] === b)) },
  ].filter(Boolean);
  function instance(m, want) {
    const rules = RULES(m);
    for (let t = 0; t < 400; t++) {
      const nA = R.int(2, 3), nB = R.int(3, 4); const all = []; for (let a = 1; a <= nA; a++) for (let b = 1; b <= nB; b++) all.push([a, b]);
      const P = R.sample(all, R.int(2, Math.min(6, all.length))).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      const broken = rules.filter(r => r.bad(P, nA, nB)).map(r => r.id);
      if (!want || (broken.length === want.length && want.every(w => broken.includes(w)))) return { nA, nB, P, broken, rules };
    }
    return null;
  }
  const instHTML = (m, I) => `<p>${m.A.pl}: ${range(1, I.nA + 1).map(i => `<b>${m.A.w} ${i}</b>`).join(', ')}<br>${m.B.pl}: ${range(1, I.nB + 1).map(i => `<b>${m.B.w} ${i}</b>`).join(', ')}</p>${DB.relHTML(m.s.r + ' pairs', [m.A.key, m.B.key], I.P)}`;

  const RELATTR = [
    ['student', 'section', 'the grade a student earned in a section', 'R', 'A grade belongs to one student <i>in one section</i>: the same student has different grades in different sections.'],
    ['student', 'section', "a student's date of birth", 'A', 'It describes the student alone and is the same in every section.'],
    ['student', 'section', "a section's meeting room", 'B', 'It describes the section, whoever enrolls.'],
    ['employee', 'department', 'the date an employee started working in a department', 'R', 'It describes the employment, so it attaches to works_in. (If each employee works in only one department, mapping later puts it beside the foreign key.)'],
    ['employee', 'department', "a department's budget", 'B', 'The budget is a fact about the department.'],
    ['actor', 'movie', 'the character an actor plays in a movie', 'R', 'The same actor plays different characters in different movies.'],
    ['actor', 'movie', "a movie's release year", 'B', 'It is a property of the movie only.'],
    ['warehouse', 'product', 'how many units of a product a warehouse holds', 'R', 'The quantity depends on both the warehouse and the product.'],
    ['warehouse', 'product', "a product's unit price", 'B', 'The price does not depend on which warehouse stocks it (by this rule).'],
    ['author', 'book', "an author's position in a book's author list", 'R', 'An author can be first on one book and third on another.'],
    ['author', 'book', "a book's ISBN", 'B', 'It identifies the book: a key attribute of book.'],
    ['author', 'book', "an author's birth country", 'A', 'It describes the author alone.'],
    ['team', 'player', "a player's jersey number on a team", 'R', 'If a player can change teams, the number belongs to the membership on that team.'],
    ['doctor', 'patient', 'the date of a visit between a doctor and a patient', 'R', 'The visit is an association of a doctor and a patient.'],
    ['doctor', 'patient', "a patient's blood type", 'B', 'It describes the patient.'],
    ['customer', 'product', 'the rating a customer gave a product', 'R', 'A rating needs both: which customer, which product.'],
    ['customer', 'product', "a customer's email", 'A', 'It describes the customer only.'],
  ];
  const FACTS = [
    ['An arrow toward an entity set means "exactly one" partner on that side.', false, 'An arrow means <b>at most one</b>. Exactly one also needs total participation (a double line) on the side that must have that partner.'],
    ['A double line between an entity set and a relationship means every entity in that set must take part in the relationship.', true, 'That is total participation. A single line is partial (optional).'],
    ['Maximum cardinality and participation answer the same question.', false, 'Cardinality: how many partners at most. Participation: whether at least one partner is required.'],
    ['A many-to-many relationship is mapped to its own relation containing both entity keys.', true, 'The pair of keys is usually its primary key, and each is a foreign key.'],
    ['For a many-to-one relationship, the foreign key goes on the "many" side.', true, 'Each row on the many side refers to its single partner.'],
    ['For a many-to-one relationship, the foreign key should be UNIQUE.', false, 'Several rows on the many side share a partner, so a UNIQUE foreign key would wrongly forbid that.'],
    ['A one-to-one relationship can be mapped with a UNIQUE foreign key.', true, 'UNIQUE stops two rows from sharing the same partner.'],
    ['A foreign key on employee alone guarantees that every department has at least one employee.', false, 'A foreign key constrains the referencing side only; nothing forces a department to be referenced.'],
    ['If every employee must work in a department, the foreign key column on employee should be NOT NULL.', true, 'Total participation of the referencing side maps to NOT NULL.'],
    ['A relationship attribute such as grade belongs to the student entity set.', false, 'A grade describes the student <i>in one section</i>, so it belongs to the relationship.'],
    ['In ER diagrams, a diamond is an entity set and a rectangle is a relationship set.', false, 'It is the other way around: rectangle = entity set, diamond = relationship set.'],
    ['All components of a composite key are underlined.', true, 'Underline every attribute of the key.'],
    ['A dashed connector attaches an attribute to a relationship.', true, 'That is the course notation for a relationship attribute.'],
    ['A relationship attribute of a many-to-one relationship can be stored in the many side\'s table, next to the foreign key.', true, 'Each row there represents exactly one association, so the attribute fits beside the foreign key.'],
    ['A UNIQUE column rejects two rows that both hold NULL.', false, 'UNIQUE allows several NULLs (by default), so a one-to-one with optional participation still works.'],
    ['With no arrows on either side, the relationship is many-to-many.', true, 'No arrow on a side permits many partners there.'],
    ['When the M:N relation uses both keys together as its primary key, the same pair can be recorded twice.', false, 'The composite primary key rejects a repeated pair.'],
    ['An entity set groups entities of the same kind.', true, 'An entity is one object; the set is all such objects.'],
  ];

  function markToggles(m) {
    return `<span class="tog">${[['toA', `arrow → ${m.an}`], ['toB', `arrow → ${m.bn}`], ['totA', `double line at ${m.an}`], ['totB', `double line at ${m.bn}`]].map(([k, l]) => `<button class="btn sm mk ${m[k] ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</span>`;
  }

  defUnit({
    id: 'er', num: 5, exam: 1, title: 'ER diagrams and mapping', sub: 'Entity sets, relationships, arrows (at most one) vs double lines (required), and mapping to tables with the right keys, UNIQUE and NOT NULL',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Read</b> a diagram in the course's arrow notation: how many partners at most, and whether a partner is required, on each side. (2) <b>Draw</b> (choose) the markings for stated rules. (3) Put an attribute on an entity or on the relationship. (4) <b>Map</b> the diagram to relations or CREATE TABLE: where the foreign key goes, and whether it needs NOT NULL or UNIQUE, or a new table with a composite key.</div>
<h2>Notation</h2>
${erSVG(model(SC[0]))}
<table><tr><th>Symbol</th><th>Meaning</th></tr>
<tr><td>Rectangle / diamond</td><td>Entity set / relationship set</td></tr>
<tr><td>Underlined attribute</td><td>Key attribute (underline every part of a composite key)</td></tr>
<tr><td><b>Arrow</b> toward an entity set</td><td><b>At most one</b> partner on that side. No arrow: many allowed.</td></tr>
<tr><td><b>Double</b> / single line</td><td><b>Total</b> (required) / partial (optional) participation of the entity set beside that line</td></tr>
<tr><td>Dashed connector</td><td>An attribute of the relationship (shaded oval here)</td></tr></table>
<p>Above: the arrow points at department, so <b>each employee works in at most one department</b>. The double line is at employee, so <b>every employee must work in one</b>. Together: each employee works in <i>exactly one</i> department. A department has no arrow toward employee and a single line: it may employ <i>zero or more</i> employees.</p>
<div class="box warn"><b>Read each side separately.</b> The arrow answers "at most how many partners does the <i>other</i> side's entity have here?" The double line answers "must <i>this</i> entity take part?" An arrow alone is <b>not</b> "exactly one".</div>
<table><tr><th></th><th>single line (optional)</th><th>double line (required)</th></tr>
<tr><th>arrow toward the partner</th><td>at most one</td><td>exactly one</td></tr>
<tr><th>no arrow</th><td>zero or more</td><td>one or more</td></tr></table>
<h2>Entity attribute or relationship attribute?</h2>
<p>Ask what the value describes. A student's birth date describes the student. A <b>grade</b> describes a student <i>in one section</i>, so it is an attribute of the enrollment relationship.</p>
<h2>Mapping to relations</h2>
<table><tr><th>Relationship</th><th>Mapping</th></tr>
<tr><td>Many-to-many</td><td>New relation with both keys (each a foreign key) and the relationship's attributes. Primary key: both keys together, when a pair occurs at most once.</td></tr>
<tr><td>Many-to-one</td><td>Foreign key on the <b>many</b> side (the side with the arrow pointing away from it). <b>NOT NULL</b> if every entity on that side must have a partner. <b>Not UNIQUE</b>. Relationship attributes go beside it.</td></tr>
<tr><td>One-to-one</td><td>Foreign key on one side, <b>UNIQUE</b>. Put it on the side with total participation and make it NOT NULL.</td></tr></table>
${code(`-- department 1 ← many employee, every employee required:
CREATE TABLE employee (
  emp_id   integer PRIMARY KEY,
  emp_name text,
  dept_id  integer NOT NULL REFERENCES department(dept_id),
  since    date              -- relationship attribute, beside the FK
);`)}
<div class="box warn"><b>What a foreign key can't do.</b> It constrains only the referencing row. "Every department has at least one employee" (total participation of the referenced side) can't be enforced by the foreign key alone.</div>`,
    explore: [
      {
        title: 'ER builder: markings → rules → tables', desc: 'Pick a scenario and toggle the arrows and double lines. Read the rules each choice states, and watch the mapping change.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="sc">${SC.map((s, i) => `<option value="${i}">${s.a} — ${s.r} — ${s.b}</option>`).join('')}</select></div><div class="controls mks"></div><div class="dia"></div><div class="out"></div>`;
          let m = model(SC[0]);
          const draw = () => {
            $('.mks', el).innerHTML = markToggles(m) + ' <button class="btn sm reset">natural rules</button>';
            $$('.mk', el).forEach(b => b.onclick = () => { m[b.dataset.k] = m[b.dataset.k] ? 0 : 1; draw(); });
            $('.reset', el).onclick = () => { m = model(m.s); draw(); };
            const M = mapER(m);
            $('.dia', el).innerHTML = erSVG(m);
            $('.out', el).innerHTML = `<div class="stepnote"><b>Rules:</b> ${ruleA(m)} ${ruleB(m)} <br><b>Kind:</b> ${kindText(m)}.</div><p><b>Relations</b></p><p>${schemaHTML(M)}</p><p><b>DDL for the table that stores the relationship</b></p>${code(esc(ddlOf(M.kind === 'MN' ? M.tables[2] : M.tables.find(t => t.name === M.holder))))}<p class="small muted">${M.kind === 'MN' ? 'Many-to-many: a new table; both keys together form the primary key.' + (m.totA || m.totB ? ' The double line can\'t be enforced by these foreign keys: nothing forces an entity to appear in the new table.' : '') : `The foreign key goes in <b>${M.holder}</b> (${M.kind === '1:1' ? 'one-to-one: UNIQUE, so no two rows share a partner' : 'the many side; not UNIQUE'}${M.fkNN ? '; NOT NULL because of the double line there' : '; nullable because participation there is optional'}).${(M.holder === m.bn ? m.totA : m.totB) ? ` The double line at ${M.target} can't be enforced by this foreign key.` : ''}`}</p>`;
          };
          $('.sc', el).onchange = e => { m = model(SC[+e.target.value]); draw(); };
          draw();
        }
      },
      {
        title: 'Does this data fit the diagram?', desc: 'Click cells to add or remove pairs in the relationship. The rules stated by the diagram turn red when the pairs break them.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="sc">${SC.map((s, i) => `<option value="${i}">${s.a} — ${s.r} — ${s.b}</option>`).join('')}</select></div><div class="controls mks"></div><div class="dia"></div><div class="out"></div>`;
          let m = model(SC[0]); const nA = 3, nB = 4; let P = [[1, 1], [1, 2], [2, 3]];
          const draw = () => {
            $('.mks', el).innerHTML = markToggles(m);
            $$('.mk', el).forEach(b => b.onclick = () => { m[b.dataset.k] = m[b.dataset.k] ? 0 : 1; draw(); });
            $('.dia', el).innerHTML = erSVG(m, { noAttrs: true });
            const has = (a, b) => P.some(p => p[0] === a && p[1] === b);
            const grid = `<table class="grid"><tr><td></td>${range(1, nB + 1).map(b => `<td class="small">${m.B.w} ${b}</td>`).join('')}</tr>${range(1, nA + 1).map(a => `<tr><td class="small">${m.A.w} ${a}</td>${range(1, nB + 1).map(b => `<td class="click ${has(a, b) ? 's' : ''}" data-a="${a}" data-b="${b}">${has(a, b) ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table>`;
            const rules = RULES(m);
            $('.out', el).innerHTML = grid + (rules.length ? `<ul>${rules.map(r => { const bad = r.bad(P, nA, nB); return `<li class="${bad ? 'bad' : 'good'}">${bad ? '✗' : '✓'} ${r.txt}</li>`; }).join('')}</ul>` : '<p class="muted">No arrows or double lines: any set of pairs is allowed (many-to-many, optional on both sides).</p>');
            $$('td.click', el).forEach(td => td.onclick = () => { const a = +td.dataset.a, b = +td.dataset.b; P = has(a, b) ? P.filter(p => !(p[0] === a && p[1] === b)) : [...P, [a, b]]; draw(); });
          };
          $('.sc', el).onchange = e => { m = model(SC[+e.target.value]); draw(); };
          draw();
        }
      },
    ],
    practice: [
      {
        id: 'read', title: 'Read the diagram', gen() {
          const m = model(R.pick(SC), randMarks());
          const Q = R.sample([
            [`Can one ${m.A.w} be related to more than one ${m.B.w}?`, !m.toB, m.toB ? `The arrow toward ${m.bn} limits each ${m.A.w} to at most one.` : `There is no arrow toward ${m.bn}, so many are allowed.`],
            [`Can one ${m.B.w} be related to more than one ${m.A.w}?`, !m.toA, m.toA ? `The arrow toward ${m.an} limits each ${m.B.w} to at most one.` : `There is no arrow toward ${m.an}, so many are allowed.`],
            [`Must every ${m.A.w} be related to at least one ${m.B.w}?`, !!m.totA, m.totA ? `Double line at ${m.an}: total participation.` : `Single line at ${m.an}: participation is optional.`],
            [`Must every ${m.B.w} be related to at least one ${m.A.w}?`, !!m.totB, m.totB ? `Double line at ${m.bn}: total participation.` : `Single line at ${m.bn}: participation is optional.`],
          ], 2);
          return {
            prompt: erSVG(m),
            parts: [...Q.map(q => YN(q[0], q[1])), mcFixed('This relationship is', KIND_OPTS(m), KIND_OPTS(m).indexOf(kindText(m)))],
            solution: `<ul>${Q.map(q => `<li>${q[2]}</li>`).join('')}</ul><p>${ruleA(m)} ${ruleB(m)} So it is <b>${kindText(m)}</b>.</p>`
          };
        }
      },
      {
        id: 'draw', title: 'Choose the diagram for the rules', gen() {
          const s = R.pick(SC); const mk = randMarks(); const m = model(s, mk);
          const flips = R.sample(['toA', 'toB', 'totA', 'totB'], 3);
          const others = [];
          flips.forEach((k, i) => { const o = Object.assign({}, mk); o[k] = o[k] ? 0 : 1; if (i === 2) { const k2 = R.pick(['toA', 'toB', 'totA', 'totB'].filter(x => x !== k)); o[k2] = o[k2] ? 0 : 1; } others.push(o); });
          const opts = R.shuffle([mk, ...others]);
          return {
            prompt: `<p>Rules:</p><ul><li>${ruleA(m)}</li><li>${ruleB(m)}</li></ul>`,
            parts: [mcFixed('Which diagram states exactly these rules?', opts.map(o => erSVG(model(s, o), { noAttrs: true })), opts.indexOf(mk))],
            solution: `<p>"At most one ${m.A.w}" → arrow toward ${m.an}: <b>${m.toA ? 'yes' : 'no'}</b>. "At most one ${m.B.w}" → arrow toward ${m.bn}: <b>${m.toB ? 'yes' : 'no'}</b>. "Exactly one" or "one or more" for ${m.A.pl} → double line at ${m.an}: <b>${m.totA ? 'yes' : 'no'}</b>. Same for ${m.B.pl} → double line at ${m.bn}: <b>${m.totB ? 'yes' : 'no'}</b>.</p>${erSVG(m, { noAttrs: true })}`
          };
        }
      },
      {
        id: 'instance', title: 'Does the data fit the diagram?', gen() {
          let m, I;
          for (let t = 0; t < 200 && !I; t++) {
            const mk = randMarks(); if (mk.toA + mk.toB + mk.totA + mk.totB < 2) continue;
            m = model(R.pick(SC), mk); const rules = RULES(m).map(r => r.id);
            const want = R.chance(0.25) ? [] : rules.filter(() => R.chance(0.45)); if (!want.length && R.chance(0.5)) want.push(R.pick(rules));
            I = instance(m, want);
          }
          const opts = I.rules.map(r => r.txt);
          return {
            prompt: erSVG(m, { noAttrs: true }) + instHTML(m, I),
            parts: [{ type: 'multi', q: 'Select every rule of the diagram that these pairs break (select none if they fit).', options: opts, answer: I.rules.map((r, i) => I.broken.includes(r.id) ? i : -1).filter(i => i >= 0) }],
            solution: `<ul>${I.rules.map(r => `<li>${r.txt}: <b>${I.broken.includes(r.id) ? 'broken' : 'holds'}</b></li>`).join('')}</ul><p>Arrows are checked by looking for an entity with two partners; double lines by looking for an entity with none.</p>`
          };
        }
      },
      {
        id: 'relattr', title: 'Entity attribute or relationship attribute?', gen() {
          const [a, b, what, ans, why] = R.pick(RELATTR);
          const opts = [`the ${a} entity set`, `the ${b} entity set`, `the relationship between ${a} and ${b}`];
          return { prompt: `<p>A many-to-many relationship connects <b>${a}</b> and <b>${b}</b>.</p>`, parts: [mcFixed(`Where does <i>${what}</i> belong?`, opts, ans === 'A' ? 0 : ans === 'B' ? 1 : 2)], solution: `<p>${why}</p>` };
        }
      },
      {
        id: 'map', title: 'Map the diagram to tables', gen() {
          let mk; do { mk = randMarks(); } while (mk.toA && mk.toB && mk.totA === mk.totB);
          const m = model(R.pick(SC), mk); const M = mapER(m);
          const where = [`a foreign key column in ${m.an}`, `a foreign key column in ${m.bn}`, `a new table ${m.s.r} with both keys`];
          const parts = [mcFixed('Where is the relationship stored?', where, M.where === 'A' ? 0 : M.where === 'B' ? 1 : 2)];
          if (M.kind === 'MN') parts.push(mcPart(`The primary key of ${m.s.r} is`, `(${m.A.key}, ${m.B.key})`, [m.A.key, m.B.key, `a new generated id with no other constraint`]));
          else parts.push(YN(`Should that foreign key column be NOT NULL?`, M.fkNN), YN(`Should that foreign key column be UNIQUE?`, M.fkUQ));
          return {
            prompt: erSVG(m),
            parts,
            solution: `<p>${ruleA(m)} ${ruleB(m)} (${kindText(m)})</p><p>${schemaHTML(M)}</p>${M.kind === 'MN' ? '<p>Many-to-many: its own table; a pair occurs once, so both keys together are the primary key, and each is a foreign key.</p>' : `<p>The foreign key goes in <b>${M.holder}</b>: ${M.kind === '1:1' ? 'one-to-one, so UNIQUE (on the side with total participation)' : 'the many side, each row refers to its one partner; several rows may share it, so not UNIQUE'}. ${M.fkNN ? 'Double line on that side → NOT NULL.' : 'Single line on that side → NULL allowed.'}</p>`}`
          };
        }
      },
      {
        id: 'ddl', title: 'Write the CREATE TABLE for a relationship', gen() {
          let mk; do { mk = randMarks(); } while (mk.toA && mk.toB && mk.totA === mk.totB);
          const m = model(R.pick(SC), mk); const T = mapTask(m); const check = DB.ddlCheck(T);
          return {
            prompt: erSVG(m) + `<p>These tables already exist:</p>${code(esc(T.parent.split('\n').filter(l => !l.startsWith('INSERT')).join('\n')))}`,
            parts: [{ type: 'sql', q: `Write <code>CREATE TABLE ${T.table}</code> with columns ${T.cols.map(c => `<code>${c.n} ${c.t}</code>`).join(', ')}, adding the keys and constraints the diagram requires. It is graded by ${T.tests.length} INSERT tests.`, answer: T.ref, check, rows: 8, run: text => { const E = DB.fromSql(T.parent); return DB.runHTML(E, text); } }],
            solution: `${code(esc(T.ref))}<p>${ruleA(m)} ${ruleB(m)}</p><p>Tests used:</p><ul>${T.tests.map(t => `<li>${t[2]}</li>`).join('')}</ul>`
          };
        }
      },
      {
        id: 'facts', title: 'True or false: ER and mapping', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
