/* boot + self-test hook (run window.selfTest() in the console to exercise every generator) */
window.selfTest = (reps = 30) => {
  const fails = [];
  UNITS.forEach(u => u.practice.forEach(g => {
    for (let i = 0; i < reps; i++) {
      try {
        const p = g.gen();
        (p.parts || []).forEach((pt, k) => {
          if (pt.type === 'mc' || !pt.type) { if (!(pt.answer >= 0 && pt.answer < pt.options.length)) throw new Error('bad mc answer in part ' + k); if (new Set(pt.options).size !== pt.options.length) throw new Error('duplicate mc options in part ' + k + ': ' + pt.options.join(' | ')); }
          if (pt.type === 'multi') pt.answer.forEach(a => { if (!(a >= 0 && a < pt.options.length)) throw new Error('bad multi idx'); });
          if (pt.type === 'fields') pt.fields.forEach(f => { if (f.pre == null && !f.check(String(f.answer))) throw new Error(`field "${f.label}" rejects its own answer "${f.answer}"`); });
        });
      } catch (e) { fails.push(`${g.id}: ${e.message}`); break; }
    }
  }));
  return fails.length ? fails : 'all generators OK';
};
boot();
