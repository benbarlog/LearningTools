// Checks answer keys against a REAL compiler: dumps every generator's verify records,
// compiles and runs them with g++ (ASan + UBSan) inside WSL, and compares.
// Usage: node test/gxx_verify.js [instancesPerGenerator=25] [unitId|genId] [--distro=Ubuntu-22.04]
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { UNITS, SYNTAX, prog } = require('./load')();
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const K = +args[0] || 25, only = args[1];
const distro = (process.argv.find(a => a.startsWith('--distro=')) || '--distro=Ubuntu-22.04').split('=')[1];
const out = path.join(__dirname, 'out', 'cases');
fs.rmSync(path.join(__dirname, 'out'), { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const DEF = '-std=c++20 -O0 -g -Wall -Wextra -fsanitize=address,undefined -fno-omit-frame-pointer';
const cases = [];
for (const u of UNITS) for (const g of u.practice) {
  if (only && u.id !== only && g.id !== only) continue;
  for (let i = 0; i < K; i++) {
    const p = g.gen();
    (p.verify || []).forEach((v, j) => {
      const id = `${g.id.replace(/\W/g, '_')}__${i}_${j}`;
      const dir = path.join(out, id); fs.mkdirSync(dir);
      if (v.src) fs.writeFileSync(path.join(dir, v.main || 'main.cpp'), v.src);
      for (const [f, s] of Object.entries(v.files || {})) fs.writeFileSync(path.join(dir, f), s);
      fs.writeFileSync(path.join(dir, 'flags'), v.flags || DEF);
      if (v.compile === false || v.norun) fs.writeFileSync(path.join(dir, 'norun'), '');
      if (v.args) fs.writeFileSync(path.join(dir, 'args'), v.args.join('\n') + '\n');
      cases.push({ id, g: g.id, v });
    });
  }
}
// the syntax reference's examples: each must compile cleanly and print exactly the output shown
for (const s of SYNTAX) {
  if (!s.ex || (only && only !== 'syntax' && only !== 'syntax.' + s.id)) continue;
  const id = `syntax_${s.id}`, dir = path.join(out, id); fs.mkdirSync(dir);
  const src = s.ex.full ? s.ex.cpp + '\n' : prog(s.ex.cpp, { inc: ['iostream', 'string', 'vector', ...(s.ex.inc || [])] });
  fs.writeFileSync(path.join(dir, 'main.cpp'), src);
  fs.writeFileSync(path.join(dir, 'flags'), DEF + ' -Werror');
  cases.push({ id, g: 'syntax.' + s.id, v: { src, stdout: s.ex.out } });
}
const wslPath = p => '/mnt/' + p[0].toLowerCase() + p.slice(2).replace(/\\/g, '/');
const script = `#!/usr/bin/env bash
cd "${wslPath(out)}"
export ASAN_OPTIONS=detect_leaks=1:detect_stack_use_after_return=1:alloc_dealloc_mismatch=1
export UBSAN_OPTIONS=print_stacktrace=0
one() {
  cd "$1"
  g++ $(cat flags) $(ls *.cpp) -o prog 2> cerr; echo $? > cst
  if [ -x prog ] && [ ! -f norun ]; then A=(); [ -f args ] && mapfile -t A < args; timeout 10 ./prog "\${A[@]}" > sout 2> serr; echo $? > ext; fi
  rm -f prog
}
export -f one
ls -d */ | xargs -P 12 -I{} bash -c 'one {}'
`;
fs.writeFileSync(path.join(__dirname, 'out', 'run.sh'), script);
console.log(`compiling ${cases.length} programs with g++ in WSL (${distro})...`);
const t0 = Date.now();
const r = cp.spawnSync('wsl', ['-d', distro, '--', 'bash', wslPath(path.join(__dirname, 'out', 'run.sh'))], { encoding: 'utf8', maxBuffer: 1 << 26 });
if (r.status !== 0) { console.log('WSL run failed', r.stderr); process.exit(2); }
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const rd = (id, f) => { try { return fs.readFileSync(path.join(out, id, f), 'utf8').replace(/[‘’]/g, "'"); } catch (e) { return null; } };
const norm = s => String(s).trim().split(/\s+/).join(' ');
const bad = {}, okCount = {};
for (const c of cases) {
  const v = c.v, cst = +rd(c.id, 'cst'), cerr = rd(c.id, 'cerr') || '';
  const sout = rd(c.id, 'sout'), serr = rd(c.id, 'serr') || '', ext = rd(c.id, 'ext');
  const probs = [];
  if (v.compile === false) {
    if (cst === 0) probs.push('expected a compile error, but it compiled');
    else if (v.cerr && !cerr.includes(v.cerr)) probs.push(`compile error lacks "${v.cerr}": ${cerr.split('\n').filter(l => /error/.test(l)).slice(0, 2).join(' / ')}`);
  } else {
    if (cst !== 0) probs.push('failed to compile: ' + cerr.split('\n').filter(l => /error/.test(l)).slice(0, 3).join(' / '));
    else {
      if (v.warn && !cerr.includes(v.warn)) probs.push(`expected warning "${v.warn}"`);
      if (!v.norun) {
        const sanit = /ERROR: (Address|Leak)Sanitizer|runtime error:/.test(serr);
        if (v.stdout != null && norm(sout) !== norm(v.stdout)) probs.push(`stdout "${norm(sout).slice(0, 120)}" != expected "${norm(v.stdout).slice(0, 120)}"`);
        if (v.asan && !serr.includes(v.asan)) probs.push(`expected sanitizer report "${v.asan}", stderr: ${serr.split('\n').filter(l => /ERROR|SUMMARY/.test(l)).slice(0, 2).join(' / ') || '(clean)'}`);
        if (v.ub && !serr.includes('runtime error: ' + v.ub)) probs.push(`expected UBSan "${v.ub}", stderr: ${serr.split('\n').filter(l => /runtime error/.test(l)).slice(0, 1).join('') || '(clean)'}`);
        if (!v.asan && !v.ub && !v.dirty && sanit) probs.push('unexpected sanitizer report: ' + serr.split('\n').filter(l => /ERROR|runtime error|SUMMARY/.test(l)).slice(0, 2).join(' / '));
        if (v.exit != null && +ext !== v.exit) probs.push(`exit ${ext && ext.trim()} != expected ${v.exit}`);
        if (v.exit == null && !v.asan && !v.ub && !v.dirty && ext != null && +ext !== 0) probs.push(`nonzero exit ${ext.trim()}: ${serr.split('\n').slice(0, 2).join(' / ')}`);
        if (v.serr && !serr.includes(v.serr)) probs.push(`stderr lacks "${v.serr}"`);
      }
    }
  }
  if (probs.length) (bad[c.g] = bad[c.g] || []).push({ id: c.id, probs });
  else okCount[c.g] = (okCount[c.g] || 0) + 1;
}
const gens = [...new Set(cases.map(c => c.g))];
let nbad = 0;
for (const g of gens) {
  const b = bad[g] || [];
  console.log(`${b.length ? 'FAIL' : 'ok  '} ${g.padEnd(22)} ${okCount[g] || 0} passed${b.length ? `, ${b.length} failed` : ''}`);
  b.slice(0, 3).forEach(x => console.log(`       ${x.id}: ${x.probs.join('; ')}`));
  nbad += b.length;
}
console.log(nbad ? `${nbad} mismatch(es); cases kept in test/out/cases` : `ALL ${cases.length} PROGRAMS MATCH THEIR KEYS`);
process.exit(nbad ? 1 : 0);
