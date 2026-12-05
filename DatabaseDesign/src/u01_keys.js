/* UNIT 1 — Relational model and keys */
(() => {
  const nums = (a, b) => range(a, b + 1);
  // scenario bank: attribute pools (small, so collisions happen) and the rules that make candidate keys
  const BANK = [
    { r: 'employee', attrs: { emp_id: nums(101, 106), email: ['ana@co', 'ben@co', 'cy@co', 'dee@co', 'eli@co', 'fay@co'], name: ['Ana', 'Ben', 'Cy', 'Ana'], dept: ['Sales', 'IT', 'HR'] }, rule: 'Each employee has a unique ID and a unique email address. Names and departments can repeat.', keys: [['emp_id'], ['email']] },
    { r: 'flight', attrs: { airline_code: ['DL', 'UA', 'AS'], flight_number: [101, 202, 303], destination: ['SEA', 'DEN', 'SLC'], gate: ['A1', 'B4', 'C2'] }, rule: 'An airline never reuses a flight number, but different airlines can use the same number. Destinations and gates repeat.', keys: [['airline_code', 'flight_number']] },
    { r: 'museum_object', attrs: { accession_number: ['1998.4', '2001.7', '2010.2', '2015.9', '2020.1'], inventory_barcode: ['X10', 'X11', 'X12', 'X13', 'X14'], object_type: ['vase', 'coin', 'map'], collection: ['Asia', 'Europe'] }, rule: 'Every object has its own accession number and its own inventory barcode. Many objects share a type or a collection.', keys: [['accession_number'], ['inventory_barcode']] },
    { r: 'enrollment', attrs: { student_id: [11, 12, 13], section_id: [301, 302, 303], grade: ['A', 'B', 'C'] }, rule: 'A student enrolls in a given section at most once. Students take several sections; sections have several students.', keys: [['student_id', 'section_id']] },
    { r: 'room', attrs: { building: ['Barnard', 'Roberts', 'Wilson'], room_number: [101, 102, 210], capacity: [20, 40, 60] }, rule: 'Room numbers repeat across buildings (Barnard 101 and Wilson 101), but are unique within a building.', keys: [['building', 'room_number']] },
    { r: 'vehicle', attrs: { vin: ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'], plate_state: ['MT', 'ID', 'WY'], plate_number: ['7ABC', '9XYZ', '2QRS'], make: ['Ford', 'Subaru', 'Ford'] }, rule: 'Each vehicle has a unique VIN. A plate number is unique within its state, but two states can issue the same plate number.', keys: [['vin'], ['plate_state', 'plate_number']] },
    { r: 'booking', attrs: { room_id: ['R1', 'R2', 'R3'], starts_at: ['9:00', '10:00', '11:00'], team_id: ['T1', 'T2', 'T3'], party_size: [2, 4, 6] }, rule: 'A room never has two bookings starting at the same time, and a team never has two bookings starting at the same time.', keys: [['room_id', 'starts_at'], ['team_id', 'starts_at']] },
    { r: 'recipe_ingredient', attrs: { recipe_id: [1, 2, 3], ingredient_id: [40, 41, 42], quantity: [1, 2, 3] }, rule: 'Each ingredient appears at most once in a recipe; recipes have several ingredients and ingredients appear in several recipes.', keys: [['recipe_id', 'ingredient_id']] },
    { r: 'player_account', attrs: { player_id: nums(1, 6), username: ['ace', 'byte', 'cobra', 'dash', 'echo', 'flux'], email: ['a@x', 'b@x', 'c@x', 'd@x', 'e@x', 'f@x'], joined_on: ['2026-01-04', '2026-02-11', '2026-01-04'] }, rule: 'Player IDs, usernames and email addresses are each unique. Many players join on the same day.', keys: [['player_id'], ['username'], ['email']] },
    { r: 'course_section', attrs: { course_id: ['CS340', 'CS332'], term: ['F26', 'S27'], section_no: [1, 2], instructor: ['Downs', 'Ruiz', 'Lee'] }, rule: 'Section numbers restart for each course and term (CS340 F26 section 1, CS332 F26 section 1, ...). An instructor teaches several sections.', keys: [['course_id', 'term', 'section_no']] },
    { r: 'game_save', attrs: { player_id: [1, 2, 3], slot: [1, 2, 3], level: [4, 7, 9], saved_at: ['10:02', '11:40', '12:15'] }, rule: 'Each player has numbered save slots 1–3; a player has at most one save per slot.', keys: [['player_id', 'slot']] },
    { r: 'shift', attrs: { employee_id: [5, 6, 7], shift_date: ['10-01', '10-02', '10-03'], start_time: ['08:00', '14:00'], station: ['grill', 'register'] }, rule: 'An employee works at most one shift per date. Several employees work each date.', keys: [['employee_id', 'shift_date']] },
    { r: 'seat', attrs: { section: ['A', 'B'], row_label: ['R1', 'R2'], seat_no: [1, 2, 3], price: [30, 45] }, rule: 'Seat numbers repeat in every row, and row labels repeat in every section. A seat is identified by its section, row and number.', keys: [['section', 'row_label', 'seat_no']] },
    { r: 'student', attrs: { student_id: nums(201, 206), campus_email: ['ana@u', 'ben@u', 'cy@u', 'dee@u', 'eli@u', 'fay@u'], name: ['Ana', 'Ben', 'Ana', 'Cy'], year: ['Freshman', 'Sophomore', 'Junior'] }, rule: 'Student IDs and campus emails are unique. Two students can share a name.', keys: [['student_id'], ['campus_email']] },
  ];
  const attrsOf = S => Object.keys(S.attrs);
  const isSuper = (S, K) => S.keys.some(k => k.every(a => K.includes(a)));
  const isCand = (S, K) => isSuper(S, K) && K.every(a => !isSuper(S, K.filter(x => x !== a)));
  const kind = (S, K) => isCand(S, K) ? 'cand' : isSuper(S, K) ? 'super' : 'none';
  const KIND = { cand: 'Candidate key (minimal superkey)', super: 'Superkey, but not a candidate key', none: 'Not a superkey' };
  const setTxt = K => '{' + K.join(', ') + '}';
  const schemaTxt = S => `${S.r}(${attrsOf(S).join(', ')})`;
  const countSuper = S => DB.subsets(attrsOf(S)).filter(K => isSuper(S, K)).length;
  // a valid sample instance: candidate keys unique. want = true → two rows agree on K; false → K distinct; null → don't care
  function sample(S, K, want, n = 5) {
    const A = attrsOf(S);
    const agree = (r, s, X) => X.every(a => r[a] === s[a]);
    for (let t = 0; t < 30; t++) {
      const rows = [];
      for (let g = 0; g < 60 && rows.length < n; g++) {
        const r = {}; A.forEach(a => r[a] = R.pick(S.attrs[a]));
        if (rows.some(s => S.keys.some(k => agree(r, s, k)))) continue;
        rows.push(r);
      }
      if (rows.length < n) continue;
      if (want == null) return rows;
      const dup = rows.some((r, i) => rows.some((s, j) => j > i && agree(r, s, K)));
      if (dup === want) return rows;
      if (want && !dup) {
        // force a repeat: copy K's values from one row into another, if the keys stay unique
        for (let g = 0; g < 20; g++) {
          const [i, j] = R.sample(range(n), 2); const r = Object.assign({}, rows[j]); K.forEach(a => r[a] = rows[i][a]);
          if (rows.some((s, k) => k !== j && S.keys.some(kk => agree(r, s, kk)))) continue;
          rows[j] = r; return rows;
        }
      }
    }
    return null;
  }
  const sampleHTML = (S, rows, o = {}) => DB.relHTML(S.r, attrsOf(S), rows.map(r => attrsOf(S).map(a => r[a])), Object.assign({ rowNums: true }, o));
  const dupPairs = (S, rows, K) => { const out = []; rows.forEach((r, i) => rows.forEach((s, j) => { if (j > i && K.every(a => r[a] === s[a])) out.push([i + 1, j + 1]); })); return out; };
  // pick interesting attribute sets for a scenario
  function pickSets(S, k) {
    const A = attrsOf(S); const all = DB.subsets(A);
    const cands = all.filter(K => kind(S, K) === 'cand'), sups = all.filter(K => kind(S, K) === 'super' && K.length <= 3), nones = all.filter(K => kind(S, K) === 'none' && K.length <= 3);
    const pool = [R.pick(cands), R.pick(sups), R.pick(nones)].filter(Boolean);
    // a proper subset of a composite key is a classic trap
    const comp = S.keys.find(x => x.length > 1); if (comp) pool.push(R.sample(comp, comp.length - 1));
    while (pool.length < k + 2) pool.push(R.pick(all.filter(K => K.length <= 3)));
    const seen = new Set(); return R.shuffle(pool.filter(K => { const key = K.slice().sort().join(); if (seen.has(key)) return false; seen.add(key); return true; })).slice(0, k);
  }

  const TERMS = ['relation', 'tuple', 'attribute', 'domain', 'schema', 'instance'];
  const FACTS = [
    ['A relation is a set of tuples, so it has no inherent row order.', true, 'Sets are unordered; SQL shows rows in an order only when ORDER BY asks for one.'],
    ['A relation can contain two identical tuples.', false, 'A relation is a set, so duplicates are impossible. (SQL tables and query results can contain duplicates, which is why DISTINCT exists.)'],
    ['A candidate key is a minimal superkey: removing any attribute makes it stop being a superkey.', true, 'That is the definition of minimal.'],
    ['Every superkey is a candidate key.', false, '{emp_id, name} is a superkey but not minimal, because emp_id alone already works.'],
    ['Every candidate key is a superkey.', true, 'A candidate key is a superkey that is also minimal.'],
    ['If no two rows in today\'s data share a name, then {name} is a key.', false, 'Keys come from rules about every valid instance. The next insert may repeat a name.'],
    ['One pair of valid rows that agree on K (and are different tuples) is enough to show K is not a key.', true, 'A key must identify at most one tuple in every valid instance; one counterexample breaks that.'],
    ['"Minimal" means the candidate key with the fewest attributes.', false, 'Minimal means no attribute can be dropped. {email} and {plate_state, plate_number} can both be candidate keys.'],
    ['A relation can have more than one candidate key.', true, 'employee has {emp_id} and {email}; you choose one as the primary key.'],
    ['The primary key is the candidate key chosen as the main identifier.', true, 'The other candidate keys are usually declared UNIQUE.'],
    ['Adding any attribute to a superkey gives another superkey.', true, 'If K already identifies a row, any superset of K does too.'],
    ['Removing an attribute from a superkey always gives another superkey.', false, 'Removing flight_number from {airline_code, flight_number} gives {airline_code}, which is not unique.'],
    ['A composite key is a key made of more than one attribute.', true, 'For example (student_id, section_id) in enrollment.'],
    ['A foreign key value may be NULL unless the column is declared NOT NULL.', true, 'A NULL reference points at nothing, so the foreign key does not check it.'],
    ['A non-null foreign key value must match a key value in the referenced (parent) table.', true, 'That is referential integrity.'],
    ['A foreign key creates the parent row automatically when the parent ID is missing.', false, 'The insert is rejected. A foreign key uses an existing parent ID; it never creates or generates one.'],
    ['The schema of a relation changes every time a row is inserted.', false, 'INSERT changes the instance. The schema changes only with DDL such as ALTER TABLE.'],
    ['The instance of a relation is the set of tuples stored at a particular time.', true, 'It changes with INSERT, UPDATE and DELETE.'],
    ['The domain of an attribute is the set of values it is allowed to take.', true, 'For example boolean = {true, false}.'],
    ['The set of all attributes of a relation is always a superkey.', true, 'Relations have no duplicate tuples, so the whole tuple identifies itself.'],
    ['A proper subset of a composite candidate key can also be a key.', false, 'If it were, the composite key would not be minimal.'],
    ['A foreign key must reference a column with the same name.', false, 'Only the values and types must match, e.g. mentor_id can reference member(member_id).'],
    ['Two different relations can never share an attribute name.', false, 'Shared names are common (member_id in member and checkout), and natural join relies on them.'],
    ['Distinct values in a sample prove that an attribute is a superkey.', false, 'A sample can only disprove a key, never prove one.'],
    ['A primary key column may contain NULL.', false, 'PRIMARY KEY implies NOT NULL and UNIQUE.'],
  ];

  defUnit({
    id: 'keys', num: 1, exam: 1, title: 'Relational model & keys', sub: 'Relation, tuple, attribute, domain, schema vs instance; superkeys, candidate keys, primary and foreign keys',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Name the parts of a relation: relation, tuple, attribute, domain, schema, instance. (2) From the stated <b>rules</b>, classify attribute sets as superkey, candidate key or neither; pick a primary key; say why a key is composite. (3) Use a sample to <b>disprove</b> a proposed key (two rows that agree on it), and explain why a sample cannot <b>prove</b> one. (4) Identify foreign keys and the rows that break referential integrity. (Activity 2 asked exactly these: accession number / barcode, airline + flight number, recipe ingredients.)</div>
<h2>Vocabulary</h2>
<table><tr><th>Term</th><th>Meaning</th><th>In <code>student(student_id, name, year)</code></th></tr>
<tr><td>Relation</td><td>a named set of tuples over the same attributes; <b>no order, no duplicate tuples</b></td><td>the student table</td></tr>
<tr><td>Tuple</td><td>one record: a value for each attribute</td><td>(201, 'Ana', 'Junior')</td></tr>
<tr><td>Attribute</td><td>a named column</td><td>year</td></tr>
<tr><td>Domain</td><td>the set of allowed values of an attribute</td><td>{Freshman, Sophomore, Junior, Senior}</td></tr>
<tr><td>Schema</td><td>structure and rules: name, attributes, domains, keys</td><td>student(<u>student_id</u>, name, year)</td></tr>
<tr><td>Instance</td><td>the tuples stored right now (changes with INSERT/DELETE)</td><td>today's 5 rows</td></tr></table>
<h2>Keys</h2>
<table><tr><th>Kind</th><th>Definition</th><th>Test</th></tr>
<tr><td>Superkey</td><td>identifies at most one tuple in <b>every valid instance</b></td><td>Do the rules forbid two different rows from agreeing on all of K? Equivalently: K contains some candidate key.</td></tr>
<tr><td>Candidate key</td><td>a <b>minimal</b> superkey</td><td>K is a superkey and removing any one attribute breaks it.</td></tr>
<tr><td>Primary key</td><td>the candidate key you choose</td><td>Prefer stable, simple, never-null values.</td></tr>
<tr><td>Composite key</td><td>a key of two or more attributes</td><td>Needed when no single attribute is unique: (airline_code, flight_number).</td></tr>
<tr><td>Foreign key</td><td>columns whose <b>non-null</b> values must match a key in the referenced table</td><td>checkout.member_id → member.member_id</td></tr></table>
<div class="box good"><b>Classify K in 10 seconds.</b> (1) Write the candidate keys from the rules. (2) K is a <b>superkey</b> iff it contains one of them. (3) It is a <b>candidate key</b> iff it contains one and nothing extra: dropping any attribute leaves no candidate key inside. (4) Number of superkeys = number of attribute subsets that contain a candidate key.</div>
<div class="box warn"><b>Traps.</b> <b>Keys come from the rules, not the data.</b> Distinct values in today's rows do not prove a key (the next insert may repeat a name); one valid pair of rows that agree on K <i>disproves</i> it. <b>Minimal ≠ fewest attributes:</b> {email} and {plate_state, plate_number} can both be candidate keys. A proper subset of a composite key (just flight_number) is <b>not</b> a key. A superset of a key (emp_id, name) is a superkey but not a candidate key.</div>
<h2>Referential integrity</h2>
<p>Every non-null foreign-key value must match an existing referenced key. A child row with member_id = 9 when no member 9 exists breaks it; a child row with member_id = NULL does not (add NOT NULL when the reference is required). The foreign key <b>uses</b> an existing parent ID; it never creates or generates the parent.</p>`,
    explore: [
      {
        title: 'Key tester', desc: 'Click attributes to build a set K. Watch whether it is a superkey or candidate key under the rules. When K is not a superkey, the sample shows two valid rows that agree on K (yellow), which is the counterexample.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New relation</button></div><div class="rule"></div><div class="chips"></div><div class="out"></div>`;
          let S, K;
          const draw = () => {
            $('.rule', el).innerHTML = `<p><b>${schemaTxt(S)}</b>. ${S.rule}</p>`;
            $('.chips', el).innerHTML = attrsOf(S).map(a => `<span class="chip ${K.includes(a) ? 'on' : ''}" data-a="${a}">${a}</span>`).join('');
            $$('.chip', el).forEach(c => c.onclick = () => { const a = c.dataset.a; K = K.includes(a) ? K.filter(x => x !== a) : attrsOf(S).filter(x => K.includes(x) || x === a); draw(); });
            let msg;
            if (!K.length) msg = '<p class="muted">Pick at least one attribute.</p>';
            else {
              const k = kind(S, K);
              const inside = S.keys.filter(c => c.every(a => K.includes(a)));
              msg = `<p><b>K = ${setTxt(K)}</b>: <span class="${k === 'none' ? 'bad' : 'good'}">${KIND[k]}</span>. `;
              if (k === 'none') msg += `It contains none of the candidate keys, so the rules allow two rows to agree on it.</p>`;
              else if (k === 'super') msg += `It contains ${inside.map(setTxt).join(' and ')}, but it is not minimal: ${K.filter(a => isSuper(S, K.filter(x => x !== a))).map(a => `you can drop <code>${a}</code>`).join(', ')}.</p>`;
              else msg += `It is a superkey, and dropping any one attribute breaks it.</p>`;
              if (k === 'none') { const rows = sample(S, K, true); if (rows) { const p = dupPairs(S, rows, K)[0]; msg += sampleHTML(S, rows, { rowCls: i => p.includes(i + 1) ? 'hl1' : '' }) + `<p class="small">Rows ${p[0]} and ${p[1]} agree on ${setTxt(K)} but are different tuples, and the instance obeys every rule. So ${setTxt(K)} cannot identify a row.</p>`; } }
            }
            $('.out', el).innerHTML = msg + `<p class="small muted">Candidate keys from the rules: ${S.keys.map(setTxt).join(', ')} · ${countSuper(S)} of the ${(1 << attrsOf(S).length) - 1} nonempty attribute sets are superkeys.</p>`;
          };
          const fresh = () => { S = R.pick(BANK); K = []; draw(); };
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'A sample cannot prove a key', desc: 'A non-key attribute can look unique in today\'s rows. Add more valid rows and watch it fail, while the real keys never do.',
        mount(el) {
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New relation</button><button class="btn sm primary add">Insert another valid row ▶</button></div><div class="out"></div>`;
          let S, rows, watch, log;
          const draw = () => {
            const d = dupPairs(S, rows, [watch]);
            $('.out', el).innerHTML = `<p><b>${schemaTxt(S)}</b>. ${S.rule}</p>${sampleHTML(S, rows, { rowCls: i => d.some(p => p.includes(i + 1)) ? 'hl1' : '', cellCls: (i, j) => attrsOf(S)[j] === watch ? 'newc' : '' })}<div class="stepnote">${log}</div>`;
          };
          const fresh = () => {
            for (let t = 0; t < 50; t++) { S = R.pick(BANK); const nonkey = attrsOf(S).filter(a => !isSuper(S, [a]) && S.attrs[a].length >= 2); if (!nonkey.length) continue; watch = R.pick(nonkey); rows = sample(S, [watch], false, 3); if (rows) break; }
            log = `In these ${rows.length} rows, every <code>${watch}</code> value is different, so it <i>looks</i> like a key. The rules never say it is unique.`; draw();
          };
          $('.add', el).onclick = () => {
            for (let g = 0; g < 300; g++) { const r = {}; attrsOf(S).forEach(a => r[a] = R.pick(S.attrs[a])); if (rows.some(s => S.keys.some(k => k.every(a => r[a] === s[a])))) continue; rows.push(r); break; }
            const d = dupPairs(S, rows, [watch]);
            log = d.length ? `Rows ${d[0][0]} and ${d[0][1]} share <code>${watch}</code> = ${esc(rows[d[0][0] - 1][watch])}, and the instance is still valid: no rule was broken. So ${setTxt([watch])} was never a key. The candidate keys ${S.keys.map(setTxt).join(', ')} stay unique no matter what you insert.` : `Still no repeat of <code>${watch}</code> (${rows.length} rows). Keep inserting: the rules allow a repeat, so one will come.`;
            draw();
          };
          $('.newg', el).onclick = fresh; fresh();
        }
      },
    ],
    practice: [
      {
        id: 'classify', title: 'Superkey, candidate key, or neither?', gen() {
          const S = R.pick(BANK); const sets = pickSets(S, 4);
          const opts = ['cand', 'super', 'none'];
          return {
            prompt: `<p><b>${schemaTxt(S)}</b></p><p>Rules: ${S.rule}</p>`,
            parts: sets.map(K => mcFixed(`${setTxt(K)} is a`, opts.map(o => KIND[o]), opts.indexOf(kind(S, K)), { fixedOrder: true })),
            solution: `<p>Candidate keys from the rules: <b>${S.keys.map(setTxt).join(', ')}</b>.</p><p>${sets.map(K => { const k = kind(S, K); const inside = S.keys.filter(c => c.every(a => K.includes(a))); return `${setTxt(K)}: ${k === 'none' ? 'contains no candidate key, so two valid rows can agree on it' : k === 'super' ? `contains ${inside.map(setTxt).join(' and ')} plus extra attributes, so it is a superkey but not minimal` : 'is a superkey and every attribute is needed, so it is a candidate key'}.`; }).join('<br>')}</p>`
          };
        }
      },
      {
        id: 'count', title: 'Count the superkeys', gen() {
          let S; const abstract = R.chance(0.5);
          if (abstract) {
            const A = LET.slice(0, R.int(4, 6)).split(''); const k1 = R.sample(A, R.int(1, 2)).sort(); const keys = [k1];
            if (R.chance(0.6)) for (let t = 0; t < 20; t++) { const k2 = R.sample(A, R.int(1, 2)).sort(); if (!k2.every(a => k1.includes(a)) && !k1.every(a => k2.includes(a))) { keys.push(k2); break; } }
            S = { r: 'R', attrs: Object.fromEntries(A.map(a => [a, []])), keys, rule: `The candidate keys of R are exactly ${keys.map(setTxt).join(' and ')}.` };
          } else S = R.pick(BANK.filter(s => attrsOf(s).length <= 5));
          const n = countSuper(S), A = attrsOf(S);
          const keys = S.keys;
          return {
            prompt: `<p><b>${schemaTxt(S)}</b></p><p>${abstract ? '' : 'Rules: '}${S.rule}</p>`,
            parts: [...(abstract ? [] : [{ type: 'fields', q: 'List every candidate key.', format: 'keys separated by semicolons, attributes by commas, e.g. <code>a, b; c</code>', fields: [{ label: '', w: 40, answer: keys.map(k => k.join(', ')).join('; '), check: s => DB.sameGroups(s.split(/;|\n/).map(g => g.split(/[\s,{}()]+/).filter(Boolean).map(x => x.toLowerCase())).filter(g => g.length), keys) }] }]),
            { type: 'fields', q: `How many superkeys does ${S.r} have? (count nonempty attribute sets)`, fields: [{ label: '', w: 4, answer: String(n), check: ck.int(n) }] }],
            solution: keys.length === 1 ? `<p>The only candidate key is ${setTxt(keys[0])}. A superkey must contain all ${keys[0].length} of its attributes; each of the other ${A.length - keys[0].length} attributes is in or out, so there are 2<sup>${A.length - keys[0].length}</sup> = <b>${n}</b> superkeys.</p>` : `<p>Candidate keys: ${keys.map(setTxt).join(', ')}. Count sets that contain at least one of them (inclusion–exclusion): ${keys.map(k => `2<sup>${A.length - k.length}</sup>`).join(' + ')} minus the sets counted twice = <b>${n}</b>.</p><p class="small">Check by listing: ${DB.subsets(A).filter(K => isSuper(S, K)).map(setTxt).join(' ')}</p>`
          };
        }
      },
      {
        id: 'disprove', title: 'Disprove a key with a sample', gen() {
          let S, K, rows; const want = R.chance(0.5);
          for (let t = 0; t < 60; t++) {
            S = R.pick(BANK); const cand = DB.subsets(attrsOf(S)).filter(X => X.length <= 2 && !isSuper(S, X)); if (!cand.length) continue;
            K = R.pick(cand); const n = R.int(4, 6); if (!want && K.reduce((p, a) => p * new Set(S.attrs[a]).size, 1) < n + 1) continue; rows = sample(S, K, want, n); if (rows) break;
          }
          const pairs = dupPairs(S, rows, K);
          const parts = [YN(`Does this sample show that ${setTxt(K)} is <b>not</b> a key?`, want)];
          if (want) parts.push({ type: 'fields', q: 'Give two row numbers that prove it.', format: 'two row numbers, e.g. <code>2, 5</code>', fields: [{ label: 'rows', w: 8, answer: pairs[0].join(', '), check: s => { const m = (String(s).match(/\d+/g) || []).map(Number); return m.length === 2 && pairs.some(p => (p[0] === m[0] && p[1] === m[1]) || (p[0] === m[1] && p[1] === m[0])); } }] });
          else parts.push(mcPart(`Every ${setTxt(K)} value in the sample is different. Is ${setTxt(K)} a key of ${S.r}?`, `No: the rules allow two rows with the same ${setTxt(K)}; a sample alone cannot prove a key`, ['Yes: no two rows in the sample share it', 'Yes, as long as no NULLs appear', 'Only if it has the fewest attributes']));
          return {
            prompt: `<p><b>${schemaTxt(S)}</b>. ${S.rule}</p><p>This is a valid instance (it obeys the rules):</p>${sampleHTML(S, rows)}`,
            parts,
            solution: want ? `<p>Rows ${pairs.map(p => p.join(' and ')).join('; ')} agree on ${setTxt(K)} but are different tuples. One such pair in a valid instance disproves the key.</p>${sampleHTML(S, rows, { rowCls: i => pairs[0].includes(i + 1) ? 'hl1' : '' })}` : `<p>No two rows agree on ${setTxt(K)}, so this sample cannot disprove it, but it cannot prove it either. Keys come from rules for <i>every</i> valid instance, and the rules (${S.keys.map(setTxt).join(', ')} are the keys) allow repeats of ${setTxt(K)}.</p>`
          };
        }
      },
      {
        id: 'terms', title: 'Relation vocabulary', gen() {
          const S = R.pick(BANK); const rows = sample(S, null, null, 3) || [];
          const A = attrsOf(S), a = R.pick(A);
          const Q = [
            [`The whole table <code>${S.r}</code>, as a set of rows, is a`, 'relation'],
            [`The row (${A.map(x => esc(rows[0][x])).join(', ')}) is a`, 'tuple'],
            [`<code>${a}</code> is an`, 'attribute'],
            [`The set of values <code>${a}</code> is allowed to take is its`, 'domain'],
            [`<code>${schemaTxt(S)}</code>, with its keys and rules, is the relation's`, 'schema'],
            [`The ${rows.length} rows stored right now are the relation's current`, 'instance'],
          ];
          const pick = R.sample(Q, 3);
          return { prompt: sampleHTML(S, rows), parts: pick.map(([q, ans]) => mcFixed(q, TERMS, TERMS.indexOf(ans), { inline: true })), solution: `<p>${pick.map(([q, ans]) => `${q} <b>${ans}</b>.`).join('<br>')}</p><p class="small">The schema stays fixed; the instance changes with every INSERT, UPDATE and DELETE.</p>` };
        }
      },
      {
        id: 'refint', title: 'Referential integrity: which rows break it?', gen() {
          const nm = R.int(3, 4); const members = R.sample(DB.NAMES, nm).map((n, i) => [i + 1, n]);
          const ids = members.map(m => m[0]); const bad = R.shuffle([nm + 1, nm + 2, 9, 0]).slice(0, 3);
          const nullable = R.chance(0.6);
          const rows = []; const nr = R.int(5, 6);
          for (let k = 0; k < nr; k++) { const r = R.chance(0.3) ? R.pick(bad) : (nullable && R.chance(0.2)) ? null : R.pick(ids); rows.push([10 + k, r, R.pick(['Camera', 'Tripod', 'Atlas', 'Novel'])]); }
          if (!rows.some(r => r[1] !== null && !ids.includes(r[1]))) rows[R.int(0, nr - 1)][1] = bad[0];
          const viol = rows.map((r, i) => r[1] !== null && !ids.includes(r[1]) ? i : -1).filter(i => i >= 0);
          return {
            prompt: `<p><code>checkout.member_id</code> is a foreign key referencing <code>member(member_id)</code>${nullable ? ' (the column allows NULL)' : ''}.</p><div class="rels">${DB.relHTML('member', ['member_id', 'name'], members, { pk: ['member_id'] })}${DB.relHTML('checkout', ['checkout_id', 'member_id', 'label'], rows, { pk: ['checkout_id'] })}</div>`,
            parts: [{ type: 'multi', q: 'Select every checkout row that violates referential integrity.', options: rows.map(r => `checkout ${r[0]} (member_id = ${r[1] === null ? 'NULL' : r[1]})`), answer: viol, inline: true },
            mcPart('A checkout with member_id = NULL', 'satisfies the foreign key; NOT NULL would be needed to forbid it', ['violates the foreign key', 'refers to the member with the lowest ID', 'makes PostgreSQL create a new member'])],
            solution: `<p>Valid member IDs: {${ids.join(', ')}}. ${viol.map(i => `checkout ${rows[i][0]} refers to member ${rows[i][1]}, which does not exist`).join('; ')}. Rows with NULL member_id do not reference anything, so the foreign key does not check them.</p>`
          };
        }
      },
      {
        id: 'facts', title: 'True or false: model and keys', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
