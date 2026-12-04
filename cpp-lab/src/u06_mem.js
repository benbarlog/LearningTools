/* UNIT 6 — The memory model: stack vs heap, lifetimes, new/delete, memory bugs, sanitizers */
(() => {
  const BUGS = ['No bug', 'Memory leak', 'Use after free', 'Double free', 'new[] freed with delete (mismatch)', 'Out-of-bounds access', 'Use after scope ended (dangling)'];
  const ASAN = { 1: 'detected memory leaks', 2: 'heap-use-after-free', 3: 'attempting double-free', 4: 'alloc-dealloc-mismatch', 5: 'buffer-overflow', 6: 'stack-use-after-scope' };
  const nm = () => R.pick(['buf', 'data', 'arr', 'vals', 'nums', 'tmp']);
  const fn = () => R.pick(['total', 'compute', 'process', 'sumUp', 'fill']);
  /* each template returns { code, bug (index into BUGS), line (1-based bug line or null), why } */
  const TEMPL = [
    () => { const b = nm(), f = fn(), n = R.int(3, 8); return { code: `int ${f}(int n) {\n    int* ${b} = new int[n];\n    int s = 0;\n    for (int i = 0; i < n; i++) {\n        ${b}[i] = i * i;\n        s += ${b}[i];\n    }\n    return s;\n}\n\nint main() {\n    std::cout << ${f}(${n});\n}`, bug: 1, line: 8, why: `The array from <code>new int[n]</code> is never freed. When ${f} returns, the only pointer to it (${b}) is destroyed, so the memory can never be freed: a <b>leak</b>. Fix: <code>delete[] ${b};</code> before returning, or better, <code>std::vector&lt;int&gt; ${b}(n);</code>.` }; },
    () => { const b = nm(), f = fn(), n = R.int(3, 8); return { code: `int ${f}(int n) {\n    int* ${b} = new int[n];\n    int s = 0;\n    for (int i = 0; i < n; i++) {\n        ${b}[i] = i * i;\n        s += ${b}[i];\n    }\n    delete[] ${b};\n    return s;\n}\n\nint main() {\n    std::cout << ${f}(${n});\n}`, bug: 0, line: null, out: String(Array.from({ length: n }, (_, i) => i * i).reduce((a, c) => a + c, 0)), why: `Every <code>new[]</code> is matched by one <code>delete[]</code>, indices stay in 0..n−1, nothing is used after it's freed. (Still, <code>std::vector</code> would make the delete unnecessary.)` }; },
    () => { const k = R.int(10, 99); const p = R.pick(['p', 'ptr', 'score']); return { code: `int main() {\n    int* ${p} = new int(${k});\n    delete ${p};\n    std::cout << *${p};\n}`, bug: 2, line: 4, why: `After <code>delete ${p}</code> the int no longer exists, but ${p} still holds its old address (a <b>dangling pointer</b>). Reading <code>*${p}</code> is undefined behavior: it may even print ${k}, which is what makes this bug so sneaky. Set the pointer to nullptr after delete, or use std::unique_ptr.` }; },
    () => { const k = R.int(10, 99); const p = R.pick(['p', 'ptr', 'node']); return { code: `int main() {\n    int* ${p} = new int(${k});\n    std::cout << *${p};\n    delete ${p};\n    ${p} = nullptr;\n}`, bug: 0, line: null, out: String(k), why: `Allocated, used, freed exactly once, and the pointer is cleared. Correct.` }; },
    () => { const k = R.int(10, 99); const p = R.pick(['p', 'ptr', 'cell']), q = R.pick(['q', 'alias', 'other']); return { code: `int main() {\n    int* ${p} = new int(${k});\n    int* ${q} = ${p};\n    std::cout << *${q};\n    delete ${p};\n    delete ${q};\n}`, bug: 3, line: 6, why: `${p} and ${q} hold the <b>same</b> address (copying a pointer doesn't copy the int). The block is freed twice: <b>double free</b>, which can corrupt the allocator. Exactly one owner should delete; this is what std::unique_ptr enforces.` }; },
    () => { const b = nm(), n = R.int(3, 8); return { code: `int main() {\n    int* ${b} = new int[${n}];\n    ${b}[0] = 1;\n    std::cout << ${b}[0];\n    delete ${b};\n}`, bug: 4, line: 5, why: `Memory from <code>new[]</code> must be freed with <code>delete[]</code>. Plain <code>delete</code> is undefined behavior (for class types, only the first destructor would run).` }; },
    () => { const b = nm(), n = R.int(3, 8); return { code: `int main() {\n    int* ${b} = new int[${n}];\n    for (int i = 0; i <= ${n}; i++)\n        ${b}[i] = i;\n    std::cout << ${b}[0];\n    delete[] ${b};\n}`, bug: 5, line: 4, why: `<code>i &lt;= ${n}</code> runs one step too far: valid indices are 0..${n - 1}, and ${b}[${n}] is past the end (<b>heap buffer overflow</b>). No error is raised without a sanitizer; it silently overwrites someone else's memory.` }; },
    () => { const n = R.int(3, 6); return { code: `int main() {\n    int a[${n}];\n    for (int i = 0; i < ${n}; i++)\n        a[i] = i + 1;\n    std::cout << a[${n}];\n}`, bug: 5, line: 5, why: `a has ${n} elements, indices 0..${n - 1}. a[${n}] reads past the end of a stack array (<b>stack buffer overflow</b>). C arrays have no bounds checks.` }; },
    () => { const k = R.int(10, 99); return { code: `int main() {\n    int* p;\n    {\n        int x = ${k};\n        p = &x;\n    }\n    std::cout << *p;\n}`, bug: 6, line: 7, why: `x lives only until the <code>}</code> on line 6. Afterwards p points at a variable that no longer exists: using it is undefined behavior (<b>stack-use-after-scope</b>).` }; },
    () => { const k = R.int(10, 99); return { code: `int main() {\n    int x = ${k};\n    int* p;\n    {\n        p = &x;\n    }\n    std::cout << *p;\n}`, bug: 0, line: null, out: String(k), why: `x is declared in main's outer block, so it's still alive when *p is read. The inner block only sets p; it doesn't own x.` }; },
    () => { const n = R.int(3, 6); return { code: `int main() {\n    std::vector<int> v(${n});\n    for (int i = 0; i < ${n}; i++)\n        v[i] = i * 2;\n    std::cout << v[${n} - 1];\n}`, bug: 0, line: null, out: String((n - 1) * 2), why: `The vector frees its own heap memory when v goes out of scope (RAII, unit 8): no new, no delete, no leak. Indices 0..${n - 1} are valid.` }; },
  ];

  /* ---------- leak counting ---------- */
  const TYPES = [['int', 4], ['double', 8], ['char', 1], ['long', 8]];
  function makeLeak() {
    for (let t = 0; t < 200; t++) {
      const names = R.sample(['a', 'b', 'c', 'd', 'e'], R.int(3, 4));
      const blocks = []; const live = {}; const lines = []; const notes = [];
      const alloc = (n) => { const [T, sz] = R.pick(TYPES); const arr = R.chance(0.55); const k = arr ? R.int(2, 10) : 1; const b = { id: blocks.length, bytes: sz * k, arr, freed: false, T, k }; blocks.push(b); return { b, src: arr ? `new ${T}[${k}]` : `new ${T}(${R.int(1, 9)})` }; };
      const decl = {};
      names.forEach(n => { const { b, src } = alloc(); decl[n] = b.T; live[n] = b; lines.push(`${b.T}* ${n} = ${src};`); notes.push(`${n}: ${b.arr ? `${b.k} × ${b.T}` : `one ${b.T}`} = ${b.bytes} bytes`); });
      const nops = R.int(3, 5);
      for (let k = 0; k < nops; k++) {
        const op = R.pick(['del', 'del', 'reassign', 'alias']); const n = R.pick(names);
        if (op === 'del') { const b = live[n]; if (!b || b.freed) continue; b.freed = true; lines.push(`${b.arr ? 'delete[]' : 'delete'} ${n};`); const sharers = names.filter(m => m !== n && live[m] === b); notes.push(`delete ${n}: its ${b.bytes}-byte block is freed${sharers.length ? ` (${sharers.join(', ')} pointed there too and now dangle${sharers.length > 1 ? '' : 's'}; they're never used again)` : ''}.`); names.forEach(m => { if (live[m] === b) live[m] = null; }); }
        else if (op === 'reassign') { const old = live[n]; if (!old) continue; const T = decl[n]; const arr = R.chance(0.5); const kk = arr ? R.int(2, 6) : 1; const sz = TYPES.find(x => x[0] === T)[1]; const b = { id: blocks.length, bytes: sz * kk, arr, freed: false, T, k: kk }; blocks.push(b); lines.push(`${n} = ${arr ? `new ${T}[${kk}]` : `new ${T}(${R.int(1, 9)})`};`); notes.push(`${n} now points to a new ${b.bytes}-byte block. The old ${old.bytes}-byte block${names.some(m => m !== n && live[m] === old) ? ' is still reachable through another pointer' : ' has no pointer left: <b>leaked</b> (it can never be freed)'}.`); live[n] = b; }
        else { const m = R.pick(names.filter(x => x !== n && decl[x] === decl[n])); if (!m || !live[m] || live[n] === live[m]) continue; const old = live[n]; lines.push(`${n} = ${m};`); notes.push(`${n} now holds the same address as ${m}.${old && !names.some(z => z !== n && live[z] === old) ? ` The block ${n} used to point to (${old.bytes} bytes) is now unreachable: <b>leaked</b>.` : ''}`); live[n] = live[m]; }
      }
      // a delete clears every pointer that shared the block, so no block is ever deleted twice
      const leaked = blocks.filter(b => !b.freed);
      if (lines.length < names.length + 3) continue;
      if (leaked.length === 0 && R.chance(0.8)) continue;
      const bytes = leaked.reduce((s, b) => s + b.bytes, 0);
      return { code: `void work() {\n${indent(lines.join('\n'))}\n}\n\nint main() {\n    work();\n}`, body: lines.join('\n'), bytes, count: leaked.length, notes, leaked };
    }
    return makeLeak();
  }

  /* ---------- safe or unsafe access ---------- */
  function lifeCase() {
    const k = R.int(10, 99), n = R.int(2, 4);
    const C = [
      () => ({ code: `int* p;\n{\n    int x = ${k};\n    p = &x;\n}\nstd::cout << *p;`, safe: false, asan: 'stack-use-after-scope', why: `x died at the closing brace; p dangles.` }),
      () => ({ code: `int x = ${k};\nint* p;\n{\n    p = &x;\n}\nstd::cout << *p;`, safe: true, out: String(k), why: `x belongs to the outer scope and is still alive.` }),
      () => ({ pre: `int* counter() {\n    static int c = ${k};\n    c++;\n    return &c;\n}`, code: `int* p = counter();\nstd::cout << *p;`, safe: true, out: String(k + 1), why: `A <code>static</code> local lives for the whole program (static storage), so returning its address is safe.` }),
      () => ({ pre: `int& biggest(int a, int b) {\n    int m = a > b ? a : b;\n    return m;\n}`, code: `int& r = biggest(${k}, ${k + 3});\nstd::cout << r;`, safe: false, asan: 'ERROR: AddressSanitizer', why: `m is a local of biggest; it's destroyed when the function returns, so r refers to a dead variable. g++ warns ("reference to local variable 'm' returned") and actually returns a null reference, so it crashes; other compilers may print garbage.` }),
      () => ({ code: `std::vector<int> v = {${Array.from({ length: n }, () => R.int(1, 9)).join(', ')}};\nint* p = &v[0];\nv.push_back(${k});\nstd::cout << *p;`, safe: false, asan: 'heap-use-after-free', why: `v was created with capacity ${n} (exactly its elements), so push_back must <b>reallocate</b>: the elements move to a new block and the old block (where p points) is freed. p now dangles.` }),
      () => ({ code: `std::vector<int> v = {${k}, ${Array.from({ length: n - 1 }, () => R.int(1, 9)).join(', ')}};\nv.reserve(${n + 4});\nint* p = &v[0];\nv.push_back(${k + 1});\nstd::cout << *p;`, safe: true, out: String(k), why: `reserve(${n + 4}) happened <i>before</i> taking the pointer, and the push_back fits in the reserved capacity, so no reallocation happens and p stays valid. (Relying on this is fragile; prefer indices.)` }),
      () => ({ code: `int* p = new int(${k});\nint* q = p;\ndelete p;\nstd::cout << *q;`, safe: false, asan: 'heap-use-after-free', why: `q is a copy of p's address. Deleting through p frees the one int both point to; q dangles too.` }),
      () => ({ code: `int* p = new int(${k});\nstd::cout << *p;\ndelete p;`, safe: true, out: String(k), why: `The read happens before the delete.` }),
      () => ({ code: `std::string s = "${R.pick(['hello', 'world', 'linux'])}";\nconst std::string& r = s + "!";\nstd::cout << r;`, safe: true, out: null, why: `<code>s + "!"</code> creates a temporary string. Binding it to a <b>const reference</b> extends the temporary's lifetime to that of r, so this is safe (a special rule).` }),
    ];
    for (let t = 0; t < 20; t++) { const want = R.chance(0.5); const c = R.pick(C)(); if (c.safe === want) return c; }
    return C[1]();
  }

  /* ---------- storage classes ---------- */
  const STORAGE = ['Stack (automatic)', 'Heap (dynamic)', 'Static (whole program)'];
  function storageCase() {
    const g = R.pick(['g_count', 'g_total', 'g_limit']), s = R.pick(['calls', 'hits', 'uses']);
    const code = `int ${g} = 0;\n\nvoid f(int n) {\n    static int ${s} = 0;\n    int local = n * 2;\n    int* p = new int(local);\n    std::vector<int> v(n);\n    const char* msg = "done";\n    ${s}++;\n    delete p;\n}`;
    const items = [
      [`${g}`, 2, 'A global: created before main starts, destroyed after main ends.'],
      [`${s}`, 2, 'A <code>static</code> local: initialized once, keeps its value between calls (static storage).'],
      ['n', 0, 'Parameters live in the function\'s stack frame.'],
      ['local', 0, 'An ordinary local: in f\'s stack frame, destroyed when f returns.'],
      ['p (the pointer itself)', 0, 'p is a local variable (8 bytes on the stack) that holds a heap address.'],
      ['*p (the int p points to)', 1, 'Created by <code>new</code>: lives on the heap until <code>delete</code>.'],
      ['v (the vector object)', 0, 'The vector object (3 pointers) is a local on the stack...'],
      ['the elements of v', 1, '...but its elements live in a heap block that the vector allocates and frees itself.'],
      ['the characters of "done"', 2, 'String literals are stored in the program\'s read-only data for its whole run.'],
    ];
    return { code, items: R.sample(items, 3) };
  }

  /* ---------- explore: scripted stack/heap scenarios ---------- */
  function memScenario(kind) {
    const k = R.int(10, 99);
    const S = {
      ok: { code: `int* make(int v) {\n    int* p = new int(v);\n    return p;\n}\n\nint main() {\n    int* q = make(${k});\n    std::cout << *q;\n    delete q;\n}`, steps: [
        { line: 7, msg: 'main starts; q is about to be initialized by calling make.', st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', val: '?' }] }] } },
        { line: 2, msg: `make gets its own <b>stack frame</b> with v and p. <code>new int(v)</code> creates an int on the <b>heap</b>; p holds its address.`, st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', val: '?' }] }, { fn: 'make', slots: [{ name: 'v', type: 'int', val: k }, { name: 'p', type: 'int*', ptr: { to: 'heap int', color: 0 } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, color: 0 }] } },
        { line: 3, msg: 'return p copies the <b>address</b> out. make\'s frame (v and p) is destroyed, but the heap int is <b>not</b>: heap objects live until delete.', st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', ptr: { to: 'heap int', color: 0 } }] }, { fn: 'make', dead: true, slots: [] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, color: 0 }] } },
        { line: 8, msg: `*q reads the heap int: prints ${k}.`, st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', ptr: { to: 'heap int', color: 0 } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, color: 0 }] } },
        { line: 9, msg: 'delete frees the heap int. Correct: one new, one delete. (q now dangles, but it\'s never used again.)', st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', ptr: { to: 'freed', dang: true } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, freed: true }] } },
      ] },
      dangle: { code: `int* make(int v) {\n    int x = v;\n    return &x;   // warning: address of local returned\n}\n\nint main() {\n    int* q = make(${k});\n    std::cout << *q;\n}`, steps: [
        { line: 7, msg: 'main calls make.', st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', val: '?' }] }] } },
        { line: 2, msg: 'x is a <b>local</b> of make: it lives in make\'s stack frame.', st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', val: '?' }] }, { fn: 'make', slots: [{ name: 'v', type: 'int', val: k }, { name: 'x', type: 'int', val: k, color: 0 }] }] } },
        { line: 3, msg: 'make returns the address of x, then its frame is destroyed. q now points into dead stack memory: a <b>dangling pointer</b>.', bad: true, st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', ptr: { to: 'x (dead)', dang: true } }] }, { fn: 'make', dead: true, slots: [{ name: 'x', type: 'int', val: k, cls: 'bad' }] }] } },
        { line: 8, msg: 'Reading *q is <b>undefined behavior</b>. The next function call will reuse that stack memory. (g++ actually compiles <code>return &amp;x</code> as returning nullptr, so this segfaults.) Fix: return the int by value.', bad: true, st: { frames: [{ fn: 'main', slots: [{ name: 'q', type: 'int*', ptr: { to: 'x (dead)', dang: true } }] }] } },
      ] },
      leak: { code: `void work() {\n    int* p = new int[${k % 7 + 3}];\n    p[0] = 1;\n}   // forgot delete[] p\n\nint main() {\n    work();\n    work();\n}`, steps: [
        { line: 7, msg: 'main calls work.', st: { frames: [{ fn: 'main', slots: [] }] } },
        { line: 2, msg: `work allocates ${k % 7 + 3} ints on the heap; p (on the stack) holds the address.`, st: { frames: [{ fn: 'main', slots: [] }, { fn: 'work', slots: [{ name: 'p', type: 'int*', ptr: { to: 'block 1', color: 0 } }] }], heap: [{ addr: 'block 1', type: `int[${k % 7 + 3}]`, color: 0 }] } },
        { line: 4, msg: 'work returns: p is destroyed with the frame, but the heap block stays allocated and nothing points to it any more. <b>Leaked.</b>', bad: true, st: { frames: [{ fn: 'main', slots: [] }, { fn: 'work', dead: true, slots: [] }], heap: [{ addr: 'block 1', type: `int[${k % 7 + 3}]`, leak: true, note: 'unreachable' }] } },
        { line: 8, msg: 'Every call leaks another block. In a long-running program, memory use grows until it runs out. LeakSanitizer reports this at exit: "detected memory leaks".', bad: true, st: { frames: [{ fn: 'main', slots: [] }], heap: [{ addr: 'block 1', type: `int[${k % 7 + 3}]`, leak: true, note: 'unreachable' }, { addr: 'block 2', type: `int[${k % 7 + 3}]`, leak: true, note: 'unreachable' }] } },
      ] },
      uaf: { code: `int main() {\n    int* p = new int(${k});\n    int* q = p;\n    delete p;\n    std::cout << *q;\n}`, steps: [
        { line: 2, msg: 'A heap int; p points to it.', st: { frames: [{ fn: 'main', slots: [{ name: 'p', type: 'int*', ptr: { to: 'heap int', color: 0 } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, color: 0 }] } },
        { line: 3, msg: 'Copying a pointer copies the <b>address</b>: q points to the same int. There is still only one int.', st: { frames: [{ fn: 'main', slots: [{ name: 'p', type: 'int*', ptr: { to: 'heap int', color: 0 } }, { name: 'q', type: 'int*', ptr: { to: 'heap int', color: 0 } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, color: 0 }] } },
        { line: 4, msg: 'delete p frees the int. Both p and q now dangle (delete doesn\'t change either pointer).', st: { frames: [{ fn: 'main', slots: [{ name: 'p', type: 'int*', ptr: { to: 'freed', dang: true } }, { name: 'q', type: 'int*', ptr: { to: 'freed', dang: true } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, freed: true }] } },
        { line: 5, msg: `<b>Use after free.</b> It may still print ${k} (the bytes haven't been reused yet), which is why such bugs survive testing. ASan reports heap-use-after-free.`, bad: true, st: { frames: [{ fn: 'main', slots: [{ name: 'p', type: 'int*', ptr: { to: 'freed', dang: true } }, { name: 'q', type: 'int*', ptr: { to: 'freed', dang: true } }] }], heap: [{ addr: '0x5020…10', type: 'int', val: k, freed: true, cls: 'bad' }] } },
      ] },
    };
    return S[kind];
  }
  const REPORTS = {
    'Use after free': { code: `int* p = new int(42);\ndelete p;\nstd::cout << *p << "\\n";`, rep: `==475==ERROR: AddressSanitizer: heap-use-after-free on address 0x502000000010 ...\nREAD of size 4 at 0x502000000010 thread T0\n    #0 0x5aa85c33538c in main uaf.cpp:5\nfreed by thread T0 here:\n    #0 0x7f2c1d8b724f in operator delete(void*, unsigned long)\n    #1 0x5aa85c335357 in main uaf.cpp:4\npreviously allocated by thread T0 here:\n    #0 0x7f2c1d8b61e7 in operator new(unsigned long)\n    #1 0x5aa85c3352ff in main uaf.cpp:3\nSUMMARY: AddressSanitizer: heap-use-after-free uaf.cpp:5 in main`, notes: ['Line 1 names the bug type.', '"READ of size 4": an int (4 bytes) was read. The first #0 line is <b>where</b> the bad access happened (line 5).', '"freed by" shows where it was deleted (line 4), and "previously allocated by" where it was created (line 3). Three line numbers: the whole story.'] },
    'Memory leak': { code: `int total(int n) {\n    int* buf = new int[n];\n    ...\n    return s;      // no delete[]\n}`, rep: `==464==ERROR: LeakSanitizer: detected memory leaks\n\nDirect leak of 20 byte(s) in 1 object(s) allocated from:\n    #0 0x7f8e0d0b6357 in operator new[](unsigned long)\n    #1 0x55d7a3c4f2a5 in total(int) leak.cpp:3\n    #2 0x55d7a3c4f3b9 in main leak.cpp:9\n\nSUMMARY: AddressSanitizer: 20 byte(s) leaked in 1 allocation(s).`, notes: ['Reported when the program <b>exits</b>, not when the leak happens.', '20 bytes = new int[5] (5 × 4 bytes). The stack shows <b>where it was allocated</b> (leak.cpp:3, called from main).', '"Direct" = no pointer to it remains anywhere. The SUMMARY totals every leaked block.'] },
    'Double free': { code: `int* p = new int(42);\ndelete p;\ndelete p;`, rep: `==485==ERROR: AddressSanitizer: attempting double-free on 0x502000000010 in thread T0:\n    #0 0x7f9a2a4b724f in operator delete(void*, unsigned long)\n    #1 0x55f0e2a8b29e in main dfree.cpp:4\nfreed by thread T0 here:\n    #1 0x55f0e2a8b287 in main dfree.cpp:3\npreviously allocated by thread T0 here:\n    #1 0x55f0e2a8b26f in main dfree.cpp:2\nSUMMARY: AddressSanitizer: double-free`, notes: ['The second delete (line 4) is the error; "freed by" points to the first one (line 3).', 'Without ASan, glibc often catches it too: "free(): double free detected in tcache 2", then Aborted.'] },
    'new[] / delete mismatch': { code: `int* a = new int[4];\na[0] = 1;\ndelete a;      // should be delete[]`, rep: `==495==ERROR: AddressSanitizer: alloc-dealloc-mismatch (operator new [] vs operator delete) on 0x502000000010\n    #0 0x7f1c0a8b724f in operator delete(void*, unsigned long)\n    #1 0x5581d8e8a27f in main mism.cpp:4\n0x502000000010 is located 0 bytes inside of 16-byte region\nallocated by thread T0 here:\n    #0 0x7f1c0a8b6357 in operator new[](unsigned long)\n    #1 0x5581d8e8a25e in main mism.cpp:2\nSUMMARY: AddressSanitizer: alloc-dealloc-mismatch`, notes: ['The report says exactly which pair mismatched: "operator new [] vs operator delete".', 'Rule: new ↔ delete, new[] ↔ delete[].'] },
    'Out of bounds': { code: `int* a = new int[4];\nfor (int i = 0; i <= 4; i++)\n    a[i] = i;`, rep: `==508==ERROR: AddressSanitizer: heap-buffer-overflow on address 0x502000000020 ...\nWRITE of size 4 at 0x502000000020 thread T0\n    #0 0x6031e8d80357 in main oob.cpp:4\n0x502000000020 is located 0 bytes after 16-byte region [0x502000000010,0x502000000020)\nallocated by thread T0 here:\n    #0 0x7f5b1c8b6357 in operator new[](unsigned long)\n    #1 0x6031e8d802ff in main oob.cpp:3\nSUMMARY: AddressSanitizer: heap-buffer-overflow oob.cpp:4 in main`, notes: ['"WRITE of size 4": writing one int.', '"0 bytes after 16-byte region": the access is right after the end of a 16-byte (4-int) block. The off-by-one, quantified.'] },
    'Use after scope': { code: `int* p;\n{\n    int x = 7;\n    p = &x;\n}\nstd::cout << *p;`, rep: `==518==ERROR: AddressSanitizer: stack-use-after-scope on address 0x70b060900020 ...\nREAD of size 4 at 0x70b060900020 thread T0\n    #0 0x5add7ee143f9 in main scope.cpp:8\nAddress 0x70b060900020 is located in stack of thread T0 at offset 32 in frame\n    #0 0x5add7ee142f9 in main scope.cpp:2\n  This frame has 1 object(s):\n    [32, 36) 'x' (line 5) <== Memory access at offset 32 is inside this variable\nSUMMARY: AddressSanitizer: stack-use-after-scope scope.cpp:8 in main`, notes: ['ASan even names the dead variable: <code>\'x\' (line 5)</code>.', 'Stack bugs are reported with the frame\'s list of variables.'] },
  };

  defUnit({
    id: 'mem', num: 6, tier: 1, title: 'The memory model', sub: 'Stack vs heap vs static, lifetimes, new/delete, leaks, dangling pointers, reading AddressSanitizer',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Name the bug</b> (leak, use-after-free, double free, new[]/delete mismatch, out of bounds, use after scope) and the line. (2) <b>How many bytes leak</b>, in how many allocations? (3) Is this access <b>safe or dangling</b>? (4) Where does each object live: <b>stack, heap or static</b>? (5) Read an <b>AddressSanitizer</b> report.</div>
<h2>Three kinds of storage</h2>
<table><tr><th>Storage</th><th>What lives there</th><th>Created</th><th>Destroyed</th></tr>
<tr><td><b>Stack</b> (automatic)</td><td>locals, parameters</td><td>at the declaration</td><td>automatically at the closing <code>}</code> of their block / when the function returns</td></tr>
<tr><td><b>Heap</b> (dynamic, "free store")</td><td>whatever <code>new</code> creates; the elements of vector/string</td><td><code>new</code></td><td>only when someone calls <code>delete</code></td></tr>
<tr><td><b>Static</b></td><td>globals, <code>static</code> locals, string literals</td><td>before main / on first use</td><td>after main ends</td></tr></table>
<p><b>Python comparison:</b> every Python object is on the heap and freed automatically when its reference count hits zero (plus a cycle collector). C++ gives you the choice: stack objects are free and automatic; heap objects you create with <code>new</code> must be freed exactly once with <code>delete</code>, or owned by something that does it for you (vector, string, unique_ptr; units 8 and 10).</p>
${cpp(`int* p = new int(5);       // one int on the heap      -> delete p;
int* a = new int[n];       // n ints on the heap       -> delete[] a;
std::vector<int> v(n);     // same, but v frees it itself: prefer this`)}
<h2>The bug catalogue</h2>
<table><tr><th>Bug</th><th>Looks like</th><th>AddressSanitizer says</th></tr>
<tr><td>Memory leak</td><td>new without delete, or the last pointer overwritten</td><td><code>LeakSanitizer: detected memory leaks</code></td></tr>
<tr><td>Use after free</td><td>reading <code>*p</code> after <code>delete p</code> (or through a copy of p)</td><td><code>heap-use-after-free</code></td></tr>
<tr><td>Double free</td><td>delete twice through two copies of a pointer</td><td><code>attempting double-free</code></td></tr>
<tr><td>Mismatch</td><td><code>new[]</code> freed with <code>delete</code></td><td><code>alloc-dealloc-mismatch</code></td></tr>
<tr><td>Out of bounds</td><td><code>i &lt;= n</code>, index n</td><td><code>heap-buffer-overflow</code> / <code>stack-buffer-overflow</code></td></tr>
<tr><td>Use after scope / return</td><td>pointer or reference to a local that has ended</td><td><code>stack-use-after-scope</code> (or a SEGV: g++ returns null for <code>return &amp;local;</code>)</td></tr></table>
<div class="box good"><b>Bug-spotting recipe:</b> for every <code>new</code>, find its <code>delete</code> (exactly one, matching [] form, on every path). For every pointer/reference, ask: is the thing it points to still alive here? (Locals die at <code>}</code>, heap objects die at delete, vector elements move on reallocation.) For every index, check 0..size−1.</div>
<div class="box warn"><b>Undefined behavior often "works".</b> A use-after-free may print the old value; an overflow may corrupt something unrelated. Never conclude "it printed the right thing, so it's fine". Always develop with <code>-fsanitize=address,undefined -g</code>.</div>
<h2>Counting leaked bytes</h2>
<p>Bytes per element: char 1, int 4, double/long/pointers 8. <code>new int[5]</code> = 20 bytes in 1 allocation. A block leaks if, when the function ends, it was never deleted (with no pointer left to it). Overwriting the only pointer (<code>p = new ...</code>, <code>p = q</code>) leaks the old block immediately.</p>`,
    explore: [
      {
        title: 'Stack frames and the heap', desc: 'Pick a scenario and step through it. Frames are pushed on calls and destroyed on return; heap blocks stay until delete. Red = dangling or leaked.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">Scenario <select class="ms"><option value="ok">Return a heap object (correct)</option><option value="dangle">Return the address of a local</option><option value="leak">Forget to delete</option><option value="uaf">Use after free through a copy</option></select></label></div><div class="mst"></div>`;
          const st = mountStepper($('.mst', el), () => memScenario($('.ms', el).value), (tr, k, v) => { const s = tr.steps[k - 1]; v.innerHTML = `<div class="row"><div class="grow">${codeAndNarr(tr, k)}</div><div class="grow">${s ? memView(s.st) : '<p class="muted">Press Step.</p>'}</div></div>`; }, { newLabel: 'New values' });
          $('.ms', el).onchange = () => st.fresh();
        }
      },
      {
        title: 'Reading an AddressSanitizer report', desc: 'Real reports from g++ 11 (addresses shortened). The three things to find: the bug type, the line where it happened, and where the memory came from.',
        mount(el) {
          el.innerHTML = `<div class="controls"><select class="rs">${Object.keys(REPORTS).map(k => `<option>${k}</option>`).join('')}</select></div><div class="rout"></div>`;
          const draw = () => { const r = REPORTS[$('.rs', el).value]; $('.rout', el).innerHTML = `${cpp(r.code)}${sh('$ g++ -g -fsanitize=address main.cpp -o app && ./app')}${term(r.rep)}<ul>${r.notes.map(n => `<li>${n}</li>`).join('')}</ul>`; };
          $('.rs', el).onchange = draw; draw();
        }
      },
    ],
    practice: [
      {
        id: 'bug', title: 'Name the memory bug (and its line)', gen() {
          const noBug = R.chance(0.25); let t; do { t = R.pick(TEMPL)(); } while ((t.bug === 0) !== noBug);
          const code = `#include <iostream>\n#include <vector>\n\n${t.code}`;
          const lines = code.split('\n'); const off = 3;
          const parts = [mcFixed('What is wrong?', BUGS, t.bug, { fixedOrder: true })];
          if (t.line) {
            const L = t.line + off; const cand = [];
            for (let i = 1; i <= lines.length; i++) { const s = lines[i - 1].trim(); if (s && !/^[{}]$|^#include|^int main|^$/.test(s) && i !== L) cand.push(i); }
            const opts = R.shuffle([L, ...R.sample(cand, 3)]);
            parts.push(mcFixed('Which line is the bad access / the statement that loses or misuses the memory?', opts.map(x => `line ${x}`), opts.indexOf(L), { inline: true }));
          }
          return {
            prompt: cpp(code), parts,
            solution: `${cpp(code, { mark: t.line ? { [t.line + off]: 'bad' } : {} })}<p><b>${BUGS[t.bug]}${t.line ? ` (line ${t.line + off})` : ''}.</b> ${t.why}</p>`,
            verify: [t.bug === 0 ? V.out(code, t.out) : V.asan(code, ASAN[t.bug])],
          };
        }
      },
      {
        id: 'leak', title: 'Count the leaked bytes', gen() {
          const L = makeLeak();
          return {
            prompt: `${cpp(L.code)}<p class="small muted">Sizes: char 1, int 4, long 8, double 8 bytes.</p>`,
            parts: [{ type: 'fields', q: 'When the program exits, how much heap memory was never freed?', fields: [{ label: 'bytes:', w: 4, answer: String(L.bytes), check: ck.int(L.bytes) }, { label: 'allocations:', w: 3, answer: String(L.count), check: ck.int(L.count) }] }],
            solution: `<p>${L.notes.join('<br>')}</p><p>Never freed: ${L.leaked.length ? L.leaked.map(b => `${b.bytes} B`).join(' + ') + ` = <b>${L.bytes} bytes in ${L.count} allocation${L.count > 1 ? 's' : ''}</b>` : '<b>nothing</b>: every block was deleted'}. LeakSanitizer would normally print (it can occasionally miss a block whose address still lingers in a register): <code>${L.count ? `SUMMARY: AddressSanitizer: ${L.bytes} byte(s) leaked in ${L.count} allocation(s).` : '(no report)'}</code></p>`,
            // exact accounting: replace global new/delete with a tracker (LeakSanitizer can miss blocks whose address lingers in a register)
            verify: [V.out(`#include <cstdio>\n#include <cstdlib>\n#include <new>\nstatic void* P[256]; static std::size_t S[256]; static int N = 0;\nstatic void* track(std::size_t n) { void* p = std::malloc(n); P[N] = p; S[N] = n; N++; return p; }\nstatic void untrack(void* p) { for (int i = 0; i < N; i++) if (P[i] == p) { P[i] = nullptr; break; } std::free(p); }\nvoid* operator new(std::size_t n) { return track(n); }\nvoid* operator new[](std::size_t n) { return track(n); }\nvoid operator delete(void* p) noexcept { untrack(p); }\nvoid operator delete[](void* p) noexcept { untrack(p); }\nvoid operator delete(void* p, std::size_t) noexcept { untrack(p); }\nvoid operator delete[](void* p, std::size_t) noexcept { untrack(p); }\n${L.code.replace(/\n\nint main\(\) \{[\s\S]*$/, '')}\nint main() {\n    int before = N;\n    work();\n    std::size_t bytes = 0; int count = 0;\n    for (int i = before; i < N; i++) if (P[i]) { bytes += S[i]; count++; }\n    std::printf("%zu %d", bytes, count);\n}\n`, `${L.bytes} ${L.count}`, { flags: '-std=c++20 -O0 -Wno-unused-variable' })],
          };
        }
      },
      {
        id: 'life', title: 'Safe or dangling?', gen() {
          const c = lifeCase();
          const body = c.code; const full = prog(body, { pre: c.pre });
          return {
            prompt: cpp((c.pre ? c.pre + '\n\n' : '') + body), parts: [YN('Is the last line safe (well-defined)?', c.safe)],
            solution: `<p><b>${c.safe ? 'Safe.' : 'Not safe: undefined behavior.'}</b> ${c.why}</p>`,
            verify: [c.safe ? (c.out != null ? V.out(full, c.out) : V.ok(full)) : Object.assign(V.asan(full, c.asan), { dirty: true })],
          };
        }
      },
      {
        id: 'storage', title: 'Stack, heap or static?', gen() {
          const S = storageCase();
          return { prompt: cpp(S.code), parts: S.items.map(it => mcFixed(`Where does <b>${it[0]}</b> live?`, STORAGE, it[1], { fixedOrder: true })), solution: `<p>${S.items.map(it => `<b>${it[0]}</b>: ${STORAGE[it[1]]}. ${it[2]}`).join('<br>')}</p>` };
        }
      },
    ],
  });
})();
