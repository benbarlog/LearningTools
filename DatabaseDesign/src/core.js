'use strict';
/* =====================================================================
   CORE: utilities, storage, practice engine, router
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const range = (a, b) => { if (b === undefined) { b = a; a = 0; } const r = []; for (let i = a; i < b; i++) r.push(i); return r; };
const R = {
  int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  pick: a => a[Math.floor(Math.random() * a.length)],
  shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  sample: (a, k) => R.shuffle(a).slice(0, k),
  chance: p => Math.random() < p,
  perm: n => R.shuffle(range(n)),
  distinct: (k, lo, hi) => R.sample(range(lo, hi + 1), k),
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function h(html) { const t = document.createElement('template'); t.innerHTML = String(html).trim(); return t.content.firstElementChild; }
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const sum = a => a.reduce((x, y) => x + y, 0);
const store = {
  get(k, d) { try { const v = localStorage.getItem('db340:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('db340:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};
const L = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
const parseNum = s => {
  s = String(s).trim().replace(/,/g, '');
  const f = s.match(/^([-+]?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (f) return parseFloat(f[1]) / parseFloat(f[2]);
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
  return parseFloat(s);
};
/* answer checkers: each returns (string) => boolean */
const ck = {
  int: a => s => /^\s*[-+]?\d+\s*$/.test(s) && parseInt(s, 10) === a,
  num: (a, tol = 0.011) => s => { const v = parseNum(s); return isFinite(v) && Math.abs(v - a) <= tol; },
  intOrNone: a => s => a < 0 ? /^\s*(-1|none|no|no solution|x|n\/a|impossible)\s*$/i.test(s) : ck.int(a)(s),
  seq: a => s => L(s) === L(a),
  set: a => s => [...L(s)].sort().join('') === [...L(a)].sort().join(''),
  word: (...alts) => s => alts.some(x => String(s).trim().toLowerCase().replace(/\s+/g, ' ') === String(x).toLowerCase()),
  fn: f => s => { try { return !!f(s); } catch (e) { return false; } },
};
/* build multiple-choice options from a correct answer + distractors */
function mc(correct, distractors, k = 4) {
  const uniq = [...new Set(distractors.filter(d => d !== correct))];
  const opts = R.shuffle([correct, ...R.sample(uniq, k - 1)]);
  return { options: opts, answer: opts.indexOf(correct) };
}
function mcPart(q, correct, distractors, k = 4, extra = {}) { return Object.assign({ type: 'mc', q }, mc(correct, distractors, k), extra); }
function mcFixed(q, options, answerIdx, extra = {}) { return Object.assign({ type: 'mc', q, options, answer: answerIdx }, extra); }
const YN = (q, yes, extra = {}) => mcFixed(q, ['Yes', 'No'], yes ? 0 : 1, Object.assign({ inline: true }, extra));
const TF = (q, t, extra = {}) => mcFixed(q, ['True', 'False'], t ? 0 : 1, Object.assign({ inline: true }, extra));
const code = s => `<pre class="code">${s}</pre>`;
const arrHTML = (A, opt = {}) => {
  const base = opt.base == null ? 1 : opt.base;
  return `<div class="arr ${opt.big ? 'big' : ''}">` + A.map((v, i) => {
    const ix = i + base; const cls = (opt.cls && opt.cls(ix, v)) || '';
    const mk = (opt.mk && opt.mk(ix)) || '';
    return `<div class="cell ${cls}">${mk ? `<span class="mk">${mk}</span>` : ''}${v}<span class="ix">${opt.noIx ? '' : ix}</span></div>`;
  }).join('') + `</div>`;
};
const fmtSet = a => '{' + a.join(', ') + '}';

/* ---------------- unit registry ---------------- */
const UNITS = [];
function defUnit(u) {
  u.practice = (u.practice || []).map(g => Object.assign({}, g, { id: u.id + '.' + g.id, unit: u }));
  UNITS.push(u);
}

/* =====================================================================
   PRACTICE ENGINE
   problem = { prompt: html, parts: [part...], solution: html, mount?(el) }
   part types:
     mc     { q, options:[html], answer:idx, inline? }
     multi  { q, options, answer:[idx] }
     fields { q, fields:[{label, answer, check, w, pre}], layout? }
     custom { q, mount(el, report(right,msg)) -> {reveal()} }
   ===================================================================== */
let activePractice = null;
document.addEventListener('keydown', e => {
  if (!activePractice) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); activePractice.next(); }
  else if (/^[1-9]$/.test(e.key)) { activePractice.key(+e.key - 1); }
  else if (e.key === 'Enter') { if (activePractice.enter()) e.preventDefault(); }
});

