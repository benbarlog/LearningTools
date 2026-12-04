/* UNIT 4 — std::string, arrays & std::vector */
(() => {
  const WORDS = ['programming', 'compiler', 'reference', 'container', 'algorithm', 'iterator', 'template', 'debugger', 'variable', 'function'];
  /* ---------- libstdc++ vector capacity model ---------- */
  function vecOps() {
    const ops = []; let size = 0, cap = 0, reallocs = 0; const log = [];
    const start = R.pick(['empty', 'n', 'list']);
    let decl;
    if (start === 'empty') decl = 'std::vector<int> v;';
    else if (start === 'n') { const n = R.int(1, 4); size = cap = n; decl = `std::vector<int> v(${n});`; }
    else { const n = R.int(2, 4); size = cap = n; decl = `std::vector<int> v = {${Array.from({ length: n }, () => R.int(1, 9)).join(', ')}};`; }
    log.push(`<code>${esc(decl)}</code>: size ${size}, capacity ${cap}.`);
    const nops = R.int(4, 7);
    for (let k = 0; k < nops; k++) {
      const op = R.pick(['push', 'push', 'push', 'push', 'reserve', 'clear', 'resize', 'pop', 'shrink']);
      if (op === 'push') {
        const m = R.int(1, 3);
        for (let j = 0; j < m; j++) { if (size === cap) { const nc = size + Math.max(size, 1); log.push(`push_back: full (size = capacity = ${cap}), so allocate a new block of ${nc}, move the elements, free the old one. <b>Reallocation.</b>`); cap = nc; reallocs++; } else log.push(`push_back: there is room (capacity ${cap}).`); size++; }
        ops.push(m === 1 ? `v.push_back(${R.int(1, 9)});` : `for (int i = 0; i < ${m}; i++) v.push_back(i);`);
      } else if (op === 'reserve') {
        const n = R.int(2, 12); ops.push(`v.reserve(${n});`);
        if (n > cap) { log.push(`reserve(${n}): ${n} &gt; capacity ${cap}, so allocate exactly ${n}. <b>Reallocation.</b> Size is unchanged.`); cap = n; reallocs++; } else log.push(`reserve(${n}): capacity ${cap} is already enough, nothing happens (reserve never shrinks).`);
      } else if (op === 'clear') { if (!size) { k--; continue; } ops.push('v.clear();'); log.push(`clear(): size becomes 0 but the capacity stays ${cap} (the memory is kept for reuse).`); size = 0; }
      else if (op === 'pop') { if (!size) { k--; continue; } ops.push('v.pop_back();'); size--; log.push(`pop_back(): size ${size + 1} → ${size}; capacity unchanged.`); }
      else if (op === 'shrink') { if (cap === size || size === 0) { k--; continue; } ops.push('v.shrink_to_fit();'); log.push(`shrink_to_fit(): capacity ${cap} → ${size} (libstdc++ reallocates to fit exactly). <b>Reallocation.</b>`); cap = size; reallocs++; }
      else {
        const n = R.int(0, 12); ops.push(`v.resize(${n});`);
        if (n > cap) { const nc = size + Math.max(size, n - size); log.push(`resize(${n}): more than capacity ${cap}, so grow to max(2 × size, ${n}) = ${nc}. <b>Reallocation.</b> New elements are 0.`); cap = nc; reallocs++; }
        else log.push(`resize(${n}): fits in capacity ${cap}; size ${size} → ${n}.`);
        size = n;
      }
    }
    return { decl, ops, size, cap, reallocs, log };
  }

  /* ---------- string/concatenation cases ---------- */
  function strCase() {
    const a = R.pick(['ab', 'hi', 'ok', 'cat']), b = R.pick(['cd', 'yo', 'xy', 'dog']);
    const C = [
      () => ({ body: `std::string s = "${a}";\ns += '!';\nstd::cout << s;`, out: a + '!', alt: a, why: `<code>+=</code> with a char appends it; strings are mutable in C++.` }),
      () => ({ body: `std::string s = "${a}" + "${b}";\nstd::cout << s;`, out: null, alt: a + b, cerr: 'invalid operands', why: `Both operands are string <b>literals</b> (type <code>const char[]</code>, i.e. C arrays), not std::string, and you can't add two arrays. Make one a std::string: <code>std::string("${a}") + "${b}"</code>, or write <code>"${a}${b}"</code>.` }),
      () => ({ body: `std::string s = std::string("${a}") + "${b}";\nstd::cout << s;`, out: a + b, alt: a, why: `std::string + const char* is defined (it concatenates).` }),
      () => ({ body: `std::string s = "${a}";\ns = s + 1;\nstd::cout << s;`, out: null, alt: a + '1', cerr: 'no match for', why: `There's no <code>std::string + int</code>. Python would raise TypeError too (at runtime); C++ rejects it at compile time. Use <code>s + std::to_string(1)</code>.` }),
      () => ({ body: `std::string s = "${a}";\ns += 65;\nstd::cout << s;`, out: a + 'A', alt: a + '65', why: `Surprise: <code>s += 65</code> compiles, because 65 converts to the char with code 65, which is 'A'. To append the digits use <code>std::to_string(65)</code>.` }),
      () => { const k = R.int(1, 2); return { body: `std::cout << "${b}" + ${k};`, out: b.slice(k), alt: b + k, why: `A string literal is a <code>const char*</code> to its first character; <code>+ ${k}</code> is <b>pointer arithmetic</b>: it points ${k} character${k > 1 ? 's' : ''} later, so cout prints "${b.slice(k)}". No conversion to text happens.` }; },
      () => ({ body: `std::string s = "${a}";\nstd::cout << s * 2;`, out: null, alt: a + a, cerr: 'no match for', why: `Python's <code>"${a}" * 2</code> repeats the string; C++ has no such operator. Use <code>std::string(2, c)</code> for chars or a loop.` }),
      () => { const k = R.int(2, 5); return { body: `std::string s(${k}, '${a[0]}');\nstd::cout << s;`, out: a[0].repeat(k), alt: `${k}${a[0]}`, why: `The (count, char) constructor repeats a character: Python's <code>'${a[0]}' * ${k}</code>.` }; },
      () => ({ body: `std::string s = "${a}";\ns[0] = 'X';\nstd::cout << s;`, out: 'X' + a.slice(1), alt: a, why: `std::string is mutable (Python's str is not; <code>s[0] = 'X'</code> raises TypeError in Python). Note the single quotes: s[0] is a <code>char</code>.` }),
      () => ({ body: `std::string s = '${a[0]}';\nstd::cout << s;`, out: null, alt: a[0], cerr: 'conversion from', why: `<code>'${a[0]}'</code> (single quotes) is a <code>char</code>, not a string, and there's no implicit conversion from char to std::string. Write <code>"${a[0]}"</code> or <code>std::string(1, '${a[0]}')</code>.` }),
      () => ({ body: `std::string s = "${a}";\nstd::cout << s.size() + s[0];`, out: String(a.length + a.charCodeAt(0)), alt: a.length + a[0], why: `s[0] is the char '${a[0]}', which is the number ${a.charCodeAt(0)} in arithmetic. ${a.length} + ${a.charCodeAt(0)} = ${a.length + a.charCodeAt(0)}.` }),
    ];
    return R.pick(C)();
  }

  /* ---------- bounds ---------- */
  function boundsCase() {
    const v = Array.from({ length: R.int(3, 5) }, () => R.int(10, 99)); const n = v.length; const i = R.int(0, n - 1);
    const init = `std::vector<int> v = {${v.join(', ')}};`;
    const C = [
      () => ({ expr: `v[${i}]`, kind: 0, val: v[i], why: `${i} is a valid index (0..${n - 1}).` }),
      () => ({ expr: `v.at(${i})`, kind: 0, val: v[i], why: `${i} is valid; <code>at</code> checks and returns the element.` }),
      () => ({ expr: `v[${n}]`, kind: 2, asan: 'heap-buffer-overflow', why: `Valid indices are 0..${n - 1}. <code>operator[]</code> does <b>no</b> bounds check, so reading v[${n}] is undefined behavior: it might print garbage, crash, or appear to work. Python would raise IndexError.` }),
      () => ({ expr: `v.at(${n + R.int(0, 2)})`, kind: 1, why: `<code>at()</code> checks the index and throws <code>std::out_of_range</code>. Uncaught, it terminates the program with "terminate called after throwing...". The closest thing to Python's IndexError.` }),
      () => ({ expr: `v[-1]`, kind: 2, asan: 'heap-buffer-overflow', why: `No negative indexing in C++. -1 is converted to size_t (18446744073709551615), and the access lands just before the vector's memory: undefined behavior. Python's <code>v[-1]</code> means the last element; in C++ write <code>v.back()</code> or <code>v[v.size() - 1]</code>.` }),
      () => ({ expr: `v.at(-1)`, kind: 1, why: `-1 becomes a huge size_t, which <code>at()</code> rejects by throwing std::out_of_range.` }),
      () => ({ expr: `v.back()`, kind: 0, val: v[n - 1], why: `back() is the last element, like Python's v[-1].` }),
    ];
    for (let t = 0; t < 20; t++) { const want = R.pick([0, 0, 1, 2, 2]); const c = R.pick(C)(); if (c.kind === want) return Object.assign(c, { init, v }); }
    return Object.assign(C[0](), { init, v });
  }

  /* ---------- explore: string box ---------- */
  const strBoxes = (s, lo, hi, cls) => `<div class="cells">${[...s].map((c, i) => `<span class="${i >= lo && i < hi ? 'hit' : ''}" style="${i >= lo && i < hi ? `background:var(--${cls})` : ''}">${esc(c)}<br><small class="muted">${i}</small></span>`).join('')}</div>`;

  defUnit({
    id: 'seq', num: 4, tier: 1, title: 'Strings, arrays & std::vector', sub: 'std::string vs str, substr vs slicing, vector size/capacity, [] vs at(), copies vs aliases',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) What do <code>substr</code> and <code>find</code> return, and which call equals a Python slice? (2) After a sequence of <code>push_back</code>/<code>reserve</code>/<code>clear</code>/<code>resize</code>, what are <b>size and capacity</b>, and how many reallocations happened? (3) <code>v(3, 7)</code> vs <code>v{3, 7}</code>: what's in the vector? (4) Out-of-range access: prints, <b>throws</b>, or <b>undefined behavior</b>? (5) Does this string expression <b>compile</b>, and what does it print? (6) <code>b = a</code>: copy or alias, in C++ vs Python?</div>
<h2>std::string vs Python str</h2>
<table><tr><th>Python</th><th>C++ (<code>#include &lt;string&gt;</code>)</th><th>Note</th></tr>
<tr><td><code>len(s)</code></td><td><code>s.size()</code></td><td>returns size_t (unsigned)</td></tr>
<tr><td><code>s[i]</code></td><td><code>s[i]</code></td><td>a <code>char</code>, not a 1-char string; no negative indices</td></tr>
<tr><td><code>s[a:b]</code></td><td><code>s.substr(a, b - a)</code></td><td>2nd argument is a <b>length</b>, not an end</td></tr>
<tr><td><code>s[a:]</code>, <code>s[-k:]</code></td><td><code>s.substr(a)</code>, <code>s.substr(s.size() - k)</code></td><td></td></tr>
<tr><td><code>s.find(t)</code> → −1 if absent</td><td><code>s.find(t)</code> → <code>std::string::npos</code></td><td>npos is the largest size_t (18446744073709551615)</td></tr>
<tr><td><code>s + t</code>, <code>s += t</code></td><td>same (at least one side must be a std::string)</td><td><code>"a" + "b"</code> doesn't compile</td></tr>
<tr><td><code>str(42)</code>, <code>int("42")</code></td><td><code>std::to_string(42)</code>, <code>std::stoi("42")</code></td><td></td></tr>
<tr><td>immutable</td><td><b>mutable</b>: <code>s[0] = 'X';</code> works</td><td></td></tr></table>
<h2>std::vector (Python list)</h2>
<table><tr><th>Python</th><th>C++ (<code>#include &lt;vector&gt;</code>)</th></tr>
<tr><td><code>v = []</code>, <code>v = [3, 7]</code>, <code>v = [0] * 5</code></td><td><code>std::vector&lt;int&gt; v;</code>, <code>v = {3, 7};</code>, <code>std::vector&lt;int&gt; v(5);</code></td></tr>
<tr><td><code>v.append(x)</code>, <code>v.pop()</code></td><td><code>v.push_back(x);</code>, <code>v.pop_back();</code> (returns nothing)</td></tr>
<tr><td><code>v[-1]</code></td><td><code>v.back()</code></td></tr>
<tr><td><code>len(v)</code></td><td><code>v.size()</code></td></tr>
<tr><td><code>b = a</code> (alias!)</td><td><code>auto b = a;</code> is a <b>full copy</b>; <code>auto&amp; b = a;</code> is an alias</td></tr></table>
<div class="box warn"><b>Parentheses vs braces:</b> <code>std::vector&lt;int&gt; v(3, 7);</code> is {7, 7, 7} (count, value). <code>std::vector&lt;int&gt; v{3, 7};</code> is {3, 7} (the elements). <code>v(3)</code> is {0, 0, 0}; <code>v{3}</code> is {3}.</div>
<h2>size vs capacity</h2>
<p>A vector owns one contiguous heap block. <b>size</b> = elements in use; <b>capacity</b> = elements the block can hold. When push_back finds size == capacity it allocates a bigger block (libstdc++ doubles: 0 → 1 → 2 → 4 → 8 ...), <b>moves</b> the elements and frees the old block. That's a <b>reallocation</b>: pointers, references and iterators into the old block now dangle (unit 6). <code>reserve(n)</code> pre-allocates exactly n (if larger); <code>clear()</code> keeps the capacity; <code>shrink_to_fit()</code> reduces capacity to size.</p>
<h2>Bounds</h2>
<table><tr><th>Access</th><th>Out of range</th></tr>
<tr><td><code>v[i]</code>, C array <code>a[i]</code></td><td><b>Undefined behavior</b>, no check (fast). AddressSanitizer catches it during testing.</td></tr>
<tr><td><code>v.at(i)</code></td><td>throws <code>std::out_of_range</code> (like IndexError)</td></tr></table>
<p>C arrays (<code>int a[5];</code>) have a fixed size and no <code>.size()</code>; prefer <code>std::vector</code> (growable) or <code>std::array&lt;int, 5&gt;</code> (fixed size, knows its size).</p>`,
    explore: [
      {
        title: 'Vector growth: size, capacity and reallocation', desc: 'Each push_back fills a spare slot (dashed). When none is left, a new, larger block is allocated and the old one is freed: watch the address change. Tick "reserve first" to see reallocations disappear.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline"><input type="checkbox" class="rsv"> <code>v.reserve(8)</code> first</label></div><div class="vst"></div>`;
          const make = () => {
            const rsv = $('.rsv', el).checked; const vals = Array.from({ length: 8 }, () => R.int(1, 99));
            const code = `std::vector<int> v;\n${rsv ? 'v.reserve(8);\n' : ''}for (int x : {${vals.join(', ')}})\n    v.push_back(x);`;
            let cap = 0, addr = 0x5a0, n = 0, rel = 0; const steps = []; const loopLine = rsv ? 4 : 3;
            const blk = (c, freed) => ({ addr: '0x' + addr.toString(16), type: `int[${cap}]`, cells: [...vals.slice(0, n), ...Array(cap - n).fill('·')], spare: cap - n, freed, note: `size ${n}, capacity ${cap}` });
            if (rsv) { cap = 8; addr += 0x40; rel++; steps.push({ line: 2, msg: 'reserve(8) allocates room for 8 ints at once. Size is still 0.', heap: [blk()] }); }
            for (let k = 0; k < 8; k++) {
              if (n === cap) {
                const old = cap ? Object.assign(blk(), { freed: true, note: 'old block, freed' }) : null;
                cap = n + Math.max(n, 1); addr += 0x40 + 8 * cap; n++; rel++;
                steps.push({ line: loopLine, msg: `push_back(${vals[k]}): size == capacity, so <b>reallocate</b>: allocate ${cap} ints at a new address, move ${n - 1} element${n - 1 === 1 ? '' : 's'}, free the old block. Reallocations so far: ${rel}.`, heap: [old, blk()].filter(Boolean) });
              } else { n++; steps.push({ line: loopLine, msg: `push_back(${vals[k]}): a spare slot is free, so just write it. No allocation.`, heap: [blk()] }); }
            }
            steps[steps.length - 1].msg += ` Done: size 8, capacity ${cap}, ${rel} allocation${rel === 1 ? '' : 's'} in total.`;
            return { code, steps };
          };
          const st = mountStepper($('.vst', el), make, (tr, k, v) => { const s = tr.steps[k - 1]; v.innerHTML = `<div class="row"><div class="grow">${codeAndNarr(tr, k)}</div><div class="grow">${memView({ frames: [{ fn: 'main', slots: [{ name: 'v', type: 'vector<int>', val: s ? `→ ${s.heap[s.heap.length - 1].addr}` : 'empty (no block)' }] }], heap: s ? s.heap : [] })}</div></div>`; }, { newLabel: 'New values' });
          $('.rsv', el).onchange = () => st.fresh();
        }
      },
      {
        title: 'b = a: Python alias vs C++ copy', desc: 'Same three lines in both languages. Python names point at one shared list. C++ "auto b = a" copies the whole vector into a separate block; "auto& b = a" makes b another name for a.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">C++ line: <select class="ak"><option value="copy">auto b = a;</option><option value="ref">auto&amp; b = a;</option></select></label></div><div class="ast"></div>`;
          const make = () => {
            const ref = $('.ak', el).value === 'ref'; const v = [R.int(1, 9), R.int(1, 9), R.int(1, 9)]; const nv = R.int(10, 99);
            const code = `std::vector<int> a = {${v.join(', ')}};\n${ref ? 'auto& b = a;' : 'auto b = a;'}\nb[0] = ${nv};\nstd::cout << a[0];`;
            const pyc = `a = [${v.join(', ')}]\nb = a\nb[0] = ${nv}\nprint(a[0])`;
            const A = v.slice(), B = v.slice();
            const S = []; const cp = x => x.slice();
            S.push({ line: 1, msg: 'Both create a list/vector of three numbers.', c: { frames: [{ fn: 'main', slots: [{ name: 'a', type: 'vector<int>', ptr: { to: 'block 1', color: 0 } }] }], heap: [{ addr: 'block 1', type: 'int[3]', cells: cp(A), color: 0 }] }, p: `a → [${A}]` });
            S.push({ line: 2, msg: ref ? 'C++ <code>auto&amp; b = a</code>: b is another name for a (no new vector). Python <code>b = a</code>: b names the same list object. Here they behave the same.' : 'C++ <code>auto b = a</code>: a <b>new</b> vector with its own heap block, a copy of a. Python <code>b = a</code>: no copy at all, b names the same list.', c: ref ? { frames: [{ fn: 'main', slots: [{ name: 'a', alias: 'b', type: 'vector<int>', ptr: { to: 'block 1', color: 0 } }] }], heap: [{ addr: 'block 1', type: 'int[3]', cells: cp(A), color: 0 }] } : { frames: [{ fn: 'main', slots: [{ name: 'a', type: 'vector<int>', ptr: { to: 'block 1', color: 0 } }, { name: 'b', type: 'vector<int>', ptr: { to: 'block 2', color: 1 } }] }], heap: [{ addr: 'block 1', type: 'int[3]', cells: cp(A), color: 0 }, { addr: 'block 2', type: 'int[3]', cells: cp(B), color: 1 }] }, p: `a → [${A}] ← b` });
            if (ref) A[0] = nv; B[0] = nv;
            S.push({ line: 3, msg: ref ? `b[0] = ${nv} writes into the one shared vector.` : `b[0] = ${nv} changes only b's block in C++. In Python it changes the one shared list.`, c: ref ? { frames: [{ fn: 'main', slots: [{ name: 'a', alias: 'b', type: 'vector<int>', ptr: { to: 'block 1', color: 0 } }] }], heap: [{ addr: 'block 1', type: 'int[3]', cells: cp(A), color: 0, hit: 0 }] } : { frames: [{ fn: 'main', slots: [{ name: 'a', type: 'vector<int>', ptr: { to: 'block 1', color: 0 } }, { name: 'b', type: 'vector<int>', ptr: { to: 'block 2', color: 1 } }] }], heap: [{ addr: 'block 1', type: 'int[3]', cells: cp(A), color: 0 }, { addr: 'block 2', type: 'int[3]', cells: cp(B), color: 1, hit: 0 }] }, p: `a → [${nv},${v.slice(1)}] ← b` });
            S.push({ line: 4, msg: `C++ prints <b>${A[0]}</b>; Python prints <b>${nv}</b>. To copy in Python write <code>b = a.copy()</code> or <code>b = a[:]</code>.`, c: S[2].c, p: S[2].p });
            return { code, pyc, steps: S };
          };
          const st = mountStepper($('.ast', el), make, (tr, k, v) => { const s = tr.steps[k - 1]; v.innerHTML = `<div class="sbs"><div>${codeAndNarr(tr, k)}${s ? memView(s.c) : ''}</div><div>${py(tr.pyc, { label: 'Python', mark: s ? { [s.line]: 'cur' } : {} })}${s ? `<p class="small"><b>Python objects:</b> <code>${esc(s.p)}</code></p>` : ''}</div></div>`; }, { newLabel: 'New values' });
          $('.ak', el).onchange = () => st.fresh();
        }
      },
      {
        title: 'Slicing vs substr', desc: 'Drag a and b. Python s[a:b] takes an END index; C++ substr(pos, len) takes a LENGTH. The common bug substr(a, b) is shown in red.',
        mount(el) {
          const s = R.pick(WORDS);
          el.innerHTML = `<div class="controls">${slider('a', 0, s.length - 1, 2)}${slider('b', 0, s.length, 6)}</div><div class="sout"></div>`;
          let a = 2, b = 6;
          const draw = () => {
            const good = a <= b ? s.slice(a, b) : '';
            const bad = s.substr(a, b);
            $('.sout', el).innerHTML = `<p><code>std::string s = "${s}";</code></p>${strBoxes(s, a, Math.max(a, b), 'good-soft')}
              <table class="tbl"><tr><td>Python <code>s[${a}:${b}]</code></td><td><b>"${good}"</b></td></tr>
              <tr><td>C++ <code>s.substr(${a}, ${b} - ${a})</code></td><td><b>"${a <= b ? good : '(b − a is negative: as a size_t it is huge, so substr takes the rest)'}"</b></td></tr>
              <tr><td class="bad">C++ <code>s.substr(${a}, ${b})</code></td><td class="bad">"${bad}"${bad !== good ? ' ✗ (takes ' + b + ' characters)' : ' (same, by luck)'}</td></tr>
              <tr><td>C++ <code>s.find('${s[a]}')</code></td><td>${s.indexOf(s[a])} (first occurrence)</td></tr></table>`;
          };
          const [la, lb] = $$('label', el); bindSlider(la, v => { a = v; draw(); }); bindSlider(lb, v => { b = v; draw(); }); draw();
        }
      },
    ],
    practice: [
      {
        id: 'substr', title: 'substr, find, and Python slices', gen() {
          for (let t = 0; t < 100; t++) {
            const s = R.pick(WORDS); const p = R.int(0, s.length - 3), n = R.int(2, 6);
            const ch = s[R.int(1, s.length - 1)]; const fi = s.indexOf(ch);
            const sub = s.substr(p, n);
            const a = R.int(1, s.length - 4), b = R.int(a + 2, s.length - 1);
            const want = s.slice(a, b);
            const cands = [`s.substr(${a}, ${b})`, `s.substr(${a}, ${b - a + 1})`, `s.substr(${a - 1}, ${b - a})`, `s.substr(${b}, ${a})`, `s.substr(${a + 1}, ${b - a})`];
            const ev = c => { const m = c.match(/substr\((\d+), (\d+)\)/); return s.substr(+m[1], +m[2]); };
            const ds = cands.filter(c => ev(c) !== want); if (ds.length < 3) continue;
            const body = `std::string s = "${s}";\nstd::cout << s.substr(${p}, ${n}) << " " << s.find('${ch}');`;
            return {
              prompt: cpp(body),
              parts: [{ type: 'fields', q: 'What does it print?', fields: [{ label: '', w: 14, answer: `${sub} ${fi}`, check: ck.out(`${sub} ${fi}`) }] }, mcPart(`Python's <code>s[${a}:${b}]</code> is <code>"${want}"</code>. Which C++ expression gives the same?`, `<code>s.substr(${a}, ${b - a})</code>`, R.sample(ds, 3).map(x => `<code>${x}</code>`))],
              solution: `${strBoxes(s, p, p + n, 'good-soft')}<p><code>substr(${p}, ${n})</code> starts at index ${p} and takes ${n} characters${p + n > s.length ? ' (or as many as remain)' : ''}: "${sub}". <code>find('${ch}')</code> returns the index of the <b>first</b> '${ch}': ${fi}.</p><p>A slice [a:b] has length b − a = ${b - a}, so it's <code>substr(${a}, ${b - a})</code>. The second argument of substr is a length, not an end index.</p>`,
              verify: [V.out(prog(body), `${sub} ${fi}`), V.out(prog(`std::string s = "${s}";\nstd::cout << s.substr(${a}, ${b - a});`), want)],
            };
          }
        }
      },
      {
        id: 'cap', title: 'Vector size, capacity, reallocations', gen() {
          const X = vecOps(); const code = `${X.decl}\n${X.ops.join('\n')}`;
          return {
            prompt: `${cpp(code)}<p class="small muted">libstdc++ (g++) growth: when full, push_back grows the capacity to 2 × size (from 0 to 1); resize(n) beyond capacity grows to max(2 × size, n); reserve(n) gives exactly n.</p>`,
            parts: [{ type: 'fields', q: 'At the end:', fields: [{ label: 'v.size() =', w: 3, answer: String(X.size), check: ck.int(X.size) }, { label: 'v.capacity() =', w: 3, answer: String(X.cap), check: ck.int(X.cap) }, { label: 'reallocations =', w: 3, answer: String(X.reallocs), check: ck.int(X.reallocs) }] }],
            solution: `<p>${X.log.join('<br>')}</p><p>Final: size ${X.size}, capacity ${X.cap}, ${X.reallocs} reallocation${X.reallocs === 1 ? '' : 's'} (every time the capacity changed).</p>`,
            verify: [V.out(prog(`${X.decl}\nint reallocs = 0;\nauto track = [&](auto f) { size_t c = v.capacity(); f(); if (v.capacity() != c) reallocs++; };\n${X.ops.map(o => o.startsWith('for') ? o.replace(' v.push_back(i);', ' track([&] { v.push_back(i); });') : `track([&] { ${o} });`).join('\n')}\nstd::cout << v.size() << " " << v.capacity() << " " << reallocs;`), `${X.size} ${X.cap} ${X.reallocs}`)],
          };
        }
      },
      {
        id: 'init', title: 'v(n, x) vs v{n, x}', gen() {
          const A = R.int(2, 4), B = R.int(5, 9);
          const forms = R.sample([['(', ')', 'p2'], ['{', '}', 'b2'], ['(', ')', 'p1'], ['{', '}', 'b1']], 2);
          const res = f => f[2] === 'p2' ? Array(A).fill(B) : f[2] === 'b2' ? [A, B] : f[2] === 'p1' ? Array(A).fill(0) : [A];
          const decl = (f, nm) => `std::vector<int> ${nm}${f[0]}${f[2].endsWith('2') ? `${A}, ${B}` : A}${f[1]};`;
          const body = `${decl(forms[0], 'v')}\n${decl(forms[1], 'w')}\nfor (int x : v) std::cout << x << " ";\nstd::cout << "| ";\nfor (int x : w) std::cout << x << " ";`;
          const out = `${res(forms[0]).join(' ')} | ${res(forms[1]).join(' ')}`;
          const ex = f => f[2] === 'p2' ? `(count, value): ${A} copies of ${B}` : f[2] === 'b2' ? `braces list the elements: {${A}, ${B}}` : f[2] === 'p1' ? `(count): ${A} value-initialized ints, all 0` : `braces list the elements: one element, ${A}`;
          return { prompt: cpp(body), parts: [{ type: 'fields', q: 'What does it print?', fields: [{ label: '', w: 26, answer: out, check: ck.out(out) }] }], solution: `<p>v: ${ex(forms[0])}.<br>w: ${ex(forms[1])}.</p><p>Output: <code>${out}</code></p>`, verify: [V.out(prog(body), out)] };
        }
      },
      {
        id: 'bounds', title: '[] vs at(): prints, throws, or UB?', gen() {
          const c = boundsCase(); const body = `${c.init}\nstd::cout << ${c.expr};`;
          const opts = [c.kind === 0 ? `Prints ${c.val}` : `Prints ${c.v[c.v.length - 1]}`, 'Throws std::out_of_range', 'Undefined behavior (no bounds check)', 'Compile error'];
          return {
            prompt: cpp(body), parts: [mcFixed('What happens?', opts, c.kind, { fixedOrder: true })],
            solution: `<p><b>${opts[c.kind]}.</b> ${c.why}</p>`,
            verify: [c.kind === 0 ? V.out(prog(body), String(c.val)) : c.kind === 1 ? { src: prog(body), serr: 'std::out_of_range', dirty: true } : V.asan(prog(body), c.asan)],
          };
        }
      },
      {
        id: 'alias', title: 'Copy or alias? C++ vs Python', gen() {
          const v = [R.int(1, 9), R.int(1, 9), R.int(1, 9)]; const nv = R.int(10, 99), pb = R.int(1, 9);
          const ck_ = R.pick(['auto b = a;', 'auto& b = a;', 'std::vector<int> b = a;', 'std::vector<int>& b = a;']);
          const pk = R.pick(['b = a', 'b = a.copy()', 'b = a[:]', 'b = list(a)']);
          const cref = ck_.includes('&'), pref = pk === 'b = a';
          const body = `std::vector<int> a = {${v.join(', ')}};\n${ck_}\nb[0] = ${nv};\nb.push_back(${pb});\nstd::cout << a[0] << " " << a.size();`;
          const cOut = cref ? `${nv} 4` : `${v[0]} 3`, pOut = pref ? `${nv} 4` : `${v[0]} 3`;
          return {
            prompt: `<div class="sbs">${cpp(body, { label: 'C++' })}${py(`a = [${v.join(', ')}]\n${pk}\nb[0] = ${nv}\nb.append(${pb})\nprint(a[0], len(a))`, { label: 'Python' })}</div>`,
            parts: [{ type: 'fields', q: 'What does each print?', format: 'two numbers', fields: [{ label: 'C++:', w: 7, answer: cOut, check: ck.toks(cOut) }, { label: 'Python:', w: 7, answer: pOut, check: ck.toks(pOut) }] }],
            solution: `<p><b>C++:</b> <code>${esc(ck_)}</code> ${cref ? 'declares a reference: b is another name for a, so both changes hit a.' : 'copies the whole vector; changes to b leave a alone.'}</p><p><b>Python:</b> <code>${pk}</code> ${pref ? 'copies nothing: a and b name the same list.' : 'makes a new (shallow) copy.'}</p><p class="small muted">The defaults are opposite: assignment copies in C++ and aliases in Python.</p>`,
            verify: [V.out(prog(body), cOut)],
          };
        }
      },
      {
        id: 'str', title: 'String expressions: compiles? prints?', gen() {
          const c = strCase();
          let alt = String(c.alt); if (c.out != null && alt === c.out) alt = c.out + c.out;
          const shown = R.shuffle([c.out != null ? c.out : alt, c.out != null ? alt : (alt + '?')]);
          const opts = [...shown.map(x => `Prints <code>${esc(x)}</code>`), 'Does not compile'];
          const ans = c.out == null ? 2 : shown.indexOf(c.out);
          return {
            prompt: cpp(c.body), parts: [mcFixed('What happens?', opts, ans, { fixedOrder: true })],
            solution: `<p><b>${c.out == null ? 'Does not compile.' : `Prints <code>${esc(c.out)}</code>.`}</b> ${c.why}</p>`,
            verify: [c.out == null ? V.fails(prog(c.body), c.cerr) : V.out(prog(c.body), c.out)],
          };
        }
      },
    ],
  });
})();
