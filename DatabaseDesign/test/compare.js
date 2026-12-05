// Shared comparison of evaluator results with PostgreSQL results.
const norm = v => v === null || v === undefined ? null : typeof v === 'boolean' ? (v ? 't' : 'f') : String(v);
function sameVal(a, b) { // a: engine value, b: pg string|null
  if (a === null || b === null) return a === null && b === null;
  if (typeof a === 'number') { const x = parseFloat(b); return isFinite(x) && Math.abs(x - a) < 1e-6 * Math.max(1, Math.abs(x)); }
  if (typeof a === 'boolean') return (a ? 't' : 'f') === b;
  return String(a) === b;
}
const sameRow = (r, s) => r.length === s.length && r.every((v, i) => sameVal(v, s[i]));
function compareRel(eng, pg, ordered) {
  if (eng.cols.length !== pg.cols.length) return `column count ${eng.cols.length} vs ${pg.cols.length}`;
  const names = eng.cols.map((c, i) => c === pg.cols[i] ? null : `${c}≠${pg.cols[i]}`).filter(Boolean);
  if (eng.rows.length !== pg.rows.length) return `row count ${eng.rows.length} vs ${pg.rows.length}`;
  if (ordered) { for (let i = 0; i < eng.rows.length; i++) if (!sameRow(eng.rows[i], pg.rows[i])) return `row ${i}: [${eng.rows[i].map(norm)}] vs [${pg.rows[i]}]`; }
  else { const left = pg.rows.slice(); for (const r of eng.rows) { const k = left.findIndex(s => sameRow(r, s)); if (k < 0) return `engine row [${r.map(norm)}] not in pg result`; left.splice(k, 1); } }
  return names.length ? 'names: ' + names.join(', ') : null;
}
module.exports = { compareRel, sameVal, norm };