/* textarea used by 'sql' parts (practice and exam) */
function sqlBox(ans, part) {
  const ta = h(`<textarea class="sqlin" spellcheck="false" autocomplete="off" rows="${part.rows || 6}" placeholder="${esc(part.placeholder || 'Type your SQL here')}"></textarea>`);
  if (part.pre) ta.value = part.pre;
  ans.append(ta);
  ta.addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = p + 2; } });
  return ta;
}
function fmtTime(ms) { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

function mountPractice(root, gens, opts = {}) {
  const key = opts.key || 'p';
  root.innerHTML = '';
  const bar = h(`<div class="pbar">
      <select class="ptype" aria-label="Problem type"></select>
      <button class="btn primary pnew" title="Keyboard: N">🎲 New problem <kbd>N</kbd></button>
      <button class="btn preveal">Show answer</button>
      <span class="ptimer" title="Time on this problem">0:00</span>
      <span class="pstats"></span></div>`);
  const sel = $('.ptype', bar);
  sel.innerHTML = `<option value="*">Any type in this set (random)</option>` + gens.map((g, i) => `<option value="${i}">${esc(g.label || g.title)}</option>`).join('');
  const saved = store.get('sel:' + key, '*');
  if ([...sel.options].some(o => o.value === saved)) sel.value = saved;
  const card = h(`<div class="pcard"></div>`);
  const tips = h(`<p class="hint">Keys: <kbd>N</kbd> new problem · <kbd>1</kbd>–<kbd>9</kbd> pick/toggle an option · <kbd>Enter</kbd> check. Multiple-choice answers lock on the first click, so the timer and stats reflect real exam conditions.</p>`);
  root.append(bar, card, tips);
  let state = null;
  const timer = setInterval(() => {
    if (!document.body.contains(root)) { clearInterval(timer); return; }
    if (state && !state.finished) $('.ptimer', bar).textContent = fmtTime(Date.now() - state.t0);
  }, 500);
  function showStats(g) {
    const st = store.get('st:' + g.id, { n: 0, c: 0, t: 0 });
    $('.pstats', bar).textContent = st.n ? `This type: ${st.c}/${st.n} fully correct · avg ${st.c ? Math.round(st.t / st.c / 1000) + 's' : '—'} when correct` : 'This type: no attempts yet';
  }
  function next() {
    store.set('sel:' + key, sel.value);
    const g = sel.value === '*' ? R.pick(gens) : gens[+sel.value];
    let p;
    try { p = g.gen(); } catch (e) { console.error(e); p = { prompt: `<p class="bad">Generator error: ${esc(e.message)} — press N for another.</p>`, parts: [] }; }
    if (!p.parts) p.parts = [];
    state = { g, p, t0: Date.now(), finished: false, allRight: true, partObjs: [], revealed: false };
    card.innerHTML = '';
    if (sel.value === '*' || opts.showTag) card.append(h(`<div class="ptag">${esc((opts.tagPrefix ? opts.tagPrefix(g) : '') + g.title)}</div>`));
    const pr = h(`<div class="prompt">${p.prompt || ''}</div>`);
    card.append(pr);
    if (p.mount) p.mount(pr);
    state.partsEl = h(`<div class="parts"></div>`); card.append(state.partsEl);
    state.solEl = h(`<div class="solution" hidden></div>`); card.append(state.solEl);
    $('.ptimer', bar).textContent = '0:00';
    showStats(g);
    openPart(0);
  }
  function openPart(i) {
    const s = state;
    if (i >= s.p.parts.length) return finish();
    const po = renderPart(s.p.parts[i], i, s.p.parts.length, right => {
      if (state !== s) return;
      if (!right) s.allRight = false;
      openPart(i + 1);
    });
    s.partObjs.push(po); s.partsEl.append(po.el);
    if (s.revealed) po.reveal();
    else if (po.focus && i > 0) po.focus();
  }
  function finish() {
    const s = state; if (s.finished) return; s.finished = true;
    const ms = Date.now() - s.t0;
    const st = store.get('st:' + s.g.id, { n: 0, c: 0, t: 0 });
    st.n++; if (s.allRight && !s.revealed) { st.c++; st.t += ms; }
    store.set('st:' + s.g.id, st);
    showStats(s.g);
    const verdict = s.revealed ? `<div class="verdict meh">Answer shown. Read the solution, then press N for a fresh one.</div>`
      : s.allRight ? `<div class="verdict good">✓ All correct in ${fmtTime(ms)}</div>`
        : `<div class="verdict meh">Finished in ${fmtTime(ms)}, with some misses. Read the solution below.</div>`;
    s.solEl.innerHTML = verdict + (s.p.solution ? `<h4>Solution</h4><div>${s.p.solution}</div>` : '');
    s.solEl.hidden = false;
  }
  $('.pnew', bar).onclick = next;
  sel.onchange = next;
  $('.preveal', bar).onclick = () => {
    const s = state; if (!s || s.finished) return;
    s.revealed = true; s.allRight = false;
    const cur = s.partObjs[s.partObjs.length - 1];
    if (cur) cur.reveal(); else finish();
  };
  activePractice = {
    next,
    key(k) { const s = state; if (!s || s.finished) return; const cur = s.partObjs[s.partObjs.length - 1]; cur && cur.key && cur.key(k); },
    enter() { const s = state; if (!s) return false; if (s.finished) { next(); return true; } const cur = s.partObjs[s.partObjs.length - 1]; if (cur && cur.enter) { cur.enter(); return true; } return false; },
  };
  next();
}

function renderPart(part, i, total, done) {
  const el = h(`<div class="part"><div class="q">${total > 1 ? `<span class="pnum">${i + 1}</span>` : ''}${part.q || ''}</div><div class="ans"></div><div class="fb"></div></div>`);
  const ans = $('.ans', el), fb = $('.fb', el);
  let finished = false;
  const end = right => {
    if (finished) return; finished = true; el.classList.add('done');
    if (part.explain) fb.insertAdjacentHTML('beforeend', `<div class="explain">${part.explain}</div>`);
    done(right);
  };
  const obj = { el, reveal() { end(false); } };
  const type = part.type || 'mc';
  if (type === 'mc') {
    ans.classList.add('opts'); if (part.inline || part.options.every(o => String(o).length < 14)) ans.classList.add('inline');
    part.options.forEach((o, k) => {
      const b = h(`<button class="opt"><span class="key">${k + 1}</span><span>${o}</span></button>`);
      b.onclick = () => {
        if (finished) return;
        const right = k === part.answer;
        b.classList.add(right ? 'right' : 'wrong');
        if (!right) { ans.children[part.answer].classList.add('right'); fb.innerHTML = `<span class="bad">✗ Not quite.</span> The correct answer is highlighted.`; }
        else fb.innerHTML = `<span class="good">✓ Correct</span>`;
        end(right);
      };
      ans.append(b);
    });
    obj.reveal = () => { if (finished) return; ans.children[part.answer].classList.add('right'); end(false); };
    obj.key = k => { const b = ans.children[k]; b && b.click(); };
  } else if (type === 'multi') {
    ans.classList.add('opts'); if (part.inline) ans.classList.add('inline');
    const chosen = new Set();
    part.options.forEach((o, k) => {
      const b = h(`<button class="opt"><span class="key">${k + 1}</span><span>${o}</span></button>`);
      b.onclick = () => { if (finished) return; b.classList.toggle('sel'); chosen.has(k) ? chosen.delete(k) : chosen.add(k); };
      ans.append(b);
    });
    const btn = h(`<button class="btn primary check">Check selection <kbd>Enter</kbd></button>`);
    el.insertBefore(btn, fb);
    const target = new Set(part.answer);
    const grade = reveal => {
      if (finished) return;
      [...ans.children].forEach((b, k) => {
        const should = target.has(k), did = chosen.has(k);
        b.classList.remove('sel');
        if (should && (did || reveal)) b.classList.add('right');
        else if (should) b.classList.add('missed');
        else if (did) b.classList.add('wrong');
      });
      const right = !reveal && target.size === chosen.size && [...target].every(k => chosen.has(k));
      btn.remove();
      fb.innerHTML = reveal ? '' : right ? `<span class="good">✓ Correct</span>` : `<span class="bad">✗ Not quite.</span> Green = should be selected (dashed = you missed it), red = shouldn't be.`;
      end(right);
    };
    btn.onclick = () => grade(false);
    obj.reveal = () => grade(true);
    obj.key = k => { const b = ans.children[k]; b && b.click(); };
    obj.enter = () => grade(false);
  } else if (type === 'fields') {
    ans.classList.add('fields'); if (part.layout === 'col') ans.classList.add('col');
    const inputs = part.fields.map(f => {
      const wrap = h(`<label class="field"><span class="flabel">${f.label}</span><input type="text" autocomplete="off" spellcheck="false" style="width:${(f.w || 5) + 2}ch"></label>`);
      ans.append(wrap);
      const inp = $('input', wrap);
      if (f.pre != null) { inp.value = f.pre; inp.readOnly = true; wrap.classList.add('given'); }
      return inp;
    });
    const btn = h(`<button class="btn primary check">Check <kbd>Enter</kbd></button>`);
    el.insertBefore(btn, fb);
    let wrongs = 0;
    const grade = () => {
      if (finished) return;
      let all = true;
      part.fields.forEach((f, k) => {
        if (f.pre != null) return;
        const ok = f.check(inputs[k].value);
        inputs[k].classList.toggle('ok', ok); inputs[k].classList.toggle('no', !ok);
        if (!ok) all = false;
      });
      if (all) {
        fb.innerHTML = wrongs ? `<span class="good">✓ Correct</span> <span class="muted">(after ${wrongs} wrong ${wrongs > 1 ? 'tries' : 'try'})</span>` : `<span class="good">✓ Correct</span>`;
        btn.remove(); inputs.forEach(x => x.readOnly = true); end(wrongs === 0);
      } else {
        wrongs++;
        fb.innerHTML = `<span class="bad">✗ The red fields are wrong.</span> Fix them and check again, or press “Show answer”.` + (part.format ? ` <span class="muted">Format: ${part.format}</span>` : '');
      }
    };
    btn.onclick = grade;
    inputs.forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); grade(); } }));
    obj.reveal = () => {
      if (finished) return;
      part.fields.forEach((f, k) => { if (f.pre != null) return; if (!f.check(inputs[k].value)) { inputs[k].value = f.answer; inputs[k].classList.remove('no'); inputs[k].classList.add('rev'); } else inputs[k].classList.add('ok'); inputs[k].readOnly = true; });
      btn.remove(); fb.innerHTML = `<span class="muted">Answers filled in (orange).</span>`; end(false);
    };
    obj.focus = () => { const f = inputs.find(x => !x.readOnly); f && f.focus({ preventScroll: true }); };
    obj.enter = grade;
    if (part.format) ans.insertAdjacentHTML('afterend', `<div class="hint">Format: ${part.format}</div>`);
  } else if (type === 'sql') {
    /* write-a-query part: { q, answer: reference SQL, check(text) -> {ok, msg}, run?(text) -> html } */
    const ta = sqlBox(ans, part);
    const runOut = h(`<div class="sqlout"></div>`);
    const btns = h(`<div class="controls"><button class="btn primary check">Check <kbd>Ctrl</kbd>+<kbd>Enter</kbd></button>${part.run ? '<button class="btn runb">▶ Run (not graded)</button>' : ''}</div>`);
    el.insertBefore(btns, fb); el.insertBefore(runOut, fb);
    let wrongs = 0;
    const grade = () => {
      if (finished) return;
      let r; try { r = part.check(ta.value); } catch (e) { r = { ok: false, msg: esc(e.message) }; }
      if (r.ok) { ta.classList.add('ok'); ta.readOnly = true; btns.remove(); fb.innerHTML = (wrongs ? `<span class="good">✓ Correct</span> <span class="muted">(after ${wrongs} wrong ${wrongs > 1 ? 'tries' : 'try'})</span>` : `<span class="good">✓ Correct</span>`) + (r.msg ? ` <span class="muted">${r.msg}</span>` : ''); end(wrongs === 0); }
      else { wrongs++; ta.classList.add('no'); fb.innerHTML = `<span class="bad">✗ Not yet.</span> ${r.msg || ''} <span class="muted">Fix it and check again, or press “Show answer”.</span>`; }
    };
    $('.check', btns).onclick = grade;
    if (part.run) $('.runb', btns).onclick = () => { runOut.innerHTML = part.run(ta.value); };
    ta.addEventListener('input', () => ta.classList.remove('no'));
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); grade(); } });
    obj.reveal = () => {
      if (finished) return;
      fb.innerHTML = `<div class="muted">Reference answer (one of many correct ways):</div>${code(esc(part.answer))}` + (part.run ? part.run(part.answer) : '');
      ta.readOnly = true; btns.remove(); end(false);
    };
    obj.focus = () => ta.focus({ preventScroll: true });
    obj.enter = grade;
  } else if (type === 'custom') {
    const api = part.mount(ans, (right, msg) => {
      if (finished) return;
      fb.innerHTML = right ? `<span class="good">✓ ${msg || 'Correct'}</span>` : `<span class="bad">✗</span> ${msg || ''}`;
      end(right);
    }) || {};
    obj.reveal = () => { if (finished) return; api.reveal && api.reveal(); end(false); };
    obj.key = api.key; obj.enter = api.enter;
  }
  return obj;
}

