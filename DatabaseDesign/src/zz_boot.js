/* SQL sandbox page + boot */
EXTRA_PAGES.sandbox = main => {
  main.innerHTML = `<h1>▶ SQL sandbox</h1><p class="unit-sub">Run any SQL against a small example database: SELECT, CREATE TABLE, INSERT, UPDATE, DELETE, ALTER TABLE, CREATE VIEW. Changes persist until you press Reset. The evaluator follows PostgreSQL's rules and error messages.</p>
  <div class="controls"><label>Database <select class="sbdb">${Object.entries(DB.SCEN).map(([k, s]) => `<option value="${k}">${s.title} (${s.tables.join(', ')})</option>`).join('')}<option value="empty">Empty database</option></select></label><button class="btn sm sbnew">🎲 New random data</button><button class="btn sm sbreset">Reset</button></div>
  <details><summary>Schema (CREATE TABLE statements)</summary><div class="sbschema"></div></details>
  <div class="sbtables"></div>
  <textarea class="sqlin sbin" rows="7" spellcheck="false" placeholder="SELECT * FROM member;"></textarea>
  <div class="controls"><button class="btn primary sbrun">▶ Run <kbd>Ctrl</kbd>+<kbd>Enter</kbd></button><span class="hint">Several statements separated by semicolons run in order and stop at the first error (that statement is rolled back).</span></div>
  <div class="sqlout sbout"></div>`;
  let E, key = store.get('sbdb', 'library');
  const sel = $('.sbdb', main); sel.value = key;
  const fresh = () => { key = sel.value; store.set('sbdb', key); E = key === 'empty' ? SQL.Engine() : DB.build(key); E.schemaSrc = key === 'empty' ? '' : DB.SCEN[key].schema; draw(); $('.sbout', main).innerHTML = ''; };
  const draw = () => { $('.sbschema', main).innerHTML = E.schemaSrc ? code(esc(E.schemaSrc)) : '<p class="muted">No tables yet. Try CREATE TABLE.</p>'; $('.sbtables', main).innerHTML = DB.dbHTML(E) + (E.db.views.size ? `<p class="small muted">Views: ${[...E.db.views.keys()].join(', ')}</p>` : ''); };
  const run = () => { $('.sbout', main).innerHTML = DB.runHTML(E, $('.sbin', main).value, { inPlace: true }); draw(); };
  sel.onchange = fresh; $('.sbnew', main).onclick = fresh; $('.sbreset', main).onclick = fresh; $('.sbrun', main).onclick = run;
  $('.sbin', main).addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  fresh();
};
/* self-test hook (run window.selfTest() in the console to exercise every generator) */
window.selfTest = (reps = 30) => {
  const fails = [];
  UNITS.forEach(u => u.practice.forEach(g => {
    for (let i = 0; i < reps; i++) {
      try {
        const p = g.gen();
        (p.parts || []).forEach((pt, k) => {
          if (pt.type === 'mc' || !pt.type) { if (!(pt.answer >= 0 && pt.answer < pt.options.length)) throw new Error('bad mc answer in part ' + k); if (new Set(pt.options).size !== pt.options.length) throw new Error('duplicate mc options in part ' + k); }
          if (pt.type === 'multi') pt.answer.forEach(a => { if (!(a >= 0 && a < pt.options.length)) throw new Error('bad multi idx'); });
          if (pt.type === 'fields') pt.fields.forEach(f => { if (f.pre == null && !f.check(String(f.answer))) throw new Error(`field "${f.label}" rejects its own answer "${f.answer}"`); });
          if (pt.type === 'sql' && !pt.check(pt.answer).ok) throw new Error('sql part rejects its own reference answer');
        });
      } catch (e) { fails.push(`${g.id}: ${e.message}`); break; }
    }
  }));
  return fails.length ? fails : 'all generators OK';
};
boot();
