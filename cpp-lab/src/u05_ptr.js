/* UNIT 5 — Pointers & references */
(() => {
  const ADDR = { x: '0x7ffc…a0', y: '0x7ffc…a4', z: '0x7ffc…a8', p: '0x7ffc…b0', q: '0x7ffc…b8' };
  const COL = { x: 0, y: 1, z: 2 };
  /* ---------- pointer/reference program generator + simulator ---------- */
  function makePtrProg() {
    for (let tries = 0; tries < 300; tries++) {
      const V = ['x', 'y', 'z'];
      const val = { x: R.int(1, 9), y: R.int(1, 9), z: R.int(1, 9) }; const init = Object.assign({}, val);
      const ptr = { p: 'x', q: 'y' }; const rt = R.pick(V);
      const lines = [`int x = ${val.x}, y = ${val.y}, z = ${val.z};`, `int* p = &x;`, `int* q = &y;`, `int& r = ${rt};`];
      const snap = () => ({ val: Object.assign({}, val), ptr: Object.assign({}, ptr) });
      const steps = [
        { line: 1, msg: 'Three ints, each in its own box on the stack (with its own address).', s: snap(), chg: V, show: { p: 0, q: 0 } },
        { line: 2, msg: '<code>p</code> is a pointer: a box holding an <b>address</b>. <code>&amp;x</code> is x\'s address, so p points to x.', s: snap(), chg: ['p'], show: { p: 1, q: 0 } },
        { line: 3, msg: '<code>q</code> points to y.', s: snap(), chg: ['q'], show: { p: 1, q: 1 } },
        { line: 4, msg: `<code>r</code> is a <b>reference</b>: another name for ${rt}. It has no box of its own and can never be re-pointed.`, s: snap(), chg: [rt], show: { p: 1, q: 1 } },
      ];
      const kinds = ['deref', 'derefadd', 'reseat', 'copyptr', 'refset', 'refassign', 'qfromp', 'fromq'];
      const n = R.int(4, 6); let reseat = 0, refs = 0, derefs = 0, lastk = '';
      for (let s = 0; s < n; s++) {
        let k = R.pick(kinds); if (k === lastk) k = R.pick(kinds); lastk = k;
        const a = R.int(1, 9); let src, msg, chg;
        if (k === 'deref') { src = `*p = ${a};`; msg = `<code>*p</code> means "the int p points to", which is ${ptr.p}. So ${ptr.p} = ${a}.`; val[ptr.p] = a; chg = [ptr.p]; derefs++; }
        else if (k === 'derefadd') { src = `*q += ${a};`; msg = `q points to ${ptr.q}: ${ptr.q} = ${val[ptr.q]} + ${a} = ${val[ptr.q] + a}.`; val[ptr.q] += a; chg = [ptr.q]; derefs++; }
        else if (k === 'reseat') { const t = R.pick(V.filter(v => v !== ptr.p)); src = `p = &${t};`; msg = `No <code>*</code>: this changes the <b>pointer itself</b>. p now holds ${t}'s address. No int changes.`; ptr.p = t; chg = ['p']; reseat++; }
        else if (k === 'copyptr') { if (ptr.q === ptr.p) continue; src = `q = p;`; msg = `Copies the address in p into q: now both point to ${ptr.p}. (The ints are untouched.)`; ptr.q = ptr.p; chg = ['q']; reseat++; }
        else if (k === 'refset') { src = `r = ${a};`; msg = `r is just another name for ${rt}, so ${rt} = ${a}.`; val[rt] = a; chg = [rt]; refs++; }
        else if (k === 'refassign') { const t = R.pick(V.filter(v => v !== rt)); src = `r = ${t};`; msg = `Trap: this does <b>not</b> make r refer to ${t} (references can't be re-seated). It copies ${t}'s value into ${rt}: ${rt} = ${val[t]}.`; val[rt] = val[t]; chg = [rt]; refs++; }
        else if (k === 'qfromp') { src = `*q = *p + ${a};`; msg = `Right side: *p is ${ptr.p} = ${val[ptr.p]}, plus ${a} = ${val[ptr.p] + a}. Store it where q points (${ptr.q}).`; val[ptr.q] = val[ptr.p] + a; chg = [ptr.q]; derefs++; }
        else { const t = R.pick(V); src = `${t} = *q * 2;`; msg = `*q is ${ptr.q} = ${val[ptr.q]}, so ${t} = ${val[ptr.q] * 2}.`; val[t] = val[ptr.q] * 2; chg = [t]; derefs++; }
        lines.push(src); steps.push({ line: lines.length, msg, s: snap(), chg, show: { p: 1, q: 1 } });
      }
      if (!reseat || !refs || derefs < 2) continue;
      if (V.filter(v => val[v] !== init[v]).length < 2) continue;
      if (V.some(v => val[v] > 99)) continue;
      lines.push(`std::cout << x << " " << y << " " << z;`);
      const out = `${val.x} ${val.y} ${val.z}`;
      steps.push({ line: lines.length, msg: `Prints <b>${out}</b>. p → ${ptr.p}, q → ${ptr.q}, r is still ${rt}.`, s: snap(), chg: [], show: { p: 1, q: 1 } });
      return { code: lines.join('\n'), steps, out, rt };
    }
    return makePtrProg();
  }
  function ptrState(st, rt, chg, show) {
    const slots = ['x', 'y', 'z'].map(v => ({ name: v, type: 'int', val: st.val[v], addr: ADDR[v], color: COL[v], alias: v === rt ? 'r' : null, cls: chg.includes(v) ? 'chg' : '' }));
    ['p', 'q'].forEach(pn => { if (show[pn]) slots.push({ name: pn, type: 'int*', ptr: { to: st.ptr[pn], color: COL[st.ptr[pn]] }, addr: ADDR[pn], cls: chg.includes(pn) ? 'chg' : '' }); });
    return { frames: [{ fn: 'main', slots }] };
  }

  /* ---------- const placement ---------- */
  const CDECL = [
    { d: 'int* p = &x;', ops: [1, 1], read: 'p is a pointer to int', name: 'pointer to int' },
    { d: 'const int* p = &x;', ops: [0, 1], read: 'p is a pointer to const int: you can move p, but not change the int through it', name: 'pointer to const' },
    { d: 'int const* p = &x;', ops: [0, 1], read: 'same as const int*: const applies to the thing on its left (int)', name: 'pointer to const' },
    { d: 'int* const p = &x;', ops: [1, 0], read: 'p is a const pointer to int: it always points at x, but x can be changed through it', name: 'const pointer' },
    { d: 'const int* const p = &x;', ops: [0, 0], read: 'p is a const pointer to const int: neither can change', name: 'const pointer to const' },
  ];
  const COPS = ['*p = 5;', 'p = &y;', 'x = 5;'];

  /* ---------- compiles? bank ---------- */
  const COMP = [
    ['int& r;', false, 'declared as reference but not initialized', 'A reference must be bound when it\'s declared: there is no "null reference".'],
    ['int* p;', true, '', 'Compiles (p is uninitialized, so it holds a garbage address: never dereference it before assigning).'],
    ['int& r = 5;', false, 'cannot bind non-const lvalue reference', 'A non-const reference must refer to a variable (an lvalue). 5 is a temporary.'],
    ['const int& r = 5;', true, '', 'A <b>const</b> reference may bind to a temporary; the temporary\'s lifetime is extended to match r.'],
    ['int* p = 5;', false, 'invalid conversion from', 'An int is not an address. (Only a literal 0 or nullptr may initialize a pointer as "null".)'],
    ['int* p = nullptr;', true, '', 'nullptr is the null pointer: points nowhere. Dereferencing it is undefined behavior (usually a segfault).'],
    ['int x = 3;\nint* p = x;', false, 'invalid conversion from', 'p needs an address: write <code>&amp;x</code>.'],
    ['int x = 3;\nint* p = &x;\nint** pp = &p;', true, '', 'A pointer is itself a variable with an address, so you can point to it: pp is a pointer to a pointer to int.'],
    ['int x = 3;\ndouble* p = &x;', false, 'cannot convert', '&amp;x is an int*; it does not convert to double*.'],
    ['int x = 3;\nint* a, b;\nb = &x;', false, 'invalid conversion from', 'Trap: in <code>int* a, b;</code> only a is a pointer; b is a plain int. Write <code>int *a, *b;</code> (or one declaration per line).'],
    ['int x = 3;\nint *a, *b;\nb = &x;', true, '', 'Each name has its own *, so both are pointers.'],
    ['int x = 1;\nvoid* v = &x;\nint y = *v;', false, 'void*', 'A void* holds an address with no type, so it can\'t be dereferenced. You must cast it back to int* first.'],
    ['int x = 3;\nconst int* p = &x;\nint* q = p;', false, 'invalid conversion from', 'That would let you modify x through q, bypassing the const promise, so it is rejected.'],
    ['int x = 3;\nint* p = &x;\nconst int* q = p;', true, '', 'Adding const is always allowed (you\'re promising to do less).'],
    ['int x = 3, y = 4;\nint& r = x;\nint& s = r;\ns = y;', true, '', 'Both r and s are names for x; <code>s = y</code> copies 4 into x.'],
    ['int x = 3;\nauto p = &x;\n*p = 4;', true, '', 'auto deduces int* here.'],
    ['int a[3] = {1, 2, 3};\nint* p = a;', true, '', 'An array name converts ("decays") to a pointer to its first element.'],
    ['int a[3] = {1, 2, 3};\nint b[3] = a;', false, 'array must be initialized', 'C arrays can\'t be copied by assignment (std::array and std::vector can).'],
  ];

  /* ---------- swap variants ---------- */
  const SWAPS = [
    { f: 'void swap(int a, int b) {\n    int t = a;\n    a = b;\n    b = t;\n}', call: 'swap(x, y);', works: false, why: 'a and b are copies; the function swaps its copies and they\'re destroyed on return.' },
    { f: 'void swap(int& a, int& b) {\n    int t = a;\n    a = b;\n    b = t;\n}', call: 'swap(x, y);', works: true, why: 'a and b are references: other names for x and y. The idiomatic C++ way (and what std::swap does).' },
    { f: 'void swap(int* a, int* b) {\n    int t = *a;\n    *a = *b;\n    *b = t;\n}', call: 'swap(&x, &y);', works: true, why: 'The function receives the addresses and swaps the ints they point to (the C way).' },
    { f: 'void swap(int* a, int* b) {\n    int* t = a;\n    a = b;\n    b = t;\n}', call: 'swap(&x, &y);', works: false, why: 'This swaps the two <b>local pointer copies</b>, not the ints they point to. x and y are untouched.' },
  ];

  defUnit({
    id: 'ptr', num: 5, tier: 1, title: 'Pointers & references', sub: 'Addresses, *, &, re-pointing vs re-assigning, const placement, pointer arithmetic, array decay',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Trace</b> a few lines with pointers and a reference: final values? (2) Given a <b>const</b> declaration, which statements compile? (3) <b>Pointer arithmetic</b> on an array: what are <code>*p</code>, <code>p[k]</code>, <code>p - a</code>? (4) <b>sizeof</b> an array vs a pointer (array decay). (5) Does this declaration <b>compile</b>? (6) Which <b>swap</b> actually swaps?</div>
<h2>The mental model shift from Python</h2>
<p>In Python every variable is a <b>name</b> bound to an object; assignment rebinds the name. In C++ a variable <b>is</b> a box of memory with an address, and assignment <b>copies</b> a value into the box. Pointers and references are how you get Python-like sharing back, explicitly.</p>
<table><tr><th>Syntax</th><th>In a declaration</th><th>In an expression</th></tr>
<tr><td><code>*</code></td><td><code>int* p</code>: p is a pointer to int</td><td><code>*p</code>: the int that p points to (dereference)</td></tr>
<tr><td><code>&amp;</code></td><td><code>int&amp; r = x</code>: r is a reference (alias) to x</td><td><code>&amp;x</code>: the address of x</td></tr></table>
<table><tr><th></th><th>Pointer <code>int* p</code></th><th>Reference <code>int&amp; r</code></th></tr>
<tr><td>Is a separate variable?</td><td>Yes: a box holding an address</td><td>No: another name for an existing box</td></tr>
<tr><td>Can be null?</td><td>Yes (<code>nullptr</code>)</td><td>No; must be initialized</td></tr>
<tr><td>Can be re-pointed?</td><td>Yes: <code>p = &amp;y;</code></td><td><b>Never</b>: <code>r = y;</code> copies y's value into the referent</td></tr>
<tr><td>Access the int</td><td><code>*p</code></td><td><code>r</code></td></tr></table>
<div class="box good"><b>Trace recipe:</b> keep one row per int (its value) and one row per pointer (what it points to). For each line: <code>*p = ...</code> → change the int p points to; <code>p = &amp;v</code> or <code>p = q</code> → change only the pointer row; <code>r = ...</code> → change r's fixed target.</div>
<h2>const: read right to left</h2>
<table><tr><th>Declaration</th><th>Read as</th><th><code>*p = 5</code></th><th><code>p = &amp;y</code></th></tr>
${CDECL.map(c => `<tr><td><code>${c.d.replace(' = &x;', '')}</code></td><td>${c.read}</td><td>${c.ops[0] ? '✓' : '✗'}</td><td>${c.ops[1] ? '✓' : '✗'}</td></tr>`).join('')}</table>
<h2>Arrays and pointer arithmetic</h2>
${cpp(`int a[5] = {10, 20, 30, 40, 50};
int* p = a;        // array name decays to &a[0]
p + 2              // address of a[2]: moves 2 ELEMENTS (2 * sizeof(int) = 8 bytes)
*(p + 2) == p[2]   // == 30: p[i] is defined as *(p + i)
int* q = &a[4];
q - p              // == 4: number of elements between them`)}
<div class="box warn"><b>Traps.</b> <code>int* a, b;</code> makes only a a pointer. An array passed to a function <b>decays to a pointer</b>: inside <code>void f(int a[])</code>, <code>sizeof(a)</code> is 8 (the pointer), so <code>sizeof(a)/sizeof(a[0])</code> gives 2, not the length. Pass a <code>std::vector&lt;int&gt;&amp;</code> or <code>std::span</code> instead. Dereferencing <code>nullptr</code> or an uninitialized pointer is undefined behavior. A pointer one past the end is OK to <i>compute</i> but not to dereference.</div>`,
    explore: [
      {
        title: 'Pointer & reference stepper', desc: 'Every int is a box with an address. A pointer box holds an address (the colored tag shows which box it points to). The reference r has no box: it shows up as "also: r" on its target.',
        mount(el) {
          mountStepper(el, makePtrProg, (tr, k, v) => {
            const s = tr.steps[Math.max(0, k - 1)];
            v.innerHTML = `<div class="row"><div class="grow">${codeAndNarr(tr, k)}</div><div class="grow">${k ? memView(ptrState(s.s, k >= 4 ? tr.rt : null, s.chg, s.show)) : '<p class="muted">Nothing exists yet.</p>'}</div></div>`;
          });
        }
      },
      {
        title: 'Pointer arithmetic moves by whole elements', desc: 'p + k is k ELEMENTS further, so the address grows by k × sizeof(T). Change the element type and watch the byte addresses.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">Element type <select class="pt"><option value="1">char</option><option value="4" selected>int</option><option value="8">double</option></select></label>${slider('k', 0, 5, 2)}</div><div class="pout"></div>`;
          let k = 2;
          const draw = () => {
            const sz = +$('.pt', el).value, T = { 1: 'char', 4: 'int', 8: 'double' }[sz]; const base = 0x1000;
            const vals = sz === 1 ? ['h', 'e', 'l', 'l', 'o', '!'] : sz === 4 ? [10, 20, 30, 40, 50, 60] : [1.5, 2.5, 3.5, 4.5, 5.5, 6.5];
            $('.pout', el).innerHTML = `${cpp(`${T} a[6] = {${vals.map(v => sz === 1 ? `'${v}'` : v).join(', ')}};\n${T}* p = a;          // p == 0x${base.toString(16)}\n${T}* q = p + ${k};      // q == 0x${(base + k * sz).toString(16)}  (${k} × ${sz} bytes further)`)}
              <div class="cells">${vals.map((v, i) => `<span class="${i === k ? 'hit' : ''}" style="min-width:64px">${v}<br><small class="muted">a[${i}] · 0x${(base + i * sz).toString(16)}</small></span>`).join('')}</div>
              <p><code>*q</code> = <code>p[${k}]</code> = <code>a[${k}]</code> = <b>${vals[k]}</b> · <code>q - p</code> = <b>${k}</b> (elements, not bytes) · <code>sizeof(a)</code> = ${6 * sz} but <code>sizeof(p)</code> = 8 (any pointer is 8 bytes)</p>`;
          };
          bindSlider($$('label', el)[1], v => { k = v; draw(); }); $('.pt', el).onchange = draw; draw();
        }
      },
      {
        title: 'const placement', desc: 'Pick a declaration: which of the three statements compile? Read the declaration right to left.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="cd">${CDECL.map((c, i) => `<option value="${i}">${esc(c.d)}</option>`).join('')}</select></div><div class="cout"></div>`;
          const draw = () => { const c = CDECL[+$('.cd', el).value]; const ok = [c.ops[0], c.ops[1], 1]; $('.cout', el).innerHTML = `${cpp(`int x = 1, y = 2;\n${c.d}`)}<p>${c.read}.</p><table class="tbl">${COPS.map((o, i) => `<tr><td><code>${o}</code></td><td class="${ok[i] ? 'good' : 'bad'}">${ok[i] ? '✓ compiles' : '✗ error: assignment of read-only ' + (i === 0 ? 'location' : 'variable')}</td><td class="small">${i === 0 ? 'changes the int p points to' : i === 1 ? 'changes where p points' : 'x itself is not const, so this is always fine; const on the pointer only restricts access <i>through p</i>'}</td></tr>`).join('')}</table>`; };
          $('.cd', el).onchange = draw; draw();
        }
      },
    ],
    practice: [
      {
        id: 'trace', title: 'Trace pointers and a reference', gen() {
          const P = makePtrProg();
          return { prompt: cpp(P.code), parts: [{ type: 'fields', q: 'What does it print?', format: 'three numbers', fields: [{ label: '', w: 12, answer: P.out, check: ck.toks(P.out) }] }], solution: `<p>${P.steps.slice(4).map(s => `<code>${esc(P.code.split('\n')[s.line - 1])}</code> → ${s.msg}`).join('<br>')}</p>`, verify: [V.out(prog(P.code), P.out)] };
        }
      },
      {
        id: 'const', title: 'const: which statements compile?', gen() {
          const c = R.pick(CDECL.slice(1).concat(CDECL.slice(1, 2), CDECL.slice(3)));
          const k = R.int(2, 9);
          // [statement, kind]: 'w' writes the pointee, 'm' moves the pointer, 'x' writes x directly, 'r' only reads
          const POOL = [[`*p = ${k};`, 'w'], ['(*p)++;', 'w'], [`*p += ${k};`, 'w'], ['p = &y;', 'm'], ['p++;', 'm'], ['p = nullptr;', 'm'], [`x = ${k};`, 'x'], ['int z = *p + 1;', 'r'], ['y = *p;', 'r']];
          let ops; do { ops = R.sample(POOL, 4); } while (!ops.some(o => o[1] === 'w') || !ops.some(o => o[1] === 'm'));
          const okOf = o => o[1] === 'w' ? c.ops[0] : o[1] === 'm' ? c.ops[1] : 1;
          const why = { w: 'changes the int through p', m: 'changes the pointer itself', x: 'changes x directly, and x is not const', r: 'only reads through p, which is always allowed' };
          return {
            prompt: cpp(`int x = 1, y = 2;\n${c.d}`), parts: [{ type: 'multi', q: 'Which of these statements compile (each tried on its own)?', options: ops.map(o => `<code>${o[0]}</code>`), answer: ops.map((o, i) => okOf(o) ? i : -1).filter(i => i >= 0), inline: true }],
            solution: `<p>Read right to left: ${c.read}.</p><p>${ops.map(o => `<code>${o[0]}</code> ${okOf(o) ? '✓' : '✗'} (${why[o[1]]}${o[1] === 'w' && !okOf(o) ? ', but the int is const through p' : o[1] === 'm' && !okOf(o) ? ', but p is a const pointer' : ''})`).join('<br>')}</p>`,
            verify: ops.map(o => { const src = prog(`int x = 1, y = 2;\n${c.d}\n${o[0]}\n(void)p; (void)y; (void)x;${o[0].startsWith('int z') ? ' (void)z;' : ''}`); return okOf(o) ? V.ok(src, { norun: true }) : V.fails(src, 'read-only'); }),
          };
        }
      },
      {
        id: 'arith', title: 'Pointer arithmetic on an array', gen() {
          const a = Array.from({ length: 6 }, () => R.int(1, 9) * 10 + R.int(0, 9));
          for (let t = 0; t < 50; t++) {
            const i = R.int(0, 3), k = R.int(-1, 2), pos = i + k; if (pos < 1 || pos > 4) continue;
            const j = R.int(1, 5 - pos), m = R.int(1, pos);
            const body = `int a[6] = {${a.join(', ')}};\nint* p = a + ${i};\np ${k >= 0 ? '+=' : '-='} ${Math.abs(k)};\nstd::cout << *p << " " << p[${j}] << " " << (p - a) << " " << *(p - ${m});`;
            const out = `${a[pos]} ${a[pos + j]} ${pos} ${a[pos - m]}`;
            return {
              prompt: cpp(body), parts: [{ type: 'fields', q: 'What does it print?', format: 'four numbers', fields: [{ label: '', w: 16, answer: out, check: ck.toks(out) }] }],
              solution: `${arrHTML(a, { base: 0, cls: x => x === pos ? 'm' : '' })}<p>p starts at a + ${i} (a[${i}]) and moves ${k >= 0 ? '+' : ''}${k}, so p = &amp;a[${pos}]. <code>*p</code> = a[${pos}] = ${a[pos]}; <code>p[${j}]</code> = *(p + ${j}) = a[${pos + j}] = ${a[pos + j]}; <code>p - a</code> = ${pos} elements; <code>*(p - ${m})</code> = a[${pos - m}] = ${a[pos - m]}.</p>`,
              verify: [V.out(prog(body), out)],
            };
          }
          return this.gen();
        }
      },
      {
        id: 'sizeof', title: 'sizeof: arrays vs pointers', gen() {
          const n = R.int(3, 8); const T = R.pick([['int', 4], ['double', 8], ['char', 1], ['short', 2]]);
          const word = R.pick(['hello', 'cat', 'linux', 'ptr']);
          const C = [
            { pre: '', body: `${T[0]} a[${n}] = {};\nstd::cout << sizeof(a);`, ans: n * T[1], why: `In main, a is a real array: ${n} × sizeof(${T[0]}) = ${n} × ${T[1]} = ${n * T[1]} bytes.` },
            { pre: `void f(${T[0]} a[]) {\n    std::cout << sizeof(a);\n}`, body: `${T[0]} a[${n}] = {};\nf(a);`, ans: 8, why: `A parameter written <code>${T[0]} a[]</code> is really <code>${T[0]}* a</code>: the array <b>decays</b> to a pointer when passed. sizeof gives the pointer's size, 8, whatever the array length. (g++ even warns about this.)` },
            { pre: `void f(int a[]) {\n    std::cout << sizeof(a) / sizeof(a[0]);\n}`, body: `int a[${n}] = {};\nf(a);`, ans: 2, why: `Inside f, sizeof(a) is the pointer (8) and sizeof(a[0]) is an int (4): 8 / 4 = 2, not ${n}. The classic "array length" trick only works where the array itself is in scope.` },
            { pre: '', body: `int a[${n}] = {};\nstd::cout << sizeof(a) / sizeof(a[0]);`, ans: n, why: `In the scope where the array is declared, sizeof(a) = ${4 * n} and sizeof(a[0]) = 4, so the ratio is the length, ${n}.` },
            { pre: '', body: `${T[0]} a[${n}] = {};\n${T[0]}* p = a;\nstd::cout << sizeof(p);`, ans: 8, why: `p is a pointer; every pointer is 8 bytes on 64-bit Linux, whatever it points to.` },
            { pre: '', body: `char s[] = "${word}";\nstd::cout << sizeof(s);`, ans: word.length + 1, why: `A string literal includes a hidden terminating <code>'\\0'</code> character, so the array holds ${word.length} + 1 = ${word.length + 1} chars.` },
            { pre: '', body: `std::vector<int> v(${n * 100});\nstd::cout << sizeof(v);`, ans: 24, why: `sizeof measures only the vector object itself, which holds three pointers (begin, end, end of capacity) = 24 bytes in libstdc++. The ${n * 100} ints live in a separate heap block. Use v.size() for the element count.` },
          ];
          const c = R.pick(C);
          return { prompt: cpp((c.pre ? c.pre + '\n\n' : '') + `int main() {\n${indent(c.body)}\n}`), parts: [{ type: 'fields', q: 'What does it print?', fields: [{ label: '', w: 4, answer: String(c.ans), check: ck.int(c.ans) }] }], solution: `<p>${c.why}</p>`, verify: [V.out(prog(c.body, { pre: c.pre }), String(c.ans), { flags: '-std=c++20 -O0 -g -fsanitize=address,undefined' })] };
        }
      },
      {
        id: 'compiles', title: 'Pointer/reference declarations: compiles?', gen() {
          const want = R.chance(0.5); const [code, ok, cerr, why] = R.pick(COMP.filter(c => c[1] === want));
          const unused = '(void)0;';
          return { prompt: cpp(code), parts: [mcFixed('Does it compile?', ['Compiles', 'Does not compile'], ok ? 0 : 1, { inline: true })], solution: `<p><b>${ok ? 'Compiles.' : 'Does not compile.'}</b> ${why}</p>`, verify: [ok ? V.ok(prog(code + '\n' + unused), { norun: true, flags: '-std=c++20 -fsyntax-only' }) : V.fails(prog(code), cerr)] };
        }
      },
      {
        id: 'swap', title: 'Which swap actually swaps?', gen() {
          const s = R.pick(SWAPS); const x = R.int(1, 9); let y; do { y = R.int(1, 9); } while (y === x);
          const out = s.works ? `${y} ${x}` : `${x} ${y}`;
          return {
            prompt: cpp(`${s.f}\n\nint main() {\n    int x = ${x}, y = ${y};\n    ${s.call}\n    std::cout << x << " " << y;\n}`),
            parts: [{ type: 'fields', q: 'What does it print?', fields: [{ label: '', w: 6, answer: out, check: ck.toks(out) }] }],
            solution: `<p><b>${s.works ? 'Swaps.' : 'Does not swap.'}</b> ${s.why}</p><p class="small muted">In Python you can't write a swap function for ints at all (rebinding a parameter never affects the caller); you write <code>x, y = y, x</code>. In C++ use <code>std::swap(x, y)</code>.</p>`,
            verify: [V.out(prog(`    int x = ${x}, y = ${y};\n    ${s.call}\n    std::cout << x << " " << y;`.replace(/^    /gm, ''), { pre: s.f }), out)],
          };
        }
      },
    ],
  });
})();
