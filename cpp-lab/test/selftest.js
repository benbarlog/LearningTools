// Headless self-test: runs every generator many times and checks structural invariants.
// Usage: node test/selftest.js [reps=300] [unitId]
const { UNITS } = require('./load')();
const reps = +process.argv[2] || 300, only = process.argv[3];
let fails = 0, slow = [];
for (const u of UNITS) {
  if (only && u.id !== only) continue;
  if (!u.learn || !/What gets asked/.test(u.learn)) { console.log(`FAIL ${u.id}: Learn must start with "What gets asked"`); fails++; }
  const nx = (u.explore || []).length; if (nx < 2 || nx > 4) { console.log(`FAIL ${u.id}: ${nx} explore widgets (want 2-4)`); fails++; }
  for (const g of u.practice) {
    let worst = 0, err = null, nver = 0;
    for (let i = 0; i < reps && !err; i++) {
      const t0 = process.hrtime.bigint();
      try {
        const p = g.gen();
        const ms = Number(process.hrtime.bigint() - t0) / 1e6; worst = Math.max(worst, ms);
        if (!p.parts || !p.parts.length) throw new Error('no parts');
        if (typeof p.solution !== 'string' || !p.solution.length) throw new Error('missing solution');
        p.parts.forEach((pt, k) => {
          const type = pt.type || 'mc';
          if (type === 'mc') {
            if (!(Number.isInteger(pt.answer) && pt.answer >= 0 && pt.answer < pt.options.length)) throw new Error(`part ${k}: mc answer ${pt.answer} out of range`);
            if (new Set(pt.options.map(String)).size !== pt.options.length) throw new Error(`part ${k}: duplicate options: ${pt.options.join(' | ')}`);
            if (pt.options.length < 2) throw new Error(`part ${k}: fewer than 2 options`);
          } else if (type === 'multi') {
            if (!pt.answer.every(a => a >= 0 && a < pt.options.length)) throw new Error(`part ${k}: multi idx out of range`);
            if (new Set(pt.options.map(String)).size !== pt.options.length) throw new Error(`part ${k}: duplicate options`);
          } else if (type === 'fields') {
            pt.fields.forEach(f => { if (f.pre == null && !f.check(String(f.answer))) throw new Error(`part ${k}: field "${f.label}" rejects its own answer "${f.answer}"`); });
          } else if (type !== 'custom') throw new Error('unknown part type ' + type);
        });
        (p.verify || []).forEach(v => { if (!v.src && !v.files) throw new Error('verify record without src'); nver++; });
      } catch (e) { err = e; }
    }
    if (err) { console.log(`FAIL ${g.id}: ${err.message}`); fails++; }
    if (worst > 30) slow.push(`${g.id} (${worst.toFixed(1)} ms)`);
    if (!err) console.log(`ok   ${g.id.padEnd(22)} worst ${worst.toFixed(1)} ms  verify records/run ${(nver / reps).toFixed(1)}`);
  }
}
if (slow.length) console.log('SLOW (>30 ms): ' + slow.join(', '));
console.log(fails ? `${fails} failure(s)` : 'ALL GENERATORS OK');
process.exit(fails ? 1 : 0);
