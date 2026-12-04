/* UNIT 2 — Types & expressions: fixed-size integers, division, conversions, overflow */
(() => {
  /* ---------- usual arithmetic conversions (x86-64 Linux, LP64) ---------- */
  const TNAME = { bool: 'bool', char: 'char', short: 'short', int: 'int', unsigned: 'unsigned int', long: 'long', ulong: 'unsigned long', float: 'float', double: 'double' };
  const RANK = { int: 1, unsigned: 1, long: 2, ulong: 2 };
  const SIGNED = { int: true, long: true, unsigned: false, ulong: false };
  const promote = t => ['bool', 'char', 'short'].includes(t) ? 'int' : t;
  function arith(a, b) {
    if (a === 'double' || b === 'double') return { t: 'double', why: 'one side is double, so the other is converted to double' };
    if (a === 'float' || b === 'float') return { t: 'float', why: 'one side is float (and neither is double), so the result is float' };
    const A = promote(a), B = promote(b);
    const pre = (A !== a || B !== b) ? `integral promotion first turns ${[a, b].filter(x => promote(x) !== x).map(x => TNAME[x]).join(' and ')} into int; ` : '';
    if (A === B) return { t: A, why: pre + `both sides are ${TNAME[A]}` };
    if (SIGNED[A] === SIGNED[B]) { const t = RANK[A] >= RANK[B] ? A : B; return { t, why: pre + `same signedness, so the larger type (${TNAME[t]}) wins` }; }
    const U = SIGNED[A] ? B : A, S = SIGNED[A] ? A : B;
    if (RANK[U] >= RANK[S]) return { t: U, why: pre + `signed meets unsigned of the same or larger size, so the result is the unsigned type (${TNAME[U]}). Negative values become huge!` };
    return { t: S, why: pre + `${TNAME[S]} can hold every ${TNAME[U]} value, so the result is ${TNAME[S]}` };
  }
  const VARS = { b: 'bool', c: 'char', s: 'short', i: 'int', u: 'unsigned', l: 'long', ul: 'ulong', f: 'float', d: 'double' };
  const DECLS = `bool b = true;   char c = 'x';    short s = 2;\nint i = 3;       unsigned u = 4;  long l = 5;\nunsigned long ul = 6;  float f = 1.5f;  double d = 2.5;`;
  const LITS = { "2": 'int', "2u": 'unsigned', "2L": 'long', "2.0": 'double', "2.0f": 'float', "'a'": 'char' };
  function typeOf(tok) { return VARS[tok] || LITS[tok]; }
  /* random expression: a op b [op2 c]; returns {src, t, steps:[sentences]} */
  function randExpr() {
    const toks = [...Object.keys(VARS), ...Object.keys(LITS)];
    const ops = ['+', '-', '*', '/'];
    for (let tries = 0; tries < 50; tries++) {
      const n = R.chance(0.45) ? 3 : 2;
      const parts = R.sample(toks, n);
      if (parts.filter(p => LITS[p]).length > 1) continue; // at most one literal
      const o = [R.pick(ops), R.pick(ops)];
      const cmp = n === 2 && R.chance(0.15);
      if (cmp) return { src: `${parts[0]} < ${parts[1]}`, t: 'bool', steps: [`<code>${parts[0]} &lt; ${parts[1]}</code> is a comparison: the operands are converted to a common type to compare them, but the result is always <b>bool</b>.`], parts };
      let t = typeOf(parts[0]); const steps = []; let src = parts[0];
      if (n === 3) {
        // precedence: * and / bind tighter than + and -
        const hi = x => x === '*' || x === '/';
        if (!hi(o[0]) && hi(o[1])) {
          const r1 = arith(typeOf(parts[1]), typeOf(parts[2]));
          steps.push(`<code>${parts[1]} ${o[1]} ${parts[2]}</code> first (${o[1]} binds tighter): ${TNAME[typeOf(parts[1])]} ${o[1]} ${TNAME[typeOf(parts[2])]} → <b>${TNAME[r1.t]}</b> (${r1.why}).`);
          const r2 = arith(t, r1.t);
          steps.push(`then <code>${parts[0]} ${o[0]} (...)</code>: ${TNAME[t]} ${o[0]} ${TNAME[r1.t]} → <b>${TNAME[r2.t]}</b> (${r2.why}).`);
          return { src: `${parts[0]} ${o[0]} ${parts[1]} ${o[1]} ${parts[2]}`, t: r2.t, steps, parts };
        }
      }
      for (let k = 1; k < n; k++) {
        const r = arith(t, typeOf(parts[k]));
        steps.push(`<code>${src} ${o[k - 1]} ${parts[k]}</code>: ${TNAME[t]} ${o[k - 1]} ${TNAME[typeOf(parts[k])]} → <b>${TNAME[r.t]}</b> (${r.why}).`);
        src = `${src} ${o[k - 1]} ${parts[k]}`; t = r.t;
      }
      return { src, t, steps, parts };
    }
    return { src: 'i + d', t: 'double', steps: ['int + double → <b>double</b>.'], parts: ['i', 'd'] };
  }

  /* ---------- Python → C++ translation bank ---------- */
  const PYT = [
    () => { let t, c; do { t = R.int(7, 40); c = R.int(2, 6); } while (t % c === 0); const [T, C] = R.sample(['total', 'points', 'sum', 'marks'], 1).concat(R.sample(['count', 'n', 'games', 'k'], 1)); return { py: `${T} = ${t}\n${C} = ${c}\navg = ${T} / ${C}`, setup: `int ${T} = ${t}, ${C} = ${c};`, ok: `double avg = static_cast<double>(${T}) / ${C};`, bad: [`double avg = ${T} / ${C};`, `double avg = static_cast<double>(${T} / ${C});`, `int avg = ${T} / ${C};`], out: 'avg', val: fmtD(t / c), why: `Python 3 <code>/</code> is always true division. In C++, int / int is <b>integer</b> division (it truncates), and storing the result in a double afterwards doesn't bring the fraction back. Convert an operand <i>before</i> dividing.` }; },
    () => { const a = -R.int(7, 30), b = R.int(2, 6); if (a % b === 0) return null; return { py: `a = ${a}\nb = ${b}\nq = a // b`, setup: `int a = ${a}, b = ${b};`, inc: ['iostream', 'cmath'], ok: `int q = static_cast<int>(std::floor(static_cast<double>(a) / b));`, bad: [`int q = a / b;`, `int q = std::floor(a / b);`, `int q = -(-a / b);`], out: 'q', val: String(pydiv(a, b)), why: `Python <code>//</code> floors (rounds toward −∞): ${a} // ${b} = ${pydiv(a, b)}. C++ integer <code>/</code> truncates toward zero: ${a} / ${b} = ${cdiv(a, b)}. They differ exactly when the signs differ and the division isn't exact. <code>std::floor(a / b)</code> is too late: a / b was already truncated.` }; },
    () => { const x = R.int(3, 12); const v = R.pick(['x', 'side', 'r', 'n']); return { py: `${v} = ${x}\ny = ${v} ** 2`, setup: `int ${v} = ${x};`, ok: `int y = ${v} * ${v};`, bad: [`int y = ${v} ^ 2;`, `int y = 2 * ${v};`, `int y = ${v} * 2;`], out: 'y', val: String(x * x), why: `C++ has no <code>**</code> operator. <code>^</code> compiles but is bitwise XOR (${x} ^ 2 = ${x ^ 2}), a classic trap. Use <code>${v} * ${v}</code> (or <code>std::pow</code>, which returns a double).` }; },
    () => { const n = R.int(3, 7); const a = -R.int(n + 1, 4 * n); if (a % n === 0) return null; return { py: `a = ${a}\nr = a % ${n}`, setup: `int a = ${a};`, ok: `int r = ((a % ${n}) + ${n}) % ${n};`, bad: [`int r = a % ${n};`, `int r = (a + ${n}) % ${n};`, `int r = -a % ${n};`], out: 'r', val: String(pymod(a, n)), why: `Python's <code>%</code> takes the sign of the divisor, so the result is always in 0..${n - 1}: ${a} % ${n} = ${pymod(a, n)}. C++'s takes the sign of the dividend: ${a} % ${n} = ${cmod(a, n)}. Adding ${n} once only fixes values ≥ −${n}; the <code>((a % n) + n) % n</code> pattern always works.` }; },
    () => { const lo = R.int(0, 5), hi = lo + R.int(3, 8); const x = R.chance(0.5) ? hi + R.int(1, 5) : lo - R.int(1, 5); return { py: `lo, hi, x = ${lo}, ${hi}, ${x}\nok = lo < x < hi`, setup: `int lo = ${lo}, hi = ${hi}, x = ${x};`, ok: `bool ok = lo < x && x < hi;`, bad: [`bool ok = lo < x < hi;`, `bool ok = lo < x || x < hi;`, `bool ok = (lo < x) < hi;`], out: 'ok', val: '0', why: `Python chains comparisons. C++ doesn't: <code>lo &lt; x &lt; hi</code> means <code>(lo &lt; x) &lt; hi</code>, which compares a bool (0 or 1) with hi, so it's true here even though x=${x} is outside the range. It compiles (g++ -Wall warns). <code>std::cout</code> prints false as 0.` }; },
    () => { const v = String(R.int(10, 999)); return { py: `s = "${v}"\nn = int(s)`, setup: `std::string s = "${v}";`, ok: `int n = std::stoi(s);`, bad: [`int n = s[0] - '0';`, `int n = s.size();`, `int n = std::stoi(s[0]);`], out: 'n', val: v, why: `<code>std::stoi</code> ("string to int") parses the whole string, like <code>int(s)</code>. <code>s[0] - '0'</code> converts only the first digit (${v[0]}). <code>(int)s</code> doesn't compile: there's no conversion from string to int.` }; },
    () => { const n = R.int(10, 99); return { py: `n = ${n}\ns = "id" + str(n)`, setup: `int n = ${n};`, ok: `std::string s = "id" + std::to_string(n);`, bad: [`std::string s = "id" + n;`, `std::string s = "id" + char(n);`, `std::string s = "id" + std::string(n, '0');`], out: 's', val: 'id' + n, why: `<code>std::to_string</code> is <code>str()</code> for numbers. <code>"id" + n</code> compiles but is <b>pointer arithmetic</b>: it moves n characters past the start of the literal (undefined behavior here). <code>char(n)</code> appends the single character with code ${n}.` }; },
    () => { const n = 2 * R.int(2, 20) + 1; return { py: `n = ${n}\nhalf = n / 2`, setup: `int n = ${n};`, ok: `double half = n / 2.0;`, bad: [`double half = n / 2;`, `int half = n / 2;`, `double half = (double)(n / 2);`], out: 'half', val: fmtD(n / 2), why: `Writing the literal as <code>2.0</code> makes it a double, so the int is converted and the division is real: ${n} / 2.0 = ${n / 2}. With <code>2</code>, ${n} / 2 is integer division = ${cdiv(n, 2)}.` }; },
    () => { const e = R.pick([10, 11, 12]); return { py: `big = 10 ** ${e}`, setup: ``, ok: `long long big = ${'1' + '0'.repeat(e)}LL;`, bad: [`int big = ${'1' + '0'.repeat(e)};`, `long long big = 10 ^ ${e};`, `int big = 1e${e};`], out: 'big', val: '1' + '0'.repeat(e), why: `Python ints never overflow. A C++ <code>int</code> holds at most 2,147,483,647 (about 2×10⁹), so 10^${e} needs <code>long long</code> (64 bits, up to about 9.2×10¹⁸). <code>10 ^ ${e}</code> is XOR = ${10 ^ e}.` }; },
  ];

  const opsSign = () => { const a = R.int(5, 25) * (R.chance(0.65) ? -1 : 1); let b; do { b = R.int(2, 7) * (R.chance(0.4) ? -1 : 1); } while (a % b === 0); return [a, b]; };

  /* ---------- printing with cout: generated mini-programs ---------- */
  function coutProblem() {
    const kinds = ['intdiv', 'castdiv', 'order', 'trunc', 'charadd', 'charvar', 'bool', 'mixint', 'promote'];
    const k = R.pick(kinds);
    let a = R.int(7, 30), b = R.int(2, 6); if (a % b === 0) a++;
    let body, out, why;
    if (k === 'intdiv') { body = `int a = ${a}, b = ${b};\ndouble r = a / b;\nstd::cout << r;`; out = fmtD(cdiv(a, b)); why = `a / b is int / int = ${cdiv(a, b)} (truncated). Converting to double afterwards gives ${cdiv(a, b)}.0, and cout prints a whole double without a decimal point: <b>${out}</b>.`; }
    else if (k === 'castdiv') { body = `int a = ${a}, b = ${b};\ndouble r = static_cast<double>(a) / b;\nstd::cout << r;`; out = fmtD(a / b); why = `a is converted to double first, so this is real division: ${a / b}. cout prints doubles with 6 significant digits by default: <b>${out}</b>.`; }
    else if (k === 'order') { body = `int a = ${a}, b = ${b};\nstd::cout << a / b * 2.0 << " " << 2.0 * a / b;`; out = `${fmtD(cdiv(a, b) * 2)} ${fmtD(2 * a / b)}`; why = `Left to right. <code>a / b * 2.0</code> divides two ints first (= ${cdiv(a, b)}) and only then meets the double: ${fmtD(cdiv(a, b) * 2)}. <code>2.0 * a / b</code> makes a double first, so the division is real: ${fmtD(2 * a / b)}.`; }
    else if (k === 'trunc') { const d = (R.int(10, 99) / 10) * (R.chance(0.5) ? -1 : 1); if (Number.isInteger(d)) return coutProblem(); body = `double d = ${d.toFixed(1)};\nint n = d;\nstd::cout << n << " " << d;`; out = `${Math.trunc(d)} ${fmtD(d)}`; why = `Converting a double to int <b>truncates toward zero</b> (it does not round, and it does not floor): ${d.toFixed(1)} → ${Math.trunc(d)}. Python's int() does the same. d itself is unchanged.`; }
    else if (k === 'charadd') { const ch = R.pick(['a', 'A', 'x', '0']), n = R.int(1, 5); const code = ch.charCodeAt(0); body = `char c = '${ch}';\nstd::cout << c + ${n} << " " << char(c + ${n});`; out = `${code + n} ${String.fromCharCode(code + n)}`; why = `A char is a small integer ('${ch}' = ${code}). In <code>c + ${n}</code> it's promoted to int, so cout prints the number ${code + n}. Casting back to char prints the character '${String.fromCharCode(code + n)}'. (Python: ord() and chr().)`; }
    else if (k === 'charvar') { const ch = R.pick(['a', 'k', 'B', 'p']), n = R.int(1, 4); const code = ch.charCodeAt(0); body = `char c = '${ch}';\nc += ${n};\nstd::cout << c;`; out = String.fromCharCode(code + n); why = `<code>c += ${n}</code> stores the result back into a char, so c is still a char and cout prints it as a character: '${out}'.`; }
    else if (k === 'bool') { const x = R.int(1, 9), y = R.int(1, 9); body = `int x = ${x}, y = ${y};\nstd::cout << (x < y) << (x == y) << (x > y);`; out = `${+(x < y)}${+(x === y)}${+(x > y)}`; why = `cout prints bool as 1 or 0 (not True/False) unless you use <code>std::boolalpha</code>. The three values are written with no spaces: <b>${out}</b>.`; }
    else if (k === 'mixint') { const [p, q] = opsSign(); body = `int a = ${p}, b = ${q};\nstd::cout << a / b << " " << a % b;`; out = `${cdiv(p, q)} ${cmod(p, q)}`; why = `C++ <code>/</code> truncates toward zero (${p} / ${q} = ${cdiv(p, q)}) and <code>%</code> takes the sign of the left operand (${cmod(p, q)}). Check: ${cdiv(p, q)} × ${q} + ${cmod(p, q)} = ${p}.`; }
    else { const x = R.int(3, 9); body = `short s = ${x};\nauto t = s * 2;\nstd::cout << sizeof(s) << " " << sizeof(t);`; out = '2 4'; why = `short is 2 bytes, but arithmetic on short first promotes it to int, so <code>s * 2</code> is an int and <code>auto</code> deduces int (4 bytes).`; }
    return { body, out, why };
  }

  /* ---------- overflow: defined or undefined? ---------- */
  function overflowCase() {
    const C = [
      () => ({ body: `int x = 2147483647;\nx = x + 1;\nstd::cout << x;`, ub: true, wrap: '-2147483648', why: `int is signed, and signed overflow is <b>undefined behavior</b>: the compiler may assume it never happens. It often looks like wrap-around to −2147483648, but optimized code can do anything. UBSan reports "signed integer overflow".` }),
      () => ({ body: `unsigned int u = 4294967295;\nu = u + 1;\nstd::cout << u;`, ub: false, wrap: '0', why: `Unsigned arithmetic is defined to wrap modulo 2³². 4294967295 + 1 = <b>0</b>.` }),
      () => { const k = R.int(1, 9); return { body: `unsigned int u = ${k};\nu = u - ${k + 1};\nstd::cout << u;`, ub: false, wrap: String(UINT_MAX), why: `Unsigned values can't be negative; ${k} − ${k + 1} wraps to 2³² − 1 = <b>${UINT_MAX}</b>. Defined, but almost always a bug.` }; },
      () => { const x = R.pick([50000, 60000, 70000]); return { body: `int x = ${x};\nint y = x * x;\nstd::cout << y;`, ub: true, wrap: String(i32(x * x)), why: `${x}² = ${x * x} doesn't fit in an int (max 2147483647). Signed overflow is <b>undefined behavior</b>.` }; },
      () => { const x = R.pick([50000, 60000, 70000]); return { body: `int x = ${x};\nlong long y = x * x;\nstd::cout << y;`, ub: true, wrap: String(i32(x * x)), why: `The trap: <code>x * x</code> is computed as <b>int</b> (both operands are int) and overflows <i>before</i> the result is converted to long long. Undefined behavior. Fix: <code>static_cast&lt;long long&gt;(x) * x</code>.` }; },
      () => { const x = R.pick([50000, 60000, 70000]); return { body: `int x = ${x};\nlong long y = static_cast<long long>(x) * x;\nstd::cout << y;`, ub: false, wrap: String(x * x), why: `One operand is long long, so the multiplication happens in 64 bits: ${x * x}. No overflow.` }; },
      () => ({ body: `int x = -2147483647 - 1;\nx = -x;\nstd::cout << x;`, ub: true, ubk: 'negation of -2147483648 cannot be represented', wrap: '-2147483648', why: `INT_MIN is −2147483648 but INT_MAX is only 2147483647, so −INT_MIN doesn't fit. <b>Undefined behavior</b>.` }),
      () => ({ body: `short s = 32767;\ns = s + 1;\nstd::cout << s;`, ub: false, wrap: '-32768', why: `No overflow happens in the arithmetic: s is promoted to int and 32767 + 1 = 32768 fits in an int. Storing 32768 back into a short is a narrowing <i>conversion</i>, which C++20 defines as wrapping: <b>−32768</b>. (Before C++20 it was implementation-defined, and g++ always wrapped.)` }),
      () => { const k = R.int(2, 9); return { body: `long long big = 2147483647;\nbig = big + ${k};\nstd::cout << big;`, ub: false, wrap: String(2147483647 + k), why: `long long is 64 bits, so ${2147483647 + k} fits easily. No overflow.` }; },
    ];
    for (let t = 0; t < 20; t++) { const want = R.chance(0.5); const c = R.pick(C)(); if (c.ub === want) return c; }
    return C[0]();
  }

  /* ---------- signed/unsigned traps ---------- */
  function unsignedCase() {
    const k = R.pick(['cmp', 'cmp', 'sub', 'size']);
    if (k === 'cmp') {
      const neg = R.chance(0.5); const a = neg ? -R.int(1, 9) : R.int(0, 9), b = R.int(1, 9);
      const res = neg ? 0 : +(a < b);
      return { body: `int a = ${a};\nunsigned int b = ${b};\nstd::cout << (a < b);`, out: String(res), why: neg ? `Comparing int with unsigned int converts the int to <b>unsigned</b> (same size, unsigned wins). ${a} becomes ${u32(a)}, which is not less than ${b}, so this prints <b>0</b> even though ${a} &lt; ${b} mathematically. g++ -Wall warns: "comparison of integer expressions of different signedness".` : `a is non-negative, so converting it to unsigned keeps its value: ${a} &lt; ${b} is ${a < b}, printed as ${res}. (With a negative a this would go wrong.)` };
    }
    if (k === 'sub') { const a = R.int(1, 9), b = R.int(1, 12); return { body: `unsigned int x = ${a};\nx -= ${b};\nstd::cout << x;`, out: String(u32(a - b)), why: a >= b ? `${a} − ${b} = ${a - b}, no wrap.` : `${a} − ${b} is negative, which an unsigned can't hold: it wraps modulo 2³² to 4294967296 − ${b - a} = <b>${u32(a - b)}</b>.` }; }
    const n = R.int(0, 4), m = R.int(1, 5);
    const big = n >= m ? String(n - m) : (18446744073709551616n - BigInt(m - n)).toString();
    return { body: `std::vector<int> v(${n});\nstd::cout << v.size() - ${m};`, out: big, why: n >= m ? `v.size() is ${n}, so the result is ${n - m}.` : `<code>v.size()</code> returns <code>size_t</code> (unsigned long, 64 bits). ${n} − ${m} wraps to 2⁶⁴ − ${m - n} = <b>${big}</b>. This is why <code>for (int i = 0; i &lt; v.size() - 1; i++)</code> runs (almost) forever on an empty vector.` };
  }

  /* ---------- explore helpers ---------- */
  const BITTYPES = { int8: { bits: 8, signed: true, name: 'int8_t' }, uint8: { bits: 8, signed: false, name: 'uint8_t' }, int32: { bits: 32, signed: true, name: 'int32_t (int)' }, uint32: { bits: 32, signed: false, name: 'uint32_t (unsigned int)' } };

  defUnit({
    id: 'types', num: 2, tier: 1, title: 'Types & expressions', sub: 'Fixed-size integers, int vs double division, % with negatives, conversions, signed/unsigned, overflow',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Predict the output</b> of a few lines of arithmetic: integer division, <code>%</code> with negatives, int↔double conversions, chars as numbers, how cout prints doubles and bools. (2) What is the <b>type</b> of an expression? (3) <b>Signed vs unsigned</b> traps: what does this comparison or subtraction print? (4) <b>Defined or undefined</b>: is this overflow wrap-around or undefined behavior? (5) <b>Translate</b> a Python line to C++ that gives the same answer.</div>
<h2>The types (x86-64 Linux)</h2>
<table><tr><th>Type</th><th>Size</th><th>Range</th><th>Python analogue</th></tr>
<tr><td><code>bool</code></td><td>1</td><td>true/false (prints as 1/0)</td><td>bool</td></tr>
<tr><td><code>char</code></td><td>1</td><td>−128..127 (a small integer that prints as a character)</td><td>a 1-char str + ord()</td></tr>
<tr><td><code>short</code></td><td>2</td><td>−32768..32767</td><td rowspan="4">int (but Python ints never overflow)</td></tr>
<tr><td><code>int</code></td><td>4</td><td>−2,147,483,648..2,147,483,647 (≈ ±2.1×10⁹)</td></tr>
<tr><td><code>long</code>, <code>long long</code></td><td>8</td><td>≈ ±9.2×10¹⁸</td></tr>
<tr><td><code>unsigned int</code> / <code>size_t</code></td><td>4 / 8</td><td>0..2³²−1 / 0..2⁶⁴−1, never negative</td></tr>
<tr><td><code>float</code> / <code>double</code></td><td>4 / 8</td><td>~7 / ~16 significant digits</td><td>float (= C++ double)</td></tr></table>
<h2>Division and remainder</h2>
<table><tr><th></th><th>Python</th><th>C++ (both operands int)</th></tr>
<tr><td><code>7 / 2</code></td><td>3.5 (always true division)</td><td><b>3</b> (integer division)</td></tr>
<tr><td><code>-7 / 2</code> vs <code>-7 // 2</code></td><td><code>-7 // 2</code> = −4 (floors toward −∞)</td><td><code>-7 / 2</code> = <b>−3</b> (truncates toward 0)</td></tr>
<tr><td><code>-7 % 2</code></td><td>1 (sign of the divisor)</td><td><b>−1</b> (sign of the dividend)</td></tr></table>
<p>In both languages <code>(a / b) * b + a % b == a</code>, which is how you derive one from the other.</p>
<div class="box good"><b>Expression recipe:</b> (1) Apply precedence (<code>* / %</code> before <code>+ -</code>, then comparisons, then <code>&amp;&amp;</code>, <code>||</code>), left to right within a level. (2) At each operator, find the operand types: bool/char/short become <b>int</b> first; if either side is double → double; else if one is unsigned of the same or larger size → <b>unsigned</b>. (3) Do int / int as integer division. (4) Converting double → int truncates toward 0. (5) Print: bool as 1/0, char as a character, double with 6 significant digits and no trailing zeros (<code>4.0</code> prints as <code>4</code>, <code>1.0/3</code> as <code>0.333333</code>).</div>
<div class="box warn"><b>Traps.</b> <code>double r = a / b;</code> with int a, b loses the fraction <i>before</i> the assignment. <code>x ^ 2</code> is XOR, not a power. <code>lo &lt; x &lt; hi</code> compiles but means <code>(lo &lt; x) &lt; hi</code>. Comparing a negative int with an unsigned (including <code>v.size()</code>) converts the int to a huge unsigned. <code>v.size() - 1</code> on an empty vector is 18446744073709551615. <b>Signed overflow is undefined behavior</b> (not wrap-around); unsigned overflow wraps. <code>long long y = x * x;</code> still overflows in <code>int</code> first.</div>
<h2>Declaring variables</h2>
${cpp(`int count = 0;            // type first; must be declared before use
double ratio{0.5};        // brace init: refuses narrowing (int n{2.5}; is an error)
auto total = count * 2;   // type deduced from the initializer: int
const int max_hp = 100;   // can't be changed afterwards
int x;                    // NOT zero: an uninitialized local holds garbage`)}
<p class="small muted">Python names have no fixed type; a C++ variable is a typed box whose type never changes. Assigning a double to an int variable converts (truncates); it does not change the variable's type.</p>`,
    explore: [
      {
        title: 'Division: C++ vs Python', desc: 'Drag a and b. Watch where C++ (truncate toward 0) and Python (floor toward −∞) disagree: only when the signs differ and the division is not exact.',
        mount(el) {
          el.innerHTML = `<div class="controls">${slider('a', -20, 20, -7)}${slider('b', -6, 6, 2)}</div><div class="dout"></div>`;
          let a = -7, b = 2;
          const draw = () => {
            if (b === 0) { $('.dout', el).innerHTML = '<p class="bad">Division by zero: in C++ integer division by zero is undefined behavior (it usually crashes with "Floating point exception"). Python raises ZeroDivisionError.</p>'; return; }
            const same = cdiv(a, b) === pydiv(a, b);
            const q = a / b, lo = Math.min(-5, Math.floor(q) - 1), hi = Math.max(5, Math.ceil(q) + 1), W = 520, sc = x => 20 + (x - lo) / (hi - lo) * (W - 40);
            let svg = `<svg viewBox="0 0 ${W} 70" class="graph" width="${W}"><line x1="20" y1="35" x2="${W - 20}" y2="35" style="stroke:var(--edge)"/>`;
            for (let t = lo; t <= hi; t++) svg += `<line x1="${sc(t)}" y1="30" x2="${sc(t)}" y2="40" style="stroke:var(--edge)"/><text x="${sc(t)}" y="54" style="font-size:11px;fill:var(--muted)">${t}</text>`;
            svg += `<circle cx="${sc(q)}" cy="35" r="5" style="fill:var(--accent)"/><text x="${sc(q)}" y="14" style="font-size:11px;fill:var(--accent)">${(+q.toFixed(3))}</text>`;
            svg += `<circle cx="${sc(cdiv(a, b))}" cy="35" r="7" style="fill:none;stroke:var(--good);stroke-width:3"/><circle cx="${sc(pydiv(a, b))}" cy="35" r="10" style="fill:none;stroke:var(--pink);stroke-width:2;stroke-dasharray:3 2"/></svg>`;
            $('.dout', el).innerHTML = `<div class="sbs"><table class="tbl"><tr><th>C++</th><th>value</th></tr><tr><td><code>${a} / ${b}</code></td><td><b>${cdiv(a, b)}</b></td></tr><tr><td><code>${a} % ${b}</code></td><td><b>${cmod(a, b)}</b></td></tr><tr><td><code>${a} / ${b}.0</code></td><td>${fmtD(a / b)}</td></tr></table>
              <table class="tbl"><tr><th>Python</th><th>value</th></tr><tr><td><code>${a} // ${b}</code></td><td><b>${pydiv(a, b)}</b></td></tr><tr><td><code>${a} % ${b}</code></td><td><b>${pymod(a, b)}</b></td></tr><tr><td><code>${a} / ${b}</code></td><td>${pyFloat(a / b)}</td></tr></table></div>
              ${svg}<p class="small">Blue dot = exact quotient. <span class="good">Green ring</span> = C++ (toward 0). <span style="color:var(--pink)">Pink dashed ring</span> = Python (toward −∞).</p>
              <p>${same ? `<span class="good">Same quotient in both languages</span> (${a % b === 0 ? 'exact division' : 'signs agree, so truncating and flooring agree'}).` : `<span class="bad">They differ:</span> the exact quotient ${(+q.toFixed(3))} is negative and not whole, so truncating (C++) and flooring (Python) go different ways. The remainders differ too, so that quotient × b + remainder = a in each language: C++ ${cdiv(a, b)}×${b}+(${cmod(a, b)}) = ${a}, Python ${pydiv(a, b)}×${b}+${pymod(a, b)} = ${a}.`}</p>`;
          };
          const [la, lb] = $$('label', el);
          bindSlider(la, v => { a = v; draw(); }); bindSlider(lb, v => { b = v; draw(); }); draw();
        }
      },
      {
        title: 'Bits: the same pattern, signed vs unsigned', desc: 'An integer is a fixed number of bits. Press +1 and −1 and watch the value wrap at the edges. The pink bit is the sign bit for signed types (two\'s complement).',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">Type <select class="bt">${Object.entries(BITTYPES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}</select></label><button class="btn sm bm">−1</button><button class="btn sm bp">+1</button><button class="btn sm bmax">max</button><button class="btn sm bmin">min</button><button class="btn sm bz">0</button></div><div class="bout"></div>`;
          let T = BITTYPES.int8, pat = 127n, note = '';
          const mask = () => (1n << BigInt(T.bits)) - 1n;
          const sval = p => (p >> BigInt(T.bits - 1)) & 1n ? p - (1n << BigInt(T.bits)) : p;
          const val = p => T.signed ? sval(p) : p;
          const draw = () => {
            const bits = pat.toString(2).padStart(T.bits, '0');
            $('.bout', el).innerHTML = `<div class="bits">${[...bits].map((b, i) => `${i && i % 8 === 0 ? '<span class="gap"></span>' : ''}<span class="${b === '1' ? 'one' : ''} ${i === 0 && T.signed ? 'sign' : ''}">${b}</span>`).join('')}</div>
              <p>As <b>${T.name}</b>: <b style="font-size:1.2em">${val(pat)}</b> · the same bits read as ${T.signed ? 'unsigned' : 'signed'}: ${T.signed ? pat : sval(pat)}</p><p class="small">${note}</p>`;
          };
          const step = d => {
            const before = val(pat); pat = (pat + BigInt(d)) & mask(); const after = val(pat);
            const wrapped = (d > 0 && after < before) || (d < 0 && after > before);
            note = !wrapped ? '' : T.signed
              ? (T.bits === 32 ? `<span class="bad">Wrapped from ${before} to ${after}. For int this is signed overflow: undefined behavior in C++. Don't rely on the wrap.</span>` : `Wrapped from ${before} to ${after}. For int8_t, the arithmetic happens in int (no overflow) and the conversion back to int8_t wraps; that conversion is defined in C++20.`)
              : `Wrapped from ${before} to ${after}: unsigned arithmetic is defined to wrap modulo 2^${T.bits}.`;
            draw();
          };
          $('.bt', el).onchange = e => { T = BITTYPES[e.target.value]; pat = T.signed ? (1n << BigInt(T.bits - 1)) - 1n : mask(); note = 'Starting at the maximum value. Press +1.'; draw(); };
          $('.bp', el).onclick = () => step(1); $('.bm', el).onclick = () => step(-1);
          $('.bmax', el).onclick = () => { pat = T.signed ? (1n << BigInt(T.bits - 1)) - 1n : mask(); note = ''; draw(); };
          $('.bmin', el).onclick = () => { pat = T.signed ? 1n << BigInt(T.bits - 1) : 0n; note = ''; draw(); };
          $('.bz', el).onclick = () => { pat = 0n; note = ''; draw(); };
          note = 'Starting at the maximum int8_t. Press +1.'; draw();
        }
      },
      {
        title: 'What type is this expression?', desc: 'Each step applies one operator and says which conversion rule decided the result type. Variables are declared as shown.',
        mount(el) {
          mountStepper(el, () => { const e = randExpr(); return { code: DECLS + `\n\nauto r = ${e.src};`, steps: e.steps.map((m, i) => ({ line: 5, msg: m + (i === e.steps.length - 1 ? ` So <code>r</code> is <b>${TNAME[e.t]}</b>.` : '') })), intro: 'Press Step to apply the first operator.' }; },
            (tr, k, v) => { v.innerHTML = codeAndNarr(tr, k); }, { newLabel: 'New expression' });
        }
      },
    ],
    practice: [
      {
        id: 'divmod', title: 'Division & % with negatives: C++ vs Python', gen() {
          const [a, b] = opsSign();
          const src = `int a = ${a}, b = ${b};\nstd::cout << a / b << " " << a % b;`;
          return {
            prompt: `<div class="sbs">${cpp(src, { label: 'C++' })}${py(`a, b = ${a}, ${b}\nprint(a // b, a % b)`, { label: 'Python' })}</div>`,
            parts: [{ type: 'fields', q: 'What does each program print?', fields: [{ label: 'C++:', w: 8, answer: `${cdiv(a, b)} ${cmod(a, b)}`, check: ck.toks(`${cdiv(a, b)} ${cmod(a, b)}`) }, { label: 'Python:', w: 8, answer: `${pydiv(a, b)} ${pymod(a, b)}`, check: ck.toks(`${pydiv(a, b)} ${pymod(a, b)}`) }], format: 'two numbers separated by a space' }],
            solution: `<p>Exact quotient ${a}/${b} = ${(a / b).toFixed(3)}. C++ truncates toward 0 → <b>${cdiv(a, b)}</b>, remainder ${a} − ${cdiv(a, b)}×${b < 0 ? `(${b})` : b} = <b>${cmod(a, b)}</b> (sign of the dividend). Python floors → <b>${pydiv(a, b)}</b>, remainder ${a} − ${pydiv(a, b)}×${b < 0 ? `(${b})` : b} = <b>${pymod(a, b)}</b> (sign of the divisor).</p>`,
            verify: [V.out(prog(src), `${cdiv(a, b)} ${cmod(a, b)}`)],
          };
        }
      },
      {
        id: 'cout', title: 'Predict the output (int, double, char, bool)', gen() {
          const c = coutProblem();
          return { prompt: cpp(c.body), parts: [{ type: 'fields', q: 'What does it print?', format: 'exactly what cout prints (spaces between values only where the code prints " ")', fields: [{ label: '', w: 16, answer: c.out, check: ck.out(c.out) }] }], solution: `<p>Prints <code>${esc(c.out)}</code>. ${c.why}</p>`, verify: [V.out(prog(c.body), c.out)] };
        }
      },
      {
        id: 'etype', title: 'Type of an expression', gen() {
          const e = randExpr();
          const all = Object.values(TNAME);
          const near = [TNAME[promote(typeOf(e.parts[0]))], ...e.parts.map(p => TNAME[typeOf(p)]), 'int', 'double', 'unsigned int', 'long'];
          const ds = [...new Set(near.filter(x => x !== TNAME[e.t]))].concat(R.shuffle(all.filter(x => x !== TNAME[e.t])));
          const opts = [...new Set(ds)].slice(0, 3);
          const T = { bool: 'bool', char: 'char', short: 'short', int: 'int', unsigned: 'unsigned int', long: 'long', ulong: 'unsigned long', float: 'float', double: 'double' }[e.t];
          return {
            prompt: cpp(DECLS),
            parts: [mcPart(`What is the type of <code>${e.src}</code>?`, `<code>${TNAME[e.t]}</code>`, opts.map(o => `<code>${o}</code>`))],
            solution: `<p>${e.steps.join('<br>')}</p><p>Result: <b>${TNAME[e.t]}</b>.</p>`,
            verify: [V.ok(`#include <type_traits>\nint main() {\n${indent(DECLS)}\n    static_assert(std::is_same_v<decltype(${e.src}), ${T}>);\n    (void)b; (void)c; (void)s; (void)i; (void)u; (void)l; (void)ul; (void)f; (void)d;\n}\n`, { flags: '-std=c++20 -fsyntax-only', norun: true })],
          };
        }
      },
      {
        id: 'unsigned', title: 'Signed/unsigned traps', gen() {
          const c = unsignedCase();
          return { prompt: cpp(c.body), parts: [{ type: 'fields', q: 'What does it print?', fields: [{ label: '', w: 22, answer: c.out, check: ck.out(c.out) }] }], solution: `<p>Prints <code>${c.out}</code>. ${c.why}</p>`, verify: [V.out(prog(c.body), c.out, { flags: '-std=c++20 -O0 -g -fsanitize=address,undefined' })] };
        }
      },
      {
        id: 'overflow', title: 'Overflow: defined or undefined?', gen() {
          const c = overflowCase();
          const opts = [`Prints ${c.wrap}`, 'Undefined behavior (signed overflow)'];
          return {
            prompt: cpp(c.body), parts: [mcFixed('What happens?', opts, c.ub ? 1 : 0, { fixedOrder: true })],
            solution: `<p><b>${c.ub ? 'Undefined behavior.' : 'Prints ' + c.wrap + '.'}</b> ${c.why}</p>`,
            verify: [c.ub ? V.ub(prog(c.body), c.ubk || 'signed integer overflow') : V.out(prog(c.body), c.wrap)],
          };
        }
      },
      {
        id: 'pytrans', title: 'Translate Python → C++', gen() {
          let t = null; for (let g = 0; g < 30 && !t; g++) t = R.pick(PYT)();
          return {
            prompt: `${py(t.py, { label: 'Python' })}`,
            parts: [mcPart(`Which C++ line computes the same <code>${t.out}</code>${t.setup ? ', given <code>' + esc(t.setup) + '</code>' : ''}?`, `<code>${esc(t.ok)}</code>`, t.bad.map(x => `<code>${esc(x)}</code>`))],
            solution: `<p><code>${esc(t.ok)}</code> gives ${esc(t.val)}.</p><p>${t.why}</p>`,
            verify: [V.out(prog(`${t.setup}\n${t.ok}\nstd::cout << ${t.out};`, { inc: t.inc || ['iostream', 'string'] }), t.val)],
          };
        }
      },
    ],
  });
})();
