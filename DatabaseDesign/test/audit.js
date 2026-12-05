// Audit: answer balance and variety statistics per generator.
// Usage: node test/audit.js [N=1000] [unitId]
const { UNITS } = require('./load')();
const N = +process.argv[2] || 1000, only = process.argv[3];
const strip = s => String(s).replace(/<[^>]+>/g, '');
let flags = 0;
for (const u of UNITS) {
  if (only && u.id !== only) continue;
  for (const g of u.practice) {
    const prompts = new Set(), yn = {}, pos = {}, optAns = {};
    for (let i = 0; i < N; i++) {
      const p = g.gen();
      prompts.add(p.prompt + p.parts.map(x => x.q + (x.options || []).join('|')).join('#'));
      p.parts.forEach((pt, k) => {
        if ((pt.type || 'mc') !== 'mc') return;
        const o = pt.options.map(strip).join('/');
        if (o === 'Yes/No' || o === 'True/False' || o === 'Accepted/Rejected' || o === 'Holds/Does not hold') { yn[o] = yn[o] || [0, 0]; yn[o][pt.answer]++; }
        else { pos[pt.options.length] = pos[pt.options.length] || Array(pt.options.length).fill(0); pos[pt.options.length][pt.answer]++; }
        if (pt.fixedOrder) { const a = 'option ' + (pt.answer + 1); optAns[a] = (optAns[a] || 0) + 1; }
      });
    }
    const notes = [];
    for (const [o, [a, b]] of Object.entries(yn)) { const r = a / (a + b); const bad = r < .25 || r > .75; if (bad) flags++; notes.push(`${bad ? '⚠ ' : ''}${o.split('/')[0]} ${(100 * r).toFixed(0)}%`); }
    for (const [k, arr] of Object.entries(pos)) { const tot = arr.reduce((x, y) => x + y, 0); if (+k > 2 && tot > 50 && Object.keys(optAns).length === 0) { const mx = Math.max(...arr) / tot; if (mx > 0.5) { flags++; notes.push(`⚠ mc position skew ${arr.join('/')}`); } } }
    if (Object.keys(optAns).length) notes.push('fixed-order answers: ' + Object.entries(optAns).map(([a, c]) => `${a.slice(0, 18)} ${(100 * c / N).toFixed(0)}%`).join(', '));
    const variety = prompts.size / N; if (variety < 0.3 && prompts.size < 15) { flags++; notes.push(`⚠ low variety`); }
    console.log(`${g.id.padEnd(22)} distinct ${String(prompts.size).padStart(4)}/${N}  ${notes.join(' · ')}`);
  }
}
console.log(flags ? `${flags} flag(s) to review` : 'AUDIT CLEAN');
