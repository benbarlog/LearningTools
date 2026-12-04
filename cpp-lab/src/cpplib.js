/* =====================================================================
   CPPLIB: code display, program wrapping (for g++ verification),
   C++ number semantics, memory view, generic stepper
   ===================================================================== */

/* ---------------- syntax highlighting ---------------- */
const CPP_KW = new Set(('alignas alignof auto bool break case catch char class const constexpr consteval constinit const_cast continue co_await co_return co_yield concept decltype default delete do double dynamic_cast else enum explicit export extern false final float for friend goto if inline int long mutable namespace new noexcept nullptr operator override private protected public register reinterpret_cast requires return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile while').split(' '));
const CPP_TY = new Set('std string vector array map set unordered_map unordered_set size_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t cout cin cerr endl unique_ptr shared_ptr weak_ptr optional variant string_view span pair tuple list deque'.split(' '));
const PY_KW = new Set('False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield print len range int str float list dict set tuple enumerate reversed sorted append self'.split(' '));
function hlLine(line, lang) {
  if (lang === 'sh' || lang === 'txt') return esc(line);
  if (lang === 'cpp' && /^\s*#/.test(line)) {
    const m = line.match(/^(\s*#\s*\w+)(.*)$/);
    return m ? `<span class="tk-pp">${esc(m[1])}</span>${m[2].includes('<') || m[2].includes('"') ? `<span class="tk-str">${esc(m[2])}</span>` : esc(m[2])}` : esc(line);
  }
  const re = lang === 'py'
    ? /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?(?:[eE][-+]?\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g
    : /(\/\/.*$|\/\*.*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:[eE][-+]?\d+)?[uUlLfF]*\b)|([A-Za-z_]\w*)|([\s\S])/g;
  let out = '', m;
  while ((m = re.exec(line))) {
    if (m[1]) out += `<span class="tk-com">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="tk-str">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="tk-num">${esc(m[3])}</span>`;
    else if (m[4]) {
      const w = m[4];
      if (lang === 'py' ? PY_KW.has(w) : CPP_KW.has(w)) out += `<span class="tk-kw">${w}</span>`;
      else if (lang === 'cpp' && CPP_TY.has(w)) out += `<span class="tk-ty">${w}</span>`;
      else out += w;
    } else out += esc(m[5]);
  }
  return out;
}
/* codeBlock(src, {lang, mark: {lineNo: 'cur'|'bad'|'good'|'dim'}, nonum, label, start}) */
function codeBlock(src, o = {}) {
  const lang = o.lang || 'cpp', start = o.start || 1;
  const lines = String(src).replace(/\n$/, '').split('\n');
  const mark = o.mark || {};
  return `<div class="cb ${o.nonum ? 'nonum' : ''}">${o.label ? `<div class="lbl">${o.label}</div>` : ''}${lines.map((l, i) => `<div class="l ${mark[i + start] || ''}">${o.nonum ? '' : `<span class="n">${i + start}</span>`}<span>${hlLine(l, lang) || ' '}</span></div>`).join('')}</div>`;
}
const cpp = (src, o = {}) => codeBlock(src, Object.assign({ lang: 'cpp' }, o));
const py = (src, o = {}) => codeBlock(src, Object.assign({ lang: 'py' }, o));
const sh = (src, o = {}) => codeBlock(src, Object.assign({ lang: 'sh', nonum: true }, o));
/* a terminal transcript; lines starting with $ are commands */
const term = s => `<div class="term">${String(s).split('\n').map(l => l.startsWith('$') ? `<span class="ok">${esc(l)}</span>` : /error|ERROR|undefined reference|terminate|Aborted|Segmentation/.test(l) ? `<span class="err">${esc(l)}</span>` : /warning/.test(l) ? `<span class="warn">${esc(l)}</span>` : esc(l)).join('\n')}</div>`;
/* C++ string literal for a JS string */
const cstr = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';

/* ---------------- full programs for verification ---------------- */
const indent = (s, k = 4) => String(s).split('\n').map(l => l ? ' '.repeat(k) + l : l).join('\n');
/* prog(body, {inc:[headers], pre: top-level code before main}) -> compilable program */
function prog(body, o = {}) {
  const inc = o.inc || ['iostream', 'string', 'vector'];
  return inc.map(i => `#include <${i}>`).join('\n') + '\n' + (o.pre ? o.pre.replace(/\n$/, '') + '\n' : '') + 'int main() {\n' + indent(String(body).replace(/\n$/, '')) + '\n' + (o.noret ? '' : '    return 0;\n') + '}\n';
}
/* verification records, consumed by test/gxx_verify.js (never shown to the student)
   stdout: expected program output (compared whitespace-insensitively)
   compile: false = must fail to compile (cerr: substring of the compiler's message)
   asan: substring expected in the sanitizer report; ub: UBSan "runtime error" substring
   exit: expected exit status; warn: substring expected among compiler warnings */
const V = {
  out: (src, stdout, extra = {}) => Object.assign({ src, stdout: String(stdout) }, extra),
  fails: (src, cerr) => ({ src, compile: false, cerr }),
  ok: (src, extra = {}) => Object.assign({ src, compile: true }, extra),
  asan: (src, kind) => ({ src, asan: kind }),
  ub: (src, kind) => ({ src, ub: kind }),
  exit: (src, code, extra = {}) => Object.assign({ src, exit: code }, extra),
};

/* ---------------- C++ number semantics ---------------- */
const i32 = x => x | 0;                           // wrap to int (two's complement)
const u32 = x => x >>> 0;                         // wrap to unsigned int
const cdiv = (a, b) => Math.trunc(a / b);         // C++ integer /  (truncates toward 0)
const cmod = (a, b) => a - b * Math.trunc(a / b); // C++ %  (sign follows the dividend)
const pydiv = (a, b) => Math.floor(a / b);        // Python // (floors)
const pymod = (a, b) => a - b * Math.floor(a / b);// Python %  (sign follows the divisor)
const INT_MAX = 2147483647, INT_MIN = -2147483648, UINT_MAX = 4294967295;
/* how std::cout prints a double by default: %g with 6 significant digits */
function fmtD(x) {
  if (!isFinite(x)) return isNaN(x) ? 'nan' : (x > 0 ? 'inf' : '-inf');
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  const e = x.toExponential(5); // d.ddddde±X  (rounded to 6 significant digits)
  const X = parseInt(e.split('e')[1], 10);
  const strip = s => s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  if (X < -4 || X >= 6) { const [m] = e.split('e'); return strip(m) + 'e' + (X < 0 ? '-' : '+') + String(Math.abs(X)).padStart(2, '0'); }
  return strip(x.toFixed(5 - X));
}
/* how Python prints a float (repr): shortest round-trip, always with a '.0' or exponent */
function pyFloat(x) { if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1); return String(x).replace('e+', 'e+'); }
const VAR_NAMES = ['a', 'b', 'c', 'n', 'm', 'k', 'x', 'y', 'z', 'w', 'u', 't'];
const WORD_NAMES = ['total', 'count', 'score', 'width', 'height', 'level', 'speed', 'items', 'limit', 'steps', 'price', 'depth'];

/* ---------------- memory view ----------------
   state = { frames: [{fn, dead?, slots: [{name, type, val, addr?, color?, cls?, alias?, ptr?: {to, color, dang?, nul?}}]}],
             heap:   [{addr, type, val?, cells?, spare?, color?, freed?, leak?, cls?, note?}] }
   color k (0-4) on a slot/block marks it as the target of pointers drawn with the same color. */
function ptrHTML(p) {
  if (!p || p.nul) return `<span class="ptr null">nullptr</span>`;
  if (p.dang) return `<span class="ptr dang" title="dangling">→ ${esc(p.to)} ✗</span>`;
  return `<span class="ptr c${p.color}">→ ${esc(p.to)}</span>`;
}
function memView(st) {
  const frames = (st.frames || []).slice().reverse(); // newest frame on top, like a real stack
  const slot = s => `<div class="slot ${s.color != null ? 'c' + s.color : ''} ${s.cls || ''}"><span><span class="nm">${esc(s.name)}</span>${s.alias ? `<span class="al"> (also: ${esc(s.alias)})</span>` : ''}<br><span class="ty">${esc(s.type || '')}</span></span><span>${s.ptr ? ptrHTML(s.ptr) : esc(s.val == null ? '?' : s.val)}</span><span class="ad">${s.addr || ''}</span></div>`;
  const blk = b => `<div class="blk ${b.color != null ? 'c' + b.color : ''} ${b.freed ? 'freed' : ''} ${b.leak ? 'leak' : ''} ${b.cls || ''}"><span class="ad">${b.addr || ''}</span> <span class="ty">${esc(b.type || '')}</span>${b.note ? ` <span class="small muted">${esc(b.note)}</span>` : ''}${b.cells ? `<div class="cells">${b.cells.map((c, i) => `<span class="${b.spare && i >= b.cells.length - b.spare ? 'spare' : ''} ${b.hit === i ? 'hit' : ''}">${esc(c)}</span>`).join('')}</div>` : b.val != null ? ` = <b>${esc(b.val)}</b>` : ''}</div>`;
  return `<div class="mem"><div class="col"><div class="colh">Stack (newest frame on top)</div>${frames.map(f => `<div class="frame ${f.dead ? 'dead' : ''}"><div class="fh">${esc(f.fn)}${f.dead ? ' (returned)' : ''}</div>${f.slots.map(slot).join('') || '<div class="slot"><span class="muted">no locals</span></div>'}</div>`).join('')}</div>
   <div class="col"><div class="colh">Heap (free store)</div>${(st.heap || []).length ? st.heap.map(blk).join('') : '<p class="small muted">empty</p>'}</div></div>`;
}

/* ---------------- generic stepper ----------------
   make() -> trace { code, lang?, steps: [{line?, msg, ...}] }
   render(trace, k, el): draw state after k steps (k = 0 means nothing executed yet) */
function mountStepper(el, make, render, o = {}) {
  el.innerHTML = `<div class="controls"><button class="btn sm snew">🎲 ${o.newLabel || 'New program'}</button><button class="btn sm sback">◀ Back</button><button class="btn sm primary sstep">Step ▶</button><button class="btn sm sall">Run all</button><button class="btn sm sreset">Reset</button><span class="small muted scount"></span></div><div class="sview"></div>`;
  let tr, k = 0;
  const draw = () => {
    $('.scount', el).textContent = `step ${k} of ${tr.steps.length}`;
    render(tr, k, $('.sview', el));
  };
  const fresh = () => { tr = make(); k = 0; draw(); };
  $('.snew', el).onclick = fresh;
  $('.sstep', el).onclick = () => { if (k < tr.steps.length) k++; draw(); };
  $('.sback', el).onclick = () => { if (k > 0) k--; draw(); };
  $('.sall', el).onclick = () => { k = tr.steps.length; draw(); };
  $('.sreset', el).onclick = () => { k = 0; draw(); };
  fresh();
  return { fresh };
}
/* default left side for steppers: code with the current line marked, plus the narration */
function codeAndNarr(tr, k, extraMark = {}) {
  const s = tr.steps[k - 1];
  const mark = Object.assign({}, extraMark); if (s && s.line) mark[s.line] = s.bad ? 'bad' : 'cur';
  return codeBlock(tr.code, { lang: tr.lang || 'cpp', mark }) + `<div class="narr">${s ? s.msg : (tr.intro || 'Press <b>Step ▶</b> to run the next line.')}</div>`;
}
/* shuffle-free MC helper for options that must keep a fixed order (e.g. outcome categories) */
const optIdx = (opts, x) => { const i = opts.indexOf(x); if (i < 0) throw new Error('option not found: ' + x); return i; };
