/* UNIT 3 — Control flow & functions: loops, switch, scope, pass by value/reference, overloading */
(() => {
  /* ---------- loop generator + simulator (shared by Explore and Practice) ---------- */
  function makeLoop() {
    for (let tries = 0; tries < 200; tries++) {
      const down = R.chance(0.3);
      const start = down ? R.int(10, 20) : R.int(0, 5);
      const stepK = R.pick(down ? ['-=1', '-=2', '-=3'] : ['+=1', '+=2', '+=3', '*=2']);
      if (stepK === '*=2' && start === 0) continue;
      const end = down ? R.int(0, start - 4) : start + R.int(5, 16);
      const cmp = down ? R.pick(['>', '>=']) : R.pick(['<', '<=']);
      const M = R.int(2, 4); const useCont = R.chance(0.75); const useBreak = R.chance(0.5);
      const K = useBreak ? (down ? R.int(end + 1, start - 1) : R.int(start + 1, end - 1)) : null;
      const breakCmp = down ? '<' : '>';
      const stepSrc = stepK === '*=2' ? 'i *= 2' : `i ${stepK.slice(0, 2)} ${stepK.slice(2)}`;
      const lines = [`for (int i = ${start}; i ${cmp} ${end}; ${stepSrc}) {`];
      const L = {}; let ln = 2;
      if (useCont) { L.cont = ln++; lines.push(`    if (i % ${M} == 0) continue;`); }
      if (useBreak) { L.brk = ln++; lines.push(`    if (i ${breakCmp} ${K}) break;`); }
      L.print = ln++; lines.push(`    std::cout << i << " ";`);
      lines.push('}');
      // simulate
      const steps = [], out = []; let i = start, body = 0, contHit = 0, brkHit = 0, guard = 0;
      const cond = x => cmp === '<' ? x < end : cmp === '<=' ? x <= end : cmp === '>' ? x > end : x >= end;
      const upd = x => stepK === '*=2' ? x * 2 : stepK[0] === '+' ? x + +stepK.slice(2) : x - +stepK.slice(2);
      steps.push({ line: 1, msg: `Initialize <code>i = ${start}</code>. (i exists only inside the loop.)`, out: [] });
      for (; guard < 60; guard++) {
        if (!cond(i)) { steps.push({ line: 1, msg: `Check <code>i ${cmp} ${end}</code> with i = ${i}: <b>false</b>, so the loop ends.`, out: out.slice() }); break; }
        steps.push({ line: 1, msg: `Check <code>i ${cmp} ${end}</code> with i = ${i}: true, so run the body.`, out: out.slice() });
        body++;
        let skip = false;
        if (useCont && i % M === 0) { contHit++; steps.push({ line: L.cont, msg: `${i} % ${M} == 0, so <b>continue</b>: skip the rest of the body and jump to the update (<code>${stepSrc}</code>).`, out: out.slice() }); skip = true; }
        else if (useCont) steps.push({ line: L.cont, msg: `${i} % ${M} = ${i % M}, not 0: keep going.`, out: out.slice() });
        if (!skip && useBreak) {
          const b = breakCmp === '>' ? i > K : i < K;
          if (b) { brkHit++; steps.push({ line: L.brk, msg: `${i} ${breakCmp} ${K}, so <b>break</b>: leave the loop immediately (no update, no more checks).`, out: out.slice() }); break; }
          steps.push({ line: L.brk, msg: `${i} ${breakCmp} ${K} is false: keep going.`, out: out.slice() });
        }
        if (!skip) { out.push(i); steps.push({ line: L.print, msg: `Print ${i}.`, out: out.slice() }); }
        const ni = upd(i); steps.push({ line: 1, msg: `Update <code>${stepSrc}</code>: i goes from ${i} to ${ni}.`, out: out.slice() }); i = ni;
      }
      if (guard >= 60 || out.length < 2 || out.length > 9) continue;
      if (useCont && !contHit) continue;
      if (useBreak && !brkHit) continue;
      return { code: lines.join('\n'), steps, out: out.join(' '), body, start, end, cmp, stepSrc };
    }
    return makeLoop();
  }

  /* ---------- switch with fall-through ---------- */
  function makeSwitch() {
    const labels = R.sample([1, 2, 3, 4, 5, 6, 7], R.int(3, 4)).sort((a, b) => a - b);
    const letters = R.sample(['a', 'b', 'c', 'd', 'e', 'f', 'g'], labels.length + 1);
    const cases = labels.map((v, k) => ({ v, out: R.chance(0.2) ? '' : letters[k], brk: R.chance(0.45) }));
    const hasDef = R.chance(0.6);
    // a label must be followed by a statement (an empty last case before '}' is an error before C++23)
    const last = cases[cases.length - 1]; if (!hasDef && !last.out && !last.brk) last.brk = true;
    const x =R.chance(0.8) ? R.pick(labels) : R.pick([0, 8, 9].concat([1, 2, 3, 4, 5, 6, 7].filter(z => !labels.includes(z))));
    const lines = [`int x = ${x};`, 'switch (x) {']; const lineOf = [];
    cases.forEach(c => { lineOf.push(lines.length + 1); lines.push(`    case ${c.v}:${c.out ? ` std::cout << "${c.out}";` : ''}${c.brk ? ' break;' : ''}`); });
    let defLine = null; if (hasDef) { defLine = lines.length + 1; lines.push(`    default: std::cout << "${letters[labels.length]}";`); }
    lines.push('}');
    // simulate
    let out = '', steps = [{ line: 2, msg: `Evaluate x = ${x} and jump to the matching label.` }];
    let k = cases.findIndex(c => c.v === x);
    if (k < 0) {
      if (hasDef) { out = letters[labels.length]; steps.push({ line: defLine, msg: `No case ${x}, so jump to <b>default</b> and print "${out}".` }); }
      else steps.push({ line: lines.length, msg: `No case ${x} and no default: the whole switch is skipped.` });
    } else {
      for (; k < cases.length; k++) {
        const c = cases[k]; out += c.out;
        steps.push({ line: lineOf[k], msg: `${k === cases.findIndex(q => q.v === x) ? `Jump to <code>case ${c.v}</code>.` : `<b>Fall through</b> into <code>case ${c.v}</code> (labels are just entry points, not walls).`} ${c.out ? `Print "${c.out}".` : 'Nothing to print.'}${c.brk ? ' <b>break</b>: leave the switch.' : ' No break, so keep going.'}` });
        if (c.brk) break;
      }
      if (k === cases.length && hasDef) { out += letters[labels.length]; steps.push({ line: defLine, msg: `Still no break, so fall into <b>default</b> too and print "${letters[labels.length]}".` }); }
    }
    return { code: lines.join('\n'), steps, out, x };
  }

  /* ---------- pass by value / reference ---------- */
  function makePass() {
    const kinds = R.shuffle(['int', 'int&', 'vec', 'vec&', R.pick(['int', 'int&'])]).slice(0, R.int(3, 4));
    if (!kinds.includes('int&') && !kinds.includes('vec&')) kinds[0] = R.pick(['int&', 'vec&']);
    if (!kinds.includes('int') && !kinds.includes('vec')) kinds[kinds.length - 1] = R.pick(['int', 'vec']);
    const pnames = ['a', 'b', 'c', 'd'], anames = ['p', 'q', 'r', 's'];
    const params = kinds.map((k, i) => ({ k, p: pnames[i], arg: anames[i], init: k.startsWith('int') ? R.int(1, 9) : R.int(1, 3), add: R.int(1, 5), pyRebind: R.chance(0.4) }));
    const sig = params.map(x => ({ 'int': 'int ', 'int&': 'int& ', 'vec': 'std::vector<int> ', 'vec&': 'std::vector<int>& ' }[x.k] + x.p)).join(', ');
    const body = params.map(x => x.k.startsWith('int') ? `    ${x.p} += ${x.add};` : `    ${x.p}.push_back(${x.add});`).join('\n');
    const decl = params.map(x => x.k.startsWith('int') ? `int ${x.arg} = ${x.init};` : `std::vector<int> ${x.arg}(${x.init}, 0);   // ${x.init} zeros`).join('\n');
    const show = params.map(x => x.k.startsWith('int') ? x.arg : `${x.arg}.size()`);
    const code = `void f(${sig}) {\n${body}\n}\n\nint main() {\n${indent(decl)}\n    f(${params.map(x => x.arg).join(', ')});\n    std::cout << ${show.join(' << " " << ')};\n}`;
    const after = params.map(x => x.k === 'int&' ? x.init + x.add : x.k === 'int' ? x.init : x.k === 'vec&' ? x.init + 1 : x.init);
    const pyBody = params.map(x => x.k.startsWith('int') ? `    ${x.p} += ${x.add}` : x.pyRebind ? `    ${x.p} = ${x.p} + [${x.add}]` : `    ${x.p}.append(${x.add})`).join('\n');
    const pyCode = `def f(${params.map(x => x.p).join(', ')}):\n${pyBody}\n\n${params.map(x => x.k.startsWith('int') ? `${x.arg} = ${x.init}` : `${x.arg} = [0] * ${x.init}`).join('\n')}\nf(${params.map(x => x.arg).join(', ')})`;
    const pyChanged = params.map((x, i) => i).filter(i => !params[i].k.startsWith('int') && !params[i].pyRebind);
    return { params, code, after, show, pyCode, pyChanged };
  }

  /* ---------- overload resolution (verified with g++) ---------- */
  const OSETS = [
    { sigs: ['int', 'double'], calls: [['5', 0], ['5.0', 1], ['5.0f', 1, 'float → double is a promotion, an exact-enough match'], ["'a'", 0, 'char → int is a promotion'], ['true', 0, 'bool → int is a promotion'], ['5L', -1, 'long → int and long → double are both conversions of the same rank'], ['5u', -1, 'unsigned → int and unsigned → double are both plain conversions']] },
    { sigs: ['int', 'long'], calls: [['5', 0], ['5L', 1], ["'a'", 0, 'char → int is a promotion; char → long is only a conversion'], ['5.0', -1, 'double → int and double → long are both conversions'], ['5u', -1, 'unsigned → int and unsigned → long are both conversions']] },
    { sigs: ['bool', 'std::string'], calls: [['"hi"', 0, 'a string literal is a const char*; pointer → bool is a <i>standard</i> conversion, which beats the user-defined conversion to std::string. A famous trap'], ['std::string("hi")', 1], ['1', 0, 'int → bool is a standard conversion; there is no int → string conversion']] },
    { sigs: ['double', 'std::string'], calls: [['"hi"', 1, 'only std::string can be made from a const char*'], ['3', 0, 'int → double is a standard conversion'], ["'x'", 0, 'char → double is a standard conversion; a single char does not convert to std::string']] },
    { sigs: ['int', 'char'], calls: [["'a'", 1], ['97', 0], ["'a' + 1", 0, "'a' + 1 is an int (char is promoted before the addition)"], ['1.5', -1, 'double → int and double → char are both conversions']] },
    { sigs: ['int&', 'const int&'], pre: 'int x = 1;\nconst int cx = 2;', calls: [['x', 0, 'a modifiable int binds best to int&'], ['cx', 1, 'a const int cannot bind to int&'], ['5', 1, 'a temporary (rvalue) cannot bind to a non-const reference'], ['x + 1', 1, 'x + 1 is a temporary']] },
  ];
  const sigLabel = s => `f(${s})`;

  /* ---------- scope & shadowing ---------- */
  function makeScope() {
    for (let t = 0; t < 50; t++) {
      let x = R.int(1, 9); const x0 = x; const lines = [`int x = ${x};`]; const notes = []; let shadow = 0, eff = 0;
      const n = R.int(3, 4);
      for (let s = 0; s < n; s++) {
        const k = R.pick(['shadow', 'shadow', 'assign', 'temp', 'ifshadow', 'for']);
        const a = R.int(1, 9), b = R.int(1, 4);
        if (k === 'shadow') { lines.push(`{`, `    int x = ${a};`, `    x += ${b};`, `}`); notes.push(`The block declares a <b>new</b> x (= ${a + b} at the end) that shadows the outer one and dies at <code>}</code>. Outer x stays ${x}.`); shadow++; }
        else if (k === 'assign') { lines.push(`{`, `    x = x + ${a};`, `}`); notes.push(`No declaration, so <code>x</code> is the outer x: ${x} + ${a} = ${x + a}.`); x += a; eff++; }
        else if (k === 'temp') { lines.push(`{`, `    int y = x * ${b};`, `    x = y - ${a};`, `}`); notes.push(`y is local to the block; x (outer) becomes ${x} × ${b} − ${a} = ${x * b - a}.`); x = x * b - a; eff++; }
        else if (k === 'ifshadow') { const th = R.int(0, 12); lines.push(`if (x > ${th}) {`, `    int x = ${a};`, `    std::cout << x << " ";`, `}`); if (x > th) notes.push(`${x} &gt; ${th}, so the block runs: its own x = ${a} is printed. Outer x is untouched.`); else notes.push(`${x} &gt; ${th} is false, so the block is skipped.`); shadow++; lines.__print = (lines.__print || []); lines.__print.push(x > th ? a : null); }
        else { lines.push(`for (int i = 0; i < ${b}; i++) {`, `    x += ${a};`, `}`); notes.push(`The loop adds ${a} to the outer x ${b} time${b > 1 ? 's' : ''}: ${x} → ${x + a * b}.`); x += a * b; eff++; }
      }
      if (!shadow || !eff) continue;
      lines.push(`std::cout << x;`);
      const printed = (lines.__print || []).filter(v => v != null);
      return { code: lines.join('\n'), out: [...printed, x].join(' '), notes, x0 };
    }
    return makeScope();
  }

  /* ---------- Python range → C++ for ---------- */
  function rangeSeq(a, b, s) { const r = []; if (s > 0) for (let i = a; i < b && r.length < 30; i += s) r.push(i); else for (let i = a; i > b && r.length < 30; i += s) r.push(i); return r; }
  function forSeq(init, cmp, end, step) { const r = []; let i = init, g = 0; const c = x => ({ '<': x < end, '<=': x <= end, '>': x > end, '>=': x >= end }[cmp]); while (c(i) && g++ < 30) { r.push(i); i += step; } return g >= 30 ? null : r; }
  const forSrc = (init, cmp, end, step) => `for (int i = ${init}; i ${cmp} ${end}; ${step > 0 ? `i += ${step}` : `i -= ${-step}`})`.replace('i += 1)', 'i++)').replace('i -= 1)', 'i--)');

  defUnit({
    id: 'flow', num: 3, tier: 1, title: 'Control flow & functions', sub: 'for/while, switch fall-through, block scope, pass by value vs reference, overloading',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Trace a loop</b> with <code>continue</code>/<code>break</code>: what's printed, how many times the body runs. (2) <b>switch</b> with missing <code>break</code>s: what's printed? (3) <b>Scope</b>: which x does this line see? (4) <b>Pass by value vs reference</b>: what does the caller see afterwards, and how is Python different? (5) <b>Which overload</b> is called (or is the call ambiguous)? (6) Translate a Python <code>range</code> loop to a C++ <code>for</code>.</div>
<h2>Loops: Python → C++</h2>
<table><tr><th>Python</th><th>C++</th></tr>
<tr><td><code>for i in range(a, b):</code></td><td><code>for (int i = a; i &lt; b; i++)</code></td></tr>
<tr><td><code>for i in range(a, b, -2):</code></td><td><code>for (int i = a; i &gt; b; i -= 2)</code></td></tr>
<tr><td><code>for x in v:</code> (read)</td><td><code>for (int x : v)</code> or <code>for (const auto&amp; x : v)</code></td></tr>
<tr><td><code>for x in v:</code> (modify elements)</td><td><code>for (auto&amp; x : v)</code>: without &amp;, x is a <b>copy</b></td></tr>
<tr><td><code>for i, x in enumerate(v):</code></td><td><code>for (size_t i = 0; i &lt; v.size(); i++) { auto&amp; x = v[i]; ... }</code></td></tr>
<tr><td><code>while cond:</code></td><td><code>while (cond) { ... }</code>, plus <code>do { ... } while (cond);</code> (body runs at least once)</td></tr></table>
<div class="box good"><b>for-loop trace recipe:</b> init once → [check condition → body → update] repeat. <code>continue</code> jumps to the <b>update</b> (in a for loop) then the check; <code>break</code> leaves immediately. Write a column for i and a column for output.</div>
<h2>switch</h2>
${cpp(`switch (x) {          // x must be an integer, char or enum (not a string!)
    case 1: a(); break;
    case 2:               // no break: falls through into case 3
    case 3: b(); break;
    default: c();
}`)}
<p>A case label is just an <b>entry point</b>. Execution continues downwards, through other labels, until a <code>break</code> or the closing brace.</p>
<h2>Scope</h2>
<p>A variable lives from its declaration to the closing <code>}</code> of the block it's in. A declaration in an inner block with the same name <b>shadows</b> the outer one (a new, separate variable). Python has no block scope: a variable assigned inside an <code>if</code> or <code>for</code> still exists after it.</p>
<h2>Functions and parameters</h2>
<table><tr><th>Parameter</th><th>What the function gets</th><th>Caller sees changes?</th><th>Use for</th></tr>
<tr><td><code>int a</code>, <code>std::vector&lt;int&gt; v</code></td><td>a <b>copy</b> (the whole vector is copied!)</td><td>No</td><td>small values you'll modify locally</td></tr>
<tr><td><code>int&amp; a</code>, <code>std::vector&lt;int&gt;&amp; v</code></td><td>an <b>alias</b> of the caller's variable</td><td>Yes</td><td>"output" parameters</td></tr>
<tr><td><code>const std::vector&lt;int&gt;&amp; v</code></td><td>an alias you can't modify</td><td>(can't change)</td><td>large inputs, read-only (the default for strings, vectors)</td></tr></table>
<div class="box warn"><b>Python is different:</b> Python passes a reference to the object. <code>v.append(9)</code> inside a function <b>is</b> visible to the caller (the list was shared), but <code>v = v + [9]</code> or <code>n += 1</code> rebinds the local name only and is <b>not</b>. In C++, passing a vector by value copies it, so even <code>push_back</code> is invisible to the caller.</div>
<p>A function must be <b>declared before it's called</b> (a prototype like <code>int area(int w, int h);</code> is enough). Functions with the same name but different parameter types are <b>overloads</b>; the compiler picks the best match at compile time: exact match &gt; promotion (char/bool/short → int, float → double) &gt; standard conversion (int ↔ double, pointer → bool, ...) &gt; user-defined conversion (const char* → std::string). Two equally good candidates → <b>ambiguous</b>, a compile error.</p>`,
    explore: [
      {
        title: 'Loop tracer', desc: 'Step through a for loop. Each step is one check, body line or update. Watch where continue jumps (to the update, not to the top).',
        mount(el) {
          mountStepper(el, () => { const L = makeLoop(); return { code: L.code, steps: L.steps, intro: 'Press Step to run the initialization.' }; },
            (tr, k, v) => { const s = tr.steps[k - 1]; v.innerHTML = codeAndNarr(tr, k) + `<p><b>Output so far:</b> <code>${s ? s.out.join(' ') || '(nothing)' : '(nothing)'}</code></p>`; }, { newLabel: 'New loop' });
        }
      },
      {
        title: 'Pass by value vs by reference', desc: 'Watch the stack. A by-value parameter gets its own box (a copy); a reference parameter has no box of its own: it is another name for the caller\'s box.',
        mount(el) {
          mountStepper(el, () => {
            const P = makePass();
            const code = P.code; const lines = code.split('\n');
            const callLine = lines.findIndex(l => l.trim().startsWith('f(')) + 1;
            const main = P.params.map(x => ({ name: x.arg, type: x.k.startsWith('int') ? 'int' : 'vector<int>', val: x.k.startsWith('int') ? x.init : `size ${x.init}` }));
            const st = () => ({ frames: [{ fn: 'main', slots: main.map(s => Object.assign({}, s)) }] });
            const steps = [];
            const mainCopy = () => main.map(s => Object.assign({}, s));
            steps.push({ line: callLine, msg: 'main has created its variables and is about to call f.', state: { frames: [{ fn: 'main', slots: mainCopy() }] } });
            const fslots = P.params.map((x, i) => x.k.endsWith('&') ? null : { name: x.p, type: x.k === 'int' ? 'int' : 'vector<int>', val: x.k === 'int' ? x.init : `size ${x.init}` });
            const withAlias = () => { const m = mainCopy(); P.params.forEach((x, i) => { if (x.k.endsWith('&')) { m[i].alias = `${x.p} in f`; m[i].color = i % 5; } }); return m; };
            steps.push({ line: 1, msg: `Call f. By-value parameters (${P.params.filter(x => !x.k.endsWith('&')).map(x => x.p).join(', ') || 'none'}) get <b>copies</b> in f's frame. Reference parameters (${P.params.filter(x => x.k.endsWith('&')).map(x => x.p).join(', ') || 'none'}) are just new names for main's variables: no new box.`, state: { frames: [{ fn: 'main', slots: withAlias() }, { fn: 'f', slots: P.params.map((x, i) => fslots[i] ? Object.assign({}, fslots[i]) : { name: x.p, type: x.k.replace('vec', 'vector<int>'), ptr: { to: x.arg, color: i % 5 } }) }] } });
            P.params.forEach((x, i) => {
              if (x.k.endsWith('&')) { main[i].val = x.k === 'int&' ? main[i].val + x.add : `size ${x.init + 1}`; }
              else fslots[i].val = x.k === 'int' ? fslots[i].val + x.add : `size ${x.init + 1}`;
              const m = withAlias(); if (x.k.endsWith('&')) m[i].cls = 'chg';
              const fs = P.params.map((y, j) => fslots[j] ? Object.assign({}, fslots[j], j === i ? { cls: 'chg' } : {}) : { name: y.p, type: y.k.replace('vec', 'vector<int>'), ptr: { to: y.arg, color: j % 5 } });
              steps.push({ line: 2 + i, msg: x.k.endsWith('&') ? `<code>${x.p}</code> is a reference to main's <code>${x.arg}</code>, so this changes <b>${x.arg}</b> directly.` : `<code>${x.p}</code> is f's own copy; main's <code>${x.arg}</code> is unaffected.`, state: { frames: [{ fn: 'main', slots: m }, { fn: 'f', slots: fs }] } });
            });
            steps.push({ line: callLine + 1, msg: `f returns and its frame (with the copies) is destroyed. main prints: <code>${P.after.join(' ')}</code>.`, state: { frames: [{ fn: 'main', slots: mainCopy() }] } });
            return { code, steps };
          }, (tr, k, v) => { const s = tr.steps[k - 1] || tr.steps[0]; v.innerHTML = `<div class="row"><div class="grow">${codeAndNarr(tr, k)}</div><div class="grow">${memView(s.state)}</div></div>`; }, { newLabel: 'New function' });
        }
      },
      {
        title: 'switch fall-through', desc: 'Labels are entry points, not walls. Step to see execution fall through until a break.',
        mount(el) {
          mountStepper(el, () => { const S = makeSwitch(); return { code: S.code, steps: S.steps.map((s, i) => Object.assign({}, s, { msg: s.msg + (i === S.steps.length - 1 ? ` Output: <code>${S.out || '(nothing)'}</code>.` : '') })) }; },
            (tr, k, v) => { v.innerHTML = codeAndNarr(tr, k); }, { newLabel: 'New switch' });
        }
      },
    ],
    practice: [
      {
        id: 'loop', title: 'Trace a for loop (continue / break)', gen() {
          const L = makeLoop();
          return {
            prompt: cpp(L.code),
            parts: [{ type: 'fields', q: 'What does it print?', format: 'numbers separated by spaces', fields: [{ label: '', w: 24, answer: L.out, check: ck.toks(L.out) }] }, { type: 'fields', q: 'How many times does the loop body start?', fields: [{ label: '', w: 3, answer: String(L.body), check: ck.int(L.body) }] }],
            solution: `<p>${L.steps.filter(s => /continue|break|Print|false/.test(s.msg)).map(s => s.msg).join('<br>')}</p><p>Output: <code>${L.out}</code>; the body started ${L.body} times (once per true check).</p>`,
            verify: [V.out(prog(L.code), L.out)],
          };
        }
      },
      {
        id: 'switch', title: 'switch with fall-through', gen() {
          const S = makeSwitch();
          return { prompt: cpp(S.code), parts: [{ type: 'fields', q: 'What does it print?', format: 'the letters with no spaces, or "nothing"', fields: [{ label: '', w: 8, answer: S.out || 'nothing', check: s => S.out ? s.trim() === S.out : /^\s*(nothing|none|-|)\s*$/i.test(s) }] }], solution: `<p>${S.steps.map(s => s.msg).join('<br>')}</p><p>Output: <code>${S.out || '(nothing)'}</code></p>`, verify: [V.out(prog(S.code), S.out)] };
        }
      },
      {
        id: 'pass', title: 'Pass by value vs reference (C++ vs Python)', gen() {
          const P = makePass();
          return {
            prompt: `${cpp(P.code)}`,
            parts: [
              { type: 'fields', q: 'What does main print?', format: 'numbers separated by spaces', fields: P.params.map((x, i) => ({ label: `<code>${P.show[i]}</code>`, w: 3, answer: String(P.after[i]), check: ck.int(P.after[i]) })) },
              { type: 'multi', q: `Now the Python version. After the call, which of the caller's variables changed?${py(P.pyCode)}`, options: P.params.map(x => `<code>${x.arg}</code>`), answer: P.pyChanged },
            ],
            solution: `<p><b>C++:</b> ${P.params.map((x, i) => `<code>${x.arg}</code> → ${x.k.endsWith('&') ? `passed by reference, so f's change is visible (${P.after[i]})` : `passed by value: f changed its own copy, main's stays ${P.after[i]}`}`).join('; ')}.</p><p><b>Python:</b> ints are immutable, so <code>+=</code> just rebinds the local name. <code>.append</code> mutates the shared list object (visible to the caller); <code>v = v + [...]</code> builds a <b>new</b> list and rebinds the local name (not visible). Changed: ${P.pyChanged.map(i => P.params[i].arg).join(', ') || 'none'}.</p>`,
            verify: [V.out(`#include <iostream>\n#include <vector>\n${P.code}\n`, P.after.join(' '))],
          };
        }
      },
      {
        id: 'rangefor', title: 'Range-for: copy or reference?', gen() {
          const v = [R.int(1, 9), R.int(1, 9), R.int(1, 9)]; const m = R.int(2, 5);
          const kind = R.pick(['auto', 'auto&', 'const auto&', 'int', 'index']);
          const loop = kind === 'index' ? `for (size_t i = 0; i < v.size(); i++) {\n    int x = v[i];\n    x *= ${m};\n}` : `for (${kind} x : v) {\n    x *= ${m};\n}`;
          const body = `std::vector<int> v = {${v.join(', ')}};\n${loop}\nfor (int x : v) std::cout << x << " ";`;
          const orig = v.join(' '), mult = v.map(z => z * m).join(' ');
          const opts = [orig, mult, 'Does not compile'];
          const ans = kind === 'auto&' ? 1 : kind === 'const auto&' ? 2 : 0;
          return {
            prompt: cpp(body), parts: [mcFixed('What happens?', opts.map((o, i) => i < 2 ? `Prints <code>${o}</code>` : o), ans, { fixedOrder: true })],
            solution: `<p>${kind === 'auto&' ? '<code>auto&amp; x</code> is a reference to each element, so multiplying x changes the vector.' : kind === 'const auto&' ? '<code>const auto&amp; x</code> is a read-only reference: <code>x *= ...</code> is a compile error ("assignment of read-only reference").' : kind === 'index' ? '<code>int x = v[i];</code> copies the element into x; changing x does not change v. (Use <code>v[i] *= ...</code> or <code>int&amp; x = v[i];</code>.)' : `<code>${kind} x</code> is a <b>copy</b> of each element. Changing the copy leaves the vector alone (Python's <code>for x in v: x *= ${m}</code> doesn't change the list either).`}</p>`,
            verify: [ans === 2 ? V.fails(prog(body), 'read-only') : V.out(prog(body), ans === 1 ? mult : orig)],
          };
        }
      },
      {
        id: 'overload', title: 'Which overload is called?', gen() {
          const S = R.pick(OSETS); const calls = R.sample(S.calls, Math.min(3, S.calls.length));
          const defs = S.sigs.map(s => `void f(${s}) { std::cout << "f(${s})"; }`).join('\n');
          const opts = [...S.sigs.map(s => `<code>${esc(sigLabel(s))}</code>`), 'Compile error (ambiguous call)'];
          const pre = S.pre ? S.pre + '\n' : '';
          return {
            prompt: `${cpp(defs)}${S.pre ? `<p>In main:</p>${cpp(S.pre)}` : ''}`,
            parts: calls.map(c => mcFixed(`<code>f(${esc(c[0])});</code>`, opts, c[1] < 0 ? opts.length - 1 : c[1], { fixedOrder: true })),
            solution: `<p>${calls.map(c => `<code>f(${esc(c[0])})</code> → ${c[1] < 0 ? '<b>ambiguous</b>' : `<b>${esc(sigLabel(S.sigs[c[1]]))}</b>`}${c[2] ? ': ' + c[2] : c[1] >= 0 ? ': exact match' : ''}.`).join('<br>')}</p><p class="small muted">Ranking: exact match &gt; promotion &gt; standard conversion &gt; user-defined conversion. A tie between the best two is ambiguous.</p>`,
            verify: calls.map(c => { const src = `#include <iostream>\n#include <string>\n${defs}\nint main() {\n${indent(pre)}    f(${c[0]});\n${S.pre ? '    (void)x; (void)cx;\n' : ''}}\n`; return c[1] < 0 ? V.fails(src, 'ambiguous') : V.out(src, `f(${S.sigs[c[1]]})`); }),
          };
        }
      },
      {
        id: 'scope', title: 'Block scope & shadowing', gen() {
          const S = makeScope();
          return { prompt: cpp(S.code), parts: [{ type: 'fields', q: 'What does it print?', format: 'numbers separated by spaces', fields: [{ label: '', w: 14, answer: S.out, check: ck.toks(S.out) }] }], solution: `<p>Start: x = ${S.x0}.<br>${S.notes.join('<br>')}</p><p>Output: <code>${S.out}</code></p>`, verify: [V.out(prog(S.code), S.out, { flags: '-std=c++20 -O0 -g -fsanitize=address,undefined -Wall' })] };
        }
      },
      {
        id: 'range', title: 'Python range → C++ for', gen() {
          for (let t = 0; t < 100; t++) {
            const neg = R.chance(0.4); const s = neg ? -R.int(1, 3) : R.int(1, 3);
            const a = neg ? R.int(8, 20) : R.int(0, 6), b = neg ? R.int(-2, a - 4) : a + R.int(4, 12);
            const want = rangeSeq(a, b, s); if (want.length < 2) continue;
            const ok = forSrc(a, neg ? '>' : '<', b, s);
            const cands = [[a, neg ? '>=' : '<=', b, s], [a, neg ? '<' : '>', b, s], [neg ? a - 1 : a + 1, neg ? '>' : '<', b, s], [a, neg ? '>' : '<', b, -s], [b, neg ? '<' : '>', a, -s]];
            const ds = []; for (const c of R.shuffle(cands)) { const seq = forSeq(...c); if (seq && seq.join() !== want.join() && seq.length) ds.push(forSrc(...c)); }
            if (ds.length < 3) continue;
            const pyName = R.pick(['i', 'k', 'j']);
            return {
              prompt: py(`for ${pyName} in range(${a}, ${b}${s !== 1 ? ', ' + s : ''}):\n    print(${pyName}, end=" ")`, { label: 'Python' }),
              parts: [mcPart(`Which C++ loop visits exactly the same values? <span class="small muted">(Python prints <code>${want.join(' ')}</code>)</span>`, `<code>${esc(ok)}</code>`, ds.slice(0, 3).map(x => `<code>${esc(x)}</code>`))],
              solution: `<p><code>range(a, b, s)</code> starts at a, stops <b>before</b> b, and with a negative step counts down, so the condition is <code>i ${neg ? '&gt;' : '&lt;'} ${b}</code> (strict). ${ds.slice(0, 3).map(x => { const m = x.match(/int i = (-?\d+); i ([<>=]+) (-?\d+); i(\+\+|--| \+= \d+| -= \d+)/); const st = m[4] === '++' ? 1 : m[4] === '--' ? -1 : (m[4].includes('+') ? 1 : -1) * +m[4].replace(/\D/g, ''); return `<code>${esc(x)}</code> gives ${(forSeq(+m[1], m[2], +m[3], st) || []).join(' ') || '(nothing)'}`; }).join('; ')}.</p>`,
              verify: [V.out(prog(`${ok} {\n    std::cout << i << " ";\n}`), want.join(' '))],
            };
          }
        }
      },
    ],
  });
})();