/* =====================================================================
   SHELL / ROUTER
   ===================================================================== */
const EXTRA_PAGES = {};
function renderNav() {
  const nav = $('#nav');
  const cur = (location.hash.match(/^#([\w-]+)/) || [])[1] || 'home';
  nav.innerHTML = `<div class="brand">Database Design Study Lab<small>CSCI 340 · PostgreSQL</small></div>
   <button id="navtoggle" class="btn sm">Menu</button>
   <div class="list">
   <a class="item ${cur === 'home' ? 'active' : ''}" href="#home"><span class="n">⌂</span>Home &amp; progress</a>
   <a class="item ${cur === 'mixed' ? 'active' : ''}" href="#mixed"><span class="n">⚡</span>Timed exam drill</a>
   <a class="item ${cur === 'sandbox' ? 'active' : ''}" href="#sandbox"><span class="n">▶</span>SQL sandbox</a>
   <div class="sep">Exam 1 (midterm)</div>
   ${UNITS.filter(u => u.exam === 1).map(u => `<a class="item ${cur === u.id ? 'active' : ''}" href="#${u.id}"><span class="n">${u.num}</span>${u.title}</a>`).join('')}
   <div class="sep">Exam 2</div>
   ${UNITS.filter(u => u.exam === 2).map(u => `<a class="item ${cur === u.id ? 'active' : ''}" href="#${u.id}"><span class="n">${u.num}</span>${u.title}</a>`).join('')}
   <div class="foot"><button class="btn sm" id="themebtn">Toggle theme</button></div></div>`;
  $('#navtoggle').onclick = () => nav.classList.toggle('open');
  $('#themebtn').onclick = () => {
    const rootEl = document.documentElement;
    const dark = rootEl.dataset.theme ? rootEl.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    rootEl.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', rootEl.dataset.theme);
  };
}
function route() {
  const m = location.hash.match(/^#([\w-]+)(?:\/(\w+))?/);
  const id = m ? m[1] : 'home';
  renderNav();
  $('#nav').classList.remove('open');
  activePractice = null;
  const main = $('#main'); main.innerHTML = '';
  window.scrollTo(0, 0);
  if (EXTRA_PAGES[id]) return EXTRA_PAGES[id](main);
  const u = UNITS.find(x => x.id === id);
  if (!u) return EXTRA_PAGES.home(main);
  const tab = (m && m[2]) || store.get('tab:' + u.id, 'learn');
  main.append(h(`<div><h1>${u.num} · ${u.title}</h1><div class="unit-sub">${u.sub || ''}</div></div>`));
  const tabs = h(`<div class="tabs"><button data-t="learn">📘 Learn</button><button data-t="explore">🔬 Explore</button><button data-t="practice">🎯 Practice (${u.practice.length} types)</button></div>`);
  main.append(tabs);
  const body = h(`<div></div>`); main.append(body);
  const show = t => {
    store.set('tab:' + u.id, t);
    $$('button', tabs).forEach(b => b.classList.toggle('active', b.dataset.t === t));
    activePractice = null; body.innerHTML = '';
    if (t === 'learn') { body.append(h(`<div class="learn">${u.learn}</div>`)); }
    else if (t === 'explore') {
      (u.explore || []).forEach(w => {
        const c = h(`<div class="card"><h3>${w.title}</h3>${w.desc ? `<div class="desc">${w.desc}</div>` : ''}<div class="wbody"></div></div>`);
        body.append(c);
        try { w.mount($('.wbody', c)); } catch (e) { console.error(e); $('.wbody', c).innerHTML = `<p class="bad">Widget error: ${esc(e.message)}</p>`; }
      });
    } else mountPractice(body, u.practice, { key: u.id });
  };
  $$('button', tabs).forEach(b => b.onclick = () => show(b.dataset.t));
  show(['learn', 'explore', 'practice'].includes(tab) ? tab : 'learn');
}

EXTRA_PAGES.home = main => {
  const total = UNITS.reduce((a, u) => a + u.practice.length, 0);
  const card = u => { const s = statFor(u); return `<a class="unitcard" href="#${u.id}"><div class="t">${u.num}. ${u.title}</div><div class="s">${u.sub || ''}</div><div class="s" style="margin-top:6px">${s.n ? `${s.c}/${s.n} problems fully correct` : 'Not practiced yet'}</div></a>`; };
  const statFor = u => u.practice.reduce((a, g) => { const s = store.get('st:' + g.id, { n: 0, c: 0, t: 0 }); a.n += s.n; a.c += s.c; return a; }, { n: 0, c: 0 });
  main.innerHTML = `<h1>Database Design Study Lab</h1>
   <p>CSCI 340 practice built from the midterm and Exam 2 study guides, the activities and the assignments. Every unit has three tabs:</p>
   <ul><li><b>📘 Learn</b>: what the exam asks, the fastest correct method, and the traps the study guides warn about.</li>
   <li><b>🔬 Explore</b>: interactive widgets: step through a GROUP BY, watch a window frame slide, toggle ER arrows and see the tables change.</li>
   <li><b>🎯 Practice</b>: randomized, auto-checked problems in the exam's formats. Press <kbd>N</kbd> for a new one, so there's no limit. A timer and per-type stats track your speed.</li></ul>
   <div class="box"><b>Write real SQL.</b> Problems marked <i>Write SQL</i> run your query in a built-in PostgreSQL-style evaluator and compare its result with the reference on the shown data <i>and</i> on hidden variations of it, so any correct query is accepted and a query that only fits the sample is not. The <a href="#sandbox">SQL sandbox</a> lets you run anything against the course-style example databases. The evaluator follows PostgreSQL rules (NULL handling, GROUP BY checks, NULLS LAST in ascending order, default window frames, constraint errors); its answers were checked against PostgreSQL 18.</div>
   <p class="muted">${UNITS.length} units · ${total} practice problem types · progress is saved in this browser only.</p>
   <h2>Exam 1 (midterm)</h2><div class="statgrid">${UNITS.filter(u => u.exam === 1).map(card).join('')}</div>
   <h2>Exam 2</h2><div class="statgrid">${UNITS.filter(u => u.exam === 2).map(card).join('')}</div>
   <h2>Suggested study loop</h2>
   <ol><li>Skim <b>Learn</b> for the unit, especially the “What gets asked” box and the traps.</li><li>Play with <b>Explore</b> until you can predict what a change will do before you make it.</li><li>Do <b>Practice</b> on one problem type until you get it right quickly, then switch to “Any type”.</li><li>Finish with the <a href="#mixed">Timed exam drill</a>: Exam 1 is units 1–5 and Exam 2 is units 6–10 (each real exam is 50 minutes, 60 points). No feedback until the end.</li></ol>
   <p><button class="btn sm" id="resetstats">Reset all saved stats</button></p>`;
  $('#resetstats').onclick = () => { if (confirm('Erase all practice stats saved in this browser?')) { try { Object.keys(localStorage).filter(k => k.startsWith('db340:st:')).forEach(k => localStorage.removeItem(k)); } catch (e) { } route(); } };
};

/* ---------- timed exam: parts give NO feedback until the whole exam is graded ---------- */
function renderExamPart(part, i, total, onLock) {
  const el = h(`<div class="part"><div class="q">${total > 1 ? `<span class="pnum">${i + 1}</span>` : ''}${part.q || ''}</div><div class="ans"></div><div class="fb"></div></div>`);
  const ans = $('.ans', el), fb = $('.fb', el);
  const obj = { el, locked: false };
  const lock = () => { if (obj.locked) return; obj.locked = true; el.classList.add('done'); obj.btn && obj.btn.remove(); fb.innerHTML = '<span class="muted">Answer recorded.</span>'; onLock(); };
  const type = part.type || 'mc';
  const addBtn = label => { obj.btn = h(`<button class="btn primary check">${label} <kbd>Enter</kbd></button>`); el.insertBefore(obj.btn, fb); obj.btn.onclick = lock; obj.enter = lock; };
  if (type === 'mc' || type === 'multi') {
    ans.classList.add('opts'); if (part.inline || (type === 'mc' && part.options.every(o => String(o).length < 14))) ans.classList.add('inline');
    const chosen = new Set();
    part.options.forEach((o, k) => {
      const b = h(`<button class="opt"><span class="key">${k + 1}</span><span>${o}</span></button>`);
      b.onclick = () => {
        if (obj.locked) return;
        if (type === 'mc') { chosen.clear(); chosen.add(k); [...ans.children].forEach(x => x.classList.toggle('sel', x === b)); lock(); }
        else { b.classList.toggle('sel'); chosen.has(k) ? chosen.delete(k) : chosen.add(k); }
      };
      ans.append(b);
    });
    if (type === 'multi') addBtn('Lock in selection');
    obj.key = k => { const b = ans.children[k]; b && b.click(); };
    const target = new Set(type === 'mc' ? [part.answer] : part.answer);
    obj.grade = () => target.size === chosen.size && [...target].every(k => chosen.has(k));
    obj.show = right => {
      [...ans.children].forEach((b, k) => {
        const should = target.has(k), did = chosen.has(k); b.classList.remove('sel');
        if (should && did) b.classList.add('right'); else if (should) b.classList.add('missed'); else if (did) b.classList.add('wrong');
      });
      fb.innerHTML = right ? '<span class="good">✓ Correct</span>' : !chosen.size ? '<span class="bad">✗ Not answered.</span> Correct answer outlined in green.' : `<span class="bad">✗ Wrong.</span> ${type === 'mc' ? 'Correct answer outlined in green.' : 'Green = should be selected (dashed = you missed it), red = shouldn’t be.'}`;
    };
  } else if (type === 'fields') {
    ans.classList.add('fields'); if (part.layout === 'col') ans.classList.add('col');
    const inputs = part.fields.map(f => {
      const wrap = h(`<label class="field"><span class="flabel">${f.label}</span><input type="text" autocomplete="off" spellcheck="false" style="width:${(f.w || 5) + 2}ch"></label>`);
      ans.append(wrap); const inp = $('input', wrap);
      if (f.pre != null) { inp.value = f.pre; inp.readOnly = true; wrap.classList.add('given'); }
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); lock(); } });
      return inp;
    });
    if (part.format) ans.insertAdjacentHTML('afterend', `<div class="hint">Format: ${part.format}</div>`);
    addBtn('Lock in');
    obj.focus = () => { const f = inputs.find(x => !x.readOnly); f && f.focus({ preventScroll: true }); };
    const results = () => part.fields.map((f, k) => f.pre != null || f.check(inputs[k].value));
    obj.grade = () => results().every(Boolean);
    obj.show = right => {
      const res = results(); inputs.forEach((x, k) => { x.readOnly = true; if (part.fields[k].pre == null) x.classList.add(res[k] ? 'ok' : 'no'); });
      const wrong = part.fields.filter((f, k) => !res[k]);
      fb.innerHTML = right ? '<span class="good">✓ Correct</span>' : `<span class="bad">✗ Wrong.</span> Correct: ${wrong.map(f => `${f.label ? `<b>${f.label}</b> = ` : ''}<code>${esc(f.answer)}</code>`).join(', ')}`;
    };
  }
  if (type === 'sql') {
    const ta = sqlBox(ans, part);
    addBtn('Lock in');
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); lock(); } });
    obj.focus = () => ta.focus({ preventScroll: true });
    let res = null;
    const result = () => { if (!res) { try { res = part.check(ta.value); } catch (e) { res = { ok: false, msg: esc(e.message) }; } } return res; };
    obj.grade = () => result().ok;
    obj.show = right => { ta.readOnly = true; ta.classList.add(right ? 'ok' : 'no'); fb.innerHTML = right ? '<span class="good">✓ Correct</span>' : `<span class="bad">✗ Wrong.</span> ${ta.value.trim() ? result().msg || '' : 'Not answered.'}<div class="muted">Reference answer:</div>${code(esc(part.answer))}`; };
  }
  obj.lockNow = () => { if (!obj.locked) { obj.locked = true; obj.btn && obj.btn.remove(); } };
  obj.finalize = () => { obj.lockNow(); const r = obj.grade(); obj.show(r); if (part.explain) fb.insertAdjacentHTML('beforeend', `<div class="explain">${part.explain}</div>`); return r; };
  return obj;
}

EXTRA_PAGES.mixed = main => {
  const cfg = store.get('examcfg', { n: 20, min: 25 });
  main.innerHTML = `<h1>⚡ Timed exam drill</h1><p class="unit-sub">A mock exam: problems drawn at random from the units you check, with a countdown. No feedback until you finish all problems or time runs out. Then you get your score and a full review.</p>
    <div id="examsetup"><div class="controls"><button class="btn sm" data-set="1">Exam 1 (units 1–5)</button><button class="btn sm" data-set="2">Exam 2 (units 6–10)</button><button class="btn sm" data-set="all">Everything</button></div>
    <div class="checks">${UNITS.map(u => `<label class="inline"><input type="checkbox" value="${u.id}"> ${u.num}. ${u.title}</label>`).join('')}</div>
    <div class="controls"><label>Problems <input type="number" class="en" min="1" max="100" value="${cfg.n}" style="width:6ch"></label><label>Minutes <input type="number" class="em" min="1" max="300" value="${cfg.min}" style="width:6ch"></label><button class="btn primary estart">Start exam</button></div>
    <p class="hint">Default: 20 problems in 25 minutes. In the exam, Write SQL problems have no Run button (like paper) and are graded when you finish.</p></div><div id="exambody"></div>`;
  const saved = store.get('mixunits', UNITS.filter(u => u.exam === 2).map(u => u.id));
  $$('.checks input', main).forEach(c => c.checked = saved.includes(c.value));
  $$('[data-set]', main).forEach(b => b.onclick = () => { const s = b.dataset.set; $$('.checks input', main).forEach(c => { const u = UNITS.find(x => x.id === c.value); c.checked = s === 'all' || String(u.exam) === s; }); });
  $('.estart', main).onclick = () => {
    const ids = $$('.checks input', main).filter(c => c.checked).map(c => c.value);
    const n = Math.max(1, Math.min(100, parseInt($('.en', main).value) || 20)), min = Math.max(1, Math.min(300, parseFloat($('.em', main).value) || 20));
    store.set('mixunits', ids); store.set('examcfg', { n, min });
    const gens = UNITS.filter(u => ids.includes(u.id)).flatMap(u => u.practice.filter(g => !g.noMix));
    if (!gens.length) { $('#exambody', main).innerHTML = '<p class="bad">Check at least one unit.</p>'; return; }
    runExam($('#exambody', main), gens, n, min);
  };
  function runExam(body, gens, n, min) {
    $('#examsetup', main).hidden = true;
    // pick problem types with as much variety as possible: cycle through shuffled types
    const skip = new Set(); let pool = [];
    const problems = [];
    for (let guard = 0; problems.length < n && guard < n * 40; guard++) {
      if (!pool.length) pool = R.shuffle(gens.filter(g => !skip.has(g.id)));
      if (!pool.length) break;
      const g = pool.pop(); let p;
      try { p = g.gen(); } catch (e) { console.error(e); continue; }
      if (!p.parts || !p.parts.length || p.parts.some(x => (x.type || 'mc') === 'custom')) { skip.add(g.id); continue; }
      problems.push({ g, p });
    }
    if (!problems.length) { $('#examsetup', main).hidden = false; body.innerHTML = '<p class="bad">The checked units only have interactive drills. Check another unit.</p>'; return; }
    n = problems.length;
    problems.forEach(P => P.parts = []); // navigator may render before every card is built
    const deadline = Date.now() + min * 60000, t0 = Date.now();
    body.innerHTML = '';
    const bar = h(`<div class="pbar exambar"><span class="ptimer etimer" title="Time left">${fmtTime(min * 60000)}</span><span class="eprog muted"></span><button class="btn sm eprev">← Prev</button><button class="btn sm enext">Next →</button><button class="btn sm primary efinish">Finish & grade</button></div>`);
    const navEl = h(`<div class="examnav"></div>`);
    const cards = h(`<div></div>`);
    body.append(bar, navEl, cards);
    let cur = 0, done = false;
    const answered = P => P.parts.length === P.p.parts.length && P.parts.every(x => x.locked);
    problems.forEach((P, idx) => {
      const card = h(`<div class="pcard" hidden><div class="ptag">Problem ${idx + 1} of ${n} · Unit ${P.g.unit.num} · ${esc(P.g.title)}</div></div>`);
      const pr = h(`<div class="prompt">${P.p.prompt || ''}</div>`); card.append(pr);
      if (P.p.mount) { try { P.p.mount(pr); } catch (e) { console.error(e); } }
      const partsEl = h(`<div class="parts"></div>`); card.append(partsEl);
      P.card = card; P.parts = []; P.solEl = h(`<div class="solution" hidden></div>`); card.append(P.solEl);
      const open = i => {
        if (i >= P.p.parts.length) { refreshNav(); if (!done && idx === cur) autoAdvance(); return; }
        const po = renderExamPart(P.p.parts[i], i, P.p.parts.length, () => open(i + 1));
        P.parts.push(po); partsEl.append(po.el);
        if (idx === cur && i > 0 && po.focus) po.focus();
        refreshNav();
      };
      cards.append(card); open(0);
    });
    function refreshNav() {
      if (done) return;
      navEl.innerHTML = problems.map((P, i) => `<button class="enav ${answered(P) ? 'ans' : P.parts.some(x => x.locked) ? 'part' : ''} ${i === cur ? 'cur' : ''}" data-i="${i}">${i + 1}</button>`).join('');
      $$('.enav', navEl).forEach(b => b.onclick = () => show(+b.dataset.i));
      $('.eprog', bar).textContent = `${problems.filter(answered).length}/${n} answered`;
    }
    function show(i) {
      cur = Math.max(0, Math.min(n - 1, i));
      problems.forEach((P, k) => P.card.hidden = k !== cur);
      refreshNav();
      const P = problems[cur], open = P.parts[P.parts.length - 1]; if (open && !open.locked && open.focus) open.focus();
    }
    function autoAdvance() {
      if (problems.every(answered)) { $('.efinish', bar).classList.add('pulse'); return; }
      // jump to the next unanswered problem after a short pause so the click registers visually
      setTimeout(() => { if (done) return; for (let k = 1; k <= n; k++) { const j = (cur + k) % n; if (!answered(problems[j])) { show(j); return; } } }, 250);
    }
    $('.eprev', bar).onclick = () => show(cur - 1);
    $('.enext', bar).onclick = () => show(cur + 1);
    $('.efinish', bar).onclick = () => {
      const left = problems.filter(P => !answered(P)).length;
      if (left && !confirm(`${left} problem${left > 1 ? 's are' : ' is'} not fully answered. Finish and grade anyway?`)) return;
      grade(false);
    };
    const timer = setInterval(() => {
      if (!document.body.contains(body) || done) { clearInterval(timer); return; }
      const ms = deadline - Date.now();
      $('.etimer', bar).textContent = fmtTime(Math.max(0, ms));
      $('.etimer', bar).classList.toggle('low', ms < 60000);
      if (ms <= 0) grade(true);
    }, 250);
    activePractice = {
      next() { },
      key(k) { if (done) return; const P = problems[cur], po = P.parts[P.parts.length - 1]; po && !po.locked && po.key && po.key(k); },
      enter() { if (done) return false; const P = problems[cur], po = P.parts[P.parts.length - 1]; if (po && !po.locked && po.enter) { po.enter(); return true; } show(cur + 1); return true; },
    };
    function grade(timeUp) {
      if (done) return; done = true; clearInterval(timer); activePractice = null;
      const used = Math.min(Date.now() - t0, min * 60000);
      let partsRight = 0, partsTotal = 0;
      problems.forEach(P => {
        const res = P.parts.map(po => po.finalize());
        // parts never reached (earlier part not locked) count as wrong
        P.right = res.filter(Boolean).length; P.total = P.p.parts.length; P.full = P.right === P.total;
        partsRight += P.right; partsTotal += P.total;
        if (P.parts.length < P.total) P.parts[P.parts.length - 1].el.insertAdjacentHTML('afterend', `<p class="bad small">${P.total - P.parts.length} later part${P.total - P.parts.length > 1 ? 's were' : ' was'} never reached.</p>`);
        P.solEl.innerHTML = (P.full ? '<div class="verdict good">✓ Fully correct</div>' : `<div class="verdict meh">${P.right}/${P.total} parts correct</div>`) + (P.p.solution ? `<h4>Solution</h4><div>${P.p.solution}</div>` : '');
        P.solEl.hidden = false; P.card.hidden = false;
        const st = store.get('st:' + P.g.id, { n: 0, c: 0, t: 0 }); st.n++; if (P.full) st.c++; store.set('st:' + P.g.id, st);
      });
      const full = problems.filter(P => P.full).length, pct = Math.round(100 * partsRight / partsTotal);
      bar.remove(); navEl.remove();
      const byUnit = {}; problems.forEach(P => { const u = P.g.unit; (byUnit[u.num] = byUnit[u.num] || { u, r: 0, t: 0 }); byUnit[u.num].r += P.right; byUnit[u.num].t += P.total; });
      const sum = h(`<div class="card examsum">
        <h2 style="margin-top:0">${timeUp ? '⏰ Time’s up!' : 'Exam finished'}</h2>
        <div class="bigscore">${pct}%</div>
        <p><b>${partsRight}/${partsTotal}</b> parts correct · <b>${full}/${n}</b> problems fully correct · time used ${fmtTime(used)} of ${fmtTime(min * 60000)}</p>
        <h3>By unit</h3><table class="tbl"><tr><th>Unit</th><th>Parts correct</th></tr>${Object.values(byUnit).sort((a, b) => a.u.num - b.u.num).map(x => `<tr><td>${x.u.num}. ${x.u.title}</td><td class="${x.r === x.t ? 'good' : x.r / x.t < 0.6 ? 'bad' : ''}">${x.r}/${x.t}</td></tr>`).join('')}</table>
        <h3>Problems</h3><table class="tbl"><tr><th>#</th><th>Topic</th><th>Result</th></tr>${problems.map((P, i) => `<tr><td><a href="javascript:void 0" data-j="${i}">${i + 1}</a></td><td>Unit ${P.g.unit.num} · ${esc(P.g.title)}</td><td class="${P.full ? 'good' : 'bad'}">${P.full ? '✓' : '✗'} ${P.right}/${P.total}</td></tr>`).join('')}</table>
        <div class="controls"><button class="btn primary eagain">New exam</button><label class="inline"><input type="checkbox" class="ewrong"> Show only problems I missed</label></div>
        <p class="hint">Every problem is reviewed below with your answers marked and the solution shown.</p></div>`);
      body.prepend(sum);
      $$('[data-j]', sum).forEach(a => a.onclick = () => { const P = problems[+a.dataset.j]; P.card.hidden = false; P.card.scrollIntoView({ behavior: 'smooth' }); });
      $('.ewrong', sum).onchange = e => problems.forEach(P => P.card.hidden = e.target.checked && P.full);
      $('.eagain', sum).onclick = () => { body.innerHTML = ''; $('#examsetup', main).hidden = false; window.scrollTo(0, 0); };
      window.scrollTo(0, 0);
    }
    show(0);
  }
};

function boot() {
  const th = store.get('theme', null); if (th) document.documentElement.dataset.theme = th;
  UNITS.sort((a, b) => a.num - b.num);
  window.addEventListener('hashchange', route);
  route();
}

/* small widget helpers */
function slider(label, min, max, val, step = 1) {
  return `<label class="inline">${label} <input type="range" min="${min}" max="${max}" step="${step}" value="${val}"> <b class="sv">${val}</b></label>`;
}
function bindSlider(wrapLabel, cb) {
  const inp = $('input', wrapLabel), out = $('.sv', wrapLabel);
  inp.oninput = () => { out.textContent = inp.value; cb(+inp.value); };
  return inp;
}
