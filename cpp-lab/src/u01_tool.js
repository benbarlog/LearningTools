/* UNIT 1 — The toolchain on Linux: preprocess, compile, link, run */
(() => {
  const STAGES = ['Preprocessor', 'Compiler', 'Linker', 'Runtime (the program itself)'];
  const PLAIN = '-std=c++20 -O0'; // no sanitizers: shows what a plain build does at runtime
  const fnNames = ['square', 'area', 'parse', 'scale', 'clamp', 'mix', 'step', 'score', 'tally', 'wrap'];
  const hdrNames = ['geometry', 'utils', 'mathx', 'parser', 'config', 'stats', 'shapes', 'grid'];
  const varNames = ['count', 'total', 'width', 'limit', 'speed', 'depth', 'value', 'level'];

  /* ---------- error-message bank: every entry carries a program that really produces it ---------- */
  const ERRS = [
    { st: 0, make: () => { const h = R.pick(hdrNames); return { msg: `main.cpp:2:10: fatal error: ${h}.h: No such file or directory\n    2 | #include "${h}.h"\n      |          ^~~~~~~~~~~\ncompilation terminated.`, why: `<code>#include</code> is handled by the preprocessor, which could not find <code>${h}.h</code>. Nothing was compiled.`, fix: `Fix the file name, or tell g++ where the header lives with <code>-I dir</code>`, wrong: ['Add the missing .cpp file to the g++ command', 'Declare the functions from the header before main', 'Recompile with -fsanitize=address'], v: V.fails(`#include <iostream>\n#include "${h}.h"\nint main() { return 0; }\n`, 'No such file or directory') }; } },
    { st: 0, make: () => { const h = R.pick(['vectr', 'iostram', 'strng', 'algoritm']); return { msg: `main.cpp:1:10: fatal error: ${h}: No such file or directory\n    1 | #include <${h}>\n      |          ^~~~~~~~\ncompilation terminated.`, why: `A misspelled standard header. The preprocessor looks for a file named <code>${h}</code> and stops when it isn't found.`, fix: `Spell the header correctly`, wrong: ['Link with -l' + h, 'Add using namespace std;', 'Install a newer compiler'], v: V.fails(`#include <${h}>\nint main() { return 0; }\n`, 'No such file or directory') }; } },
    { st: 0, make: () => { const h = R.pick(hdrNames); return { msg: `In file included from main.cpp:3:\n${h}.h:5:10: fatal error: ${h}_impl.h: No such file or directory\n    5 | #include "${h}_impl.h"\n      |          ^~~~~~~~~~~~~~~~\ncompilation terminated.`, why: `A header that <code>${h}.h</code> itself includes is missing. Includes are pasted in recursively by the preprocessor, which reports the chain ("In file included from").`, fix: `Make <code>${h}_impl.h</code> findable (correct path or <code>-I dir</code>)`, wrong: ['Remove the #include line from main.cpp and declare nothing', 'Add -c to the command', 'Rename main.cpp'], v: { files: { 'main.cpp': `#include <iostream>\n\n#include "${h}.h"\nint main() { return 0; }\n`, [`${h}.h`]: `#pragma once\n\n\n\n#include "${h}_impl.h"\n` }, compile: false, cerr: 'No such file or directory' } }; } },
    { st: 1, make: () => { const v = R.pick(varNames); return { msg: `main.cpp: In function 'int main()':\nmain.cpp:4:12: error: '${v}' was not declared in this scope\n    4 |     return ${v} * 2;\n      |            ^~~~~`, why: `Every name must be declared before use. Checking names and types is the compiler's job.`, fix: `Declare <code>${v}</code> (with its type) before using it`, wrong: ['Add #include "' + v + '.h"', 'Link with -l' + v, 'Define ' + v + ' after main'], v: V.fails(`int main() {\n    int unused = 0;\n    (void)unused;\n    return ${v} * 2;\n}\n`, 'was not declared in this scope') }; } },
    { st: 1, make: () => { const v = R.pick(varNames); return { msg: `main.cpp: In function 'int main()':\nmain.cpp:3:16: error: expected ',' or ';' before 'return'\n    3 |     int ${v} = 1\n      |                ^\n      |                ;\n    4 |     return ${v};\n      |     ~~~~~~`, why: `A missing semicolon is a syntax error, found by the compiler while parsing. g++ even shows the fix-it (<code>;</code>).`, fix: `Add the missing <code>;</code> at the end of the declaration`, wrong: ['Add a missing #include', 'Put the code in a separate .cpp file', 'Link with -lstdc++'], v: V.fails(`int main() {\n    int ${v} = 1\n    return ${v};\n}\n`, "expected ',' or ';' before 'return'") }; } },
    { st: 1, make: () => ({ msg: `main.cpp: In function 'int main()':\nmain.cpp:4:13: error: cannot convert 'std::string' {aka 'std::__cxx11::basic_string&lt;char&gt;'} to 'int' in initialization\n    4 |     int n = s;\n      |             ^\n      |             |\n      |             std::string {aka std::__cxx11::basic_string&lt;char&gt;}`.replace(/&lt;/g, '<').replace(/&gt;/g, '>'), why: `A type error: there is no automatic conversion from a string to an int (in Python, <code>int(s)</code> is explicit too). Types are checked at compile time.`, fix: `Convert explicitly with <code>std::stoi(s)</code>`, wrong: ['Cast it with (int)s', 'Add #include <cstdlib>', 'Declare n as auto and keep the code'], v: V.fails(`#include <string>\nint main() {\n    std::string s = "42";\n    int n = s;\n    return n;\n}\n`, 'cannot convert') }) },
    { st: 1, make: () => { const f = R.pick(fnNames); return { msg: `main.cpp: In function 'int main()':\nmain.cpp:6:${f.length + 5}: error: no matching function for call to '${f}(std::string&amp;)'\nmain.cpp:2:6: note: candidate: 'void ${f}(int)'\nmain.cpp:2:${f.length + 7}: note:   no known conversion for argument 1 from 'std::string' to 'int'\nmain.cpp:3:6: note: candidate: 'void ${f}(double)'\nmain.cpp:3:${f.length + 7}: note:   no known conversion for argument 1 from 'std::string' to 'double'`.replace(/&amp;/g, '&'), why: `The call matches no declared overload: a <code>std::string</code> converts to neither int nor double. Overloads and argument types are checked by the compiler. g++ lists every candidate it tried and why each failed.`, fix: `Convert first (<code>std::stoi(s)</code>), or add an overload taking a string`, wrong: ['Define ' + f + ' in another .cpp file', 'Add -std=c++20', 'Include the header twice'], v: V.fails(`#include <string>\nvoid ${f}(int) {}\nvoid ${f}(double) {}\nint main() {\n    std::string s = "12";\n    ${f}(s);\n}\n`, 'no matching function for call to') }; } },
    { st: 1, make: () => ({ msg: `main.cpp: In function 'int main()':\nmain.cpp:2:10: error: 'cout' is not a member of 'std'\n    2 |     std::cout << "hi\\n";\n      |          ^~~~\nmain.cpp:1:1: note: 'std::cout' is defined in header '&lt;iostream&gt;'; did you forget to '#include &lt;iostream&gt;'?`.replace(/&lt;/g, '<').replace(/&gt;/g, '>'), why: `The fix is an #include, but the <b>error comes from the compiler</b>: the preprocessor had nothing to complain about (no #include line was wrong), and then the compiler met a name it had never seen declared.`, fix: `Add <code>#include &lt;iostream&gt;</code>`, wrong: ['Link with -liostream', 'Write using namespace std;', 'Add -I/usr/include'], v: V.fails(`int main() {\n    std::cout << "hi\\n";\n}\n`, "'cout' is not a member of 'std'") }) },
    { st: 1, make: () => { const v = R.pick(varNames); return { msg: `main.cpp: In function 'int main()':\nmain.cpp:3:${v.length + 6}: error: assignment of read-only variable '${v}'\n    3 |     ${v} = 4;\n      |     ${'~'.repeat(v.length)}^~~`, why: `Assigning to a <code>const</code> variable is rejected by the compiler. Python has no const, so this check has no Python equivalent.`, fix: `Drop <code>const</code> or don't modify it`, wrong: ['Add -fpermissive at link time', 'Use a pointer to change it', 'Move the variable to a header'], v: V.fails(`int main() {\n    const int ${v} = 3;\n    ${v} = 4;\n    return ${v};\n}\n`, 'assignment of read-only variable') }; } },
    { st: 1, make: () => { const f = R.pick(fnNames); return { msg: `main.cpp: In function 'int main()':\nmain.cpp:2:12: error: '${f}' was not declared in this scope\n    2 |     return ${f}(3);\n      |            ^${'~'.repeat(f.length - 1)}`, why: `<code>${f}</code> is defined <i>below</i> main. C++ reads top to bottom, so a function must be declared (a prototype is enough) before its first call. Python resolves names when the line runs, so order doesn't matter there.`, fix: `Put a declaration <code>int ${f}(int);</code> above main (or move the definition up)`, wrong: ['Link the program with -l' + f, 'Make ' + f + ' static', 'Add a missing #include <functional>'], v: V.fails(`int main() {\n    return ${f}(3);\n}\nint ${f}(int x) { return x + 1; }\n`, 'was not declared in this scope') }; } },
    { st: 2, make: () => { const f = R.pick(fnNames); return { msg: `/usr/bin/ld: /tmp/ccQ3x1Lm.o: in function \`main':\nmain.cpp:(.text+0xe): undefined reference to \`${f}(int)'\ncollect2: error: ld returned 1 exit status`, why: `It compiled, because a <b>declaration</b> of <code>${f}(int)</code> was visible. But no object file given to the linker contains its <b>definition</b>. Usually a .cpp file was left off the command line, or the function was declared and never written.`, fix: `Add the .cpp file that defines <code>${f}</code> to the g++ command`, wrong: ['Add #include "' + f + '.h" to main.cpp', 'Declare ' + f + ' again above main', 'Compile with -c'], v: V.fails(`int ${f}(int);\nint main() {\n    return ${f}(2);\n}\n`, `undefined reference to \`${f}(int)'`) }; } },
    { st: 2, make: () => { const f = R.pick(fnNames), h = R.pick(hdrNames); return { msg: `/usr/bin/ld: /tmp/ccA81kzQ.o: in function \`${f}(int)':\n${h}.cpp:(.text+0x0): multiple definition of \`${f}(int)'; /tmp/ccP0b2Yd.o:main.cpp:(.text+0x0): first defined here\ncollect2: error: ld returned 1 exit status`, why: `Two object files both contain a definition of <code>${f}(int)</code>. Typical cause: a function <i>defined</i> (with a body) in a header that two .cpp files include. Each .cpp compiled fine on its own; only the linker sees both.`, fix: `Keep only the declaration in the header and the body in one .cpp (or mark it <code>inline</code>)`, wrong: ['Add #pragma once to the header', 'Rename main.cpp', 'Compile with -O2'], v: { files: { 'main.cpp': `#include "${h}.h"\nint main() { return ${f}(1) - 1; }\n`, [`${h}.cpp`]: `#include "${h}.h"\nint other() { return ${f}(2); }\n`, [`${h}.h`]: `#pragma once\nint ${f}(int x) { return x; }\n` }, compile: false, cerr: 'multiple definition of' } }; } },
    { st: 2, make: () => { const f = R.pick(fnNames); return { msg: `/usr/bin/ld: /usr/lib/gcc/x86_64-linux-gnu/11/../../../x86_64-linux-gnu/Scrt1.o: in function \`_start':\n(.text+0x1b): undefined reference to \`main'\ncollect2: error: ld returned 1 exit status`, why: `The linker builds an executable, and an executable needs an entry point. None of the files defines <code>main</code>. (Did you mean to compile a library file with <code>-c</code>?)`, fix: `Add the file containing <code>main</code>, or use <code>-c</code> to build just an object file`, wrong: ['Add #include <main>', 'Rename ' + f + ' to Main', 'Add -g'], v: V.fails(`int ${f}(int x) { return x * 2; }\n`, "undefined reference to `main'") }; } },
    { st: 3, make: () => ({ msg: `$ g++ -std=c++20 main.cpp -o app\n$ ./app\nSegmentation fault (core dumped)`, why: `It compiled and linked, so the toolchain is done. The crash happened <b>while running</b>: the program touched memory it doesn't own (here, dereferencing a null pointer). Use <code>-g -fsanitize=address</code> or gdb to find the line.`, fix: `Rebuild with <code>-g -fsanitize=address</code> and run again to get the exact line`, wrong: ['Add the missing #include', 'Add the missing .cpp file to the command', 'Use -O2 so it runs faster'], v: { src: `int main() {\n    int* volatile p = nullptr;\n    return *p;\n}\n`, flags: PLAIN, exit: 139, dirty: true } }) },
    { st: 3, make: () => { const k = R.int(3, 9); return { msg: `$ ./app\nterminate called after throwing an instance of 'std::out_of_range'\n  what():  vector::_M_range_check: __n (which is ${k}) &gt;= this-&gt;size() (which is 3)\nAborted (core dumped)`.replace(/&gt;/g, '>'), why: `<code>v.at(${k})</code> checked the index while the program ran and threw an exception nobody caught, so the program aborted. A runtime error.`, fix: `Use a valid index (or catch the exception)`, wrong: ['Include <stdexcept>', 'Link with -lvector', 'Change at() to [] to make the error go away'], v: { src: `#include <vector>\nint main() {\n    std::vector<int> v(3);\n    return v.at(${k});\n}\n`, flags: PLAIN, exit: 134, serr: "terminate called after throwing an instance of 'std::out_of_range'", dirty: true } }; } },
    { st: 3, make: () => ({ msg: `$ ./app\nfree(): double free detected in tcache 2\nAborted (core dumped)`, why: `The C library's allocator noticed, while the program was running, that the same block was freed twice (<code>delete p;</code> twice).`, fix: `Delete each allocation exactly once (better: use std::unique_ptr, unit 10)`, wrong: ['Add -Wall', 'Add the missing header <memory>', 'Put the delete in a header'], v: { src: `int main() {\n    int* p = new int(5);\n    delete p;\n    delete p;\n}\n`, flags: PLAIN, exit: 134, serr: 'double free detected', dirty: true } }) },
    { st: 3, make: () => ({ msg: `$ ./app\nFloating point exception (core dumped)`, why: `Despite the name, this is usually an <b>integer</b> division by zero, which the CPU traps while the program runs.`, fix: `Check the divisor before dividing`, wrong: ['Use double instead of float in the declaration', 'Include <cmath>', 'Add -std=c++20'], v: { src: `int main() {\n    volatile int z = 0;\n    return 10 / z;\n}\n`, flags: PLAIN, exit: 136, dirty: true } }) },
  ];

  /* ---------- flag bank ---------- */
  const FLAGS = [
    ['-Wall', 'turn on the most common warnings (unused variables, missing returns, ...)'],
    ['-Wextra', 'turn on extra warnings beyond -Wall (unused parameters, signed/unsigned comparisons, ...)'],
    ['-Werror', 'treat every warning as an error'],
    ['-std=c++20', 'compile as C++20'],
    ['-g', 'include debug information so gdb and sanitizers can show file names and line numbers'],
    ['-O2', 'optimize for speed'],
    ['-O0', 'turn optimization off (the default; easiest to debug)'],
    ['-o app', 'name the output file app (instead of a.out)'],
    ['-c', 'compile to an object file (.o) and stop: do not link'],
    ['-E', 'stop after preprocessing and print the expanded source'],
    ['-S', 'stop after compiling and write assembly (.s)'],
    ['-fsanitize=address', 'add runtime checks for memory errors (out-of-bounds, use-after-free, leaks)'],
    ['-fsanitize=undefined', 'add runtime checks for undefined behavior (signed overflow, bad shifts, ...)'],
    ['-I include', 'add the directory include/ to the header search path'],
    ['-L lib', 'add the directory lib/ to the library search path'],
    ['-lm', 'link against the library libm (here: the math library)'],
    ['-DDEBUG', 'define the macro DEBUG, as if #define DEBUG were at the top of every file'],
    ['-Wconversion', 'warn about implicit conversions that may change a value (e.g. double to int)'],
  ];

  /* ---------- command-line scenarios ---------- */
  function cmdScenario() {
    const a = R.pick(['main', 'app', 'game', 'server']), b = R.pick(['util', 'geometry', 'parser', 'io']), out = R.pick(['app', 'run', 'demo', 'prog']);
    const S = [
      () => ({ q: `Build <code>${a}.cpp</code> and <code>${b}.cpp</code> (which defines functions that ${a}.cpp calls) into an executable named <code>${out}</code>.`, a: `g++ ${a}.cpp ${b}.cpp -o ${out}`, d: [`g++ ${a}.cpp -o ${out}`, `g++ ${a}.cpp ${b}.h -o ${out}`, `g++ -c ${a}.cpp ${b}.cpp -o ${out}`], why: `List every .cpp file. Leaving out ${b}.cpp gives a linker error (undefined reference). Headers are never put on the command line; they're pulled in by #include. With <code>-c</code> g++ stops before linking, so no executable is made.` }),
      () => ({ q: `Run the executable <code>${out}</code> that is in the current directory.`, a: `./${out}`, d: [`${out}`, `run ${out}`, `g++ ${out}`], why: `The shell only searches the directories in <code>$PATH</code>, and the current directory isn't one of them. <code>./</code> gives an explicit path.` }),
      () => ({ q: `Compile <code>${b}.cpp</code> into an object file only, so it can be linked later.`, a: `g++ -c ${b}.cpp`, d: [`g++ ${b}.cpp`, `g++ -o ${b}.cpp`, `g++ -E ${b}.cpp`], why: `<code>-c</code> means compile and assemble, but don't link; it produces <code>${b}.o</code>. Without -c, g++ tries to link and fails if ${b}.cpp has no main.` }),
      () => ({ q: `Link the already-compiled <code>${a}.o</code> and <code>${b}.o</code> into <code>${out}</code>.`, a: `g++ ${a}.o ${b}.o -o ${out}`, d: [`g++ -c ${a}.o ${b}.o -o ${out}`, `ld ${a}.cpp ${b}.cpp`, `g++ ${a}.o -o ${out}`], why: `Give g++ the object files and it runs the linker for you (with the C++ standard library added). Calling <code>ld</code> by hand would miss the standard library.` }),
      () => ({ q: `Build <code>${a}.cpp</code> for debugging a crash: warnings on, debug info, and memory-error checks.`, a: `g++ -std=c++20 -Wall -Wextra -g -fsanitize=address,undefined ${a}.cpp -o ${out}`, d: [`g++ -std=c++20 -O2 ${a}.cpp -o ${out}`, `g++ -std=c++20 -Wall ${a}.cpp -o ${out} -debug`, `g++ -std=c++20 -c -g ${a}.cpp -o ${out}`], why: `<code>-g</code> gives line numbers, <code>-fsanitize=address,undefined</code> catches memory errors and undefined behavior at runtime, <code>-Wall -Wextra</code> catch many bugs at compile time.` }),
      () => ({ q: `${a}.cpp includes <code>"${b}.h"</code>, which lives in the folder <code>include/</code>. Compile it.`, a: `g++ -I include ${a}.cpp -o ${out}`, d: [`g++ -L include ${a}.cpp -o ${out}`, `g++ ${a}.cpp include/${b}.h -o ${out}`, `g++ -l include ${a}.cpp -o ${out}`], why: `<code>-I</code> adds a directory to the <b>header</b> search path. <code>-L</code> is for library directories, <code>-l</code> names a library to link.` }),
      () => ({ q: `Show the error output of <code>./${out}</code> page by page while also hiding its normal output.`, a: `./${out} 2>&1 >/dev/null | less`, d: [`./${out} > /dev/null | less`, `./${out} 2> less`, `./${out} | less 2>&1`], why: `File descriptor 1 is stdout (std::cout), 2 is stderr (std::cerr). <code>2>&1</code> points stderr at the pipe; then <code>>/dev/null</code> throws stdout away. Order matters: redirections apply left to right.` }),
      () => ({ q: `Save everything <code>./${out}</code> prints to <code>std::cout</code> into <code>log.txt</code>.`, a: `./${out} > log.txt`, d: [`./${out} 2> log.txt`, `./${out} < log.txt`, `./${out} | log.txt`], why: `<code>></code> redirects stdout. <code>2></code> would capture only std::cerr, <code><</code> feeds the file as input, and a pipe needs a program on the right.` }),
    ];
    return R.pick(S)();
  }

  /* ---------- the pipeline stepper ---------- */
  const PIPE_ERR = {
    none: 'No error',
    header: 'Typo in an #include',
    syntax: 'Missing semicolon',
    type: 'Wrong argument type',
    nodef: 'Forgot mathx.cpp on the command line',
    runtime: 'Integer division by zero',
  };
  function pipeTrace(kind) {
    const n = R.int(3, 9);
    const hdr = kind === 'header' ? 'maths.h' : 'mathx.h';
    const mainSrc = `#include <iostream>\n#include "${hdr}"\n\nint main() {\n    int n = ${n}${kind === 'syntax' ? '' : ';'}\n    std::cout << ${kind === 'type' ? 'square("n")' : kind === 'runtime' ? `square(n) / (n - ${n})` : 'square(n)'} << "\\n";\n    return 0;\n}`;
    const hSrc = `#pragma once\nint square(int x);   // declaration only`;
    const cSrc = `#include "mathx.h"\nint square(int x) { return x * x; }   // definition`;
    const steps = [];
    const push = (stage, cmd, msg, out, fail) => steps.push({ stage, cmd, msg, out, fail });
    push(0, 'g++ -E main.cpp -o main.ii', kind === 'header'
      ? `The <b>preprocessor</b> handles every line starting with <code>#</code>. It can't find <code>maths.h</code> (the file is called mathx.h), so it stops. Nothing has been compiled yet.`
      : `The <b>preprocessor</b> pastes in the text of every <code>#include</code>: ~30,000 lines from &lt;iostream&gt;, then the one declaration from mathx.h. The result (a "translation unit") is plain C++ with no # lines left.`,
      kind === 'header' ? term(`main.cpp:2:10: fatal error: maths.h: No such file or directory\ncompilation terminated.`) : cpp(`// ... about 30,000 lines from <iostream> ...\nint square(int x);   // pasted in from mathx.h\n\nint main() {\n    int n = ${n}${kind === 'syntax' ? '' : ';'}\n    ...`, { nonum: true, label: 'main.ii (excerpt)' }), kind === 'header');
    if (kind !== 'header') {
      if (kind === 'syntax') push(1, 'g++ -S main.ii', `The <b>compiler</b> parses the code and checks it. <code>int n = ${n}</code> is followed by <code>std::cout</code> with no <code>;</code> in between, which is a syntax error.`, term(`main.cpp: In function 'int main()':\nmain.cpp:5:14: error: expected ',' or ';' before 'std'`), true);
      else if (kind === 'type') push(1, 'g++ -S main.ii', `The <b>compiler</b> checks every call against the declaration <code>int square(int x)</code>. <code>"n"</code> is a string literal (<code>const char*</code>), not an int, and no conversion exists.`, term(`main.cpp:6:25: error: invalid conversion from 'const char*' to 'int' [-fpermissive]`), true);
      else {
        push(1, 'g++ -S main.ii', `The <b>compiler</b> checks types and turns main into assembly. The call to <code>square</code> compiles fine because the declaration said "square takes an int and returns an int". The body isn't needed yet; the call becomes a reference to the symbol <code>_Z6squarei</code> (the mangled name of square(int)).`, cpp(`main:\n    ...\n    mov  edi, ${n}\n    call _Z6squarei     # square(int): body not known yet\n    ...`, { lang: 'txt', nonum: true, label: 'main.s (excerpt)' }));
        push(1, 'g++ -c main.s', `The <b>assembler</b> turns assembly into machine code in an <b>object file</b>. main.o <i>defines</i> main and <i>needs</i> _Z6squarei.`, term(`$ nm -C main.o\n0000000000000000 T main\n                 U square(int)        <- U = undefined, needed from elsewhere\n                 U std::cout`));
        if (kind !== 'nodef') push(1, 'g++ -c mathx.cpp', `Each .cpp file is compiled <b>separately</b>. mathx.cpp includes the same header and provides the body, so mathx.o <i>defines</i> square(int).`, term(`$ nm -C mathx.o\n0000000000000000 T square(int)       <- T = defined here`));
        if (kind === 'nodef') push(2, 'g++ main.o -o app', `The <b>linker</b> combines object files and must find a definition for every needed symbol. Only main.o was given, and nobody defines square(int). The compiler was happy (the declaration was enough); the linker is not.`, term(`/usr/bin/ld: main.o: in function \`main':\nmain.cpp:(.text+0x13): undefined reference to \`square(int)'\ncollect2: error: ld returned 1 exit status`), true);
        else {
          push(2, 'g++ main.o mathx.o -o app', `The <b>linker</b> matches each "needed" symbol to a definition: square(int) from mathx.o, std::cout from the C++ standard library (added automatically). It writes the executable <code>app</code>.`, term(`$ ls\napp  main.cpp  main.o  mathx.cpp  mathx.h  mathx.o`));
          if (kind === 'runtime') push(3, './app', `The build succeeded: no tool can see that <code>n - ${n}</code> is 0 at runtime. The CPU traps the integer division by zero while the program runs.`, term(`$ ./app\nFloating point exception (core dumped)\n$ echo $?\n136`), true);
          else push(3, './app', `The program runs. In Python the interpreter would have done all of this every time you ran the script; here the work happened once, ahead of time, and <code>app</code> runs without the compiler.`, term(`$ ./app\n${n * n}\n$ echo $?\n0`));
        }
      }
    }
    return { mainSrc, hSrc, cSrc, steps, kind };
  }
  function pipeRender(tr, k, el) {
    const s = tr.steps[k - 1];
    const names = ['Preprocess', 'Compile', 'Link', 'Run'];
    const stIdx = s ? s.stage : -1;
    const pills = names.map((nm, i) => `<span class="st ${s && i === stIdx ? (s.fail ? 'fail' : 'on') : i < stIdx ? 'ok' : ''}">${nm}</span>`).join('<span class="arrow">→</span>');
    el.innerHTML = `<div class="sbs">${cpp(tr.mainSrc, { label: 'main.cpp' })}<div>${cpp(tr.hSrc, { label: 'mathx.h' })}${cpp(tr.cSrc, { label: 'mathx.cpp' })}</div></div>
      <div class="stage">${pills}</div>
      ${s ? `${sh('$ ' + s.cmd)}<div class="narr">${s.msg}${s.fail ? ' <b class="bad">The build stops here.</b>' : ''}</div>${s.out}` : `<div class="narr">Press <b>Step ▶</b> to run the build one stage at a time. Pick an error to inject and press New to see which stage catches it.</div>`}`;
  }

  /* ---------- flag builder ---------- */
  const BUILDER = [
    ['-std=c++20', 'Use the C++20 language standard.', true], ['-Wall', 'Common warnings.', true], ['-Wextra', 'More warnings.', true], ['-Werror', 'Warnings become errors: the build fails on any warning.', false],
    ['-g', 'Debug info: line numbers in gdb and sanitizer reports.', true], ['-O2', 'Optimize. Faster program, slower build, harder to debug.', false],
    ['-fsanitize=address,undefined', 'Runtime checks for memory errors and undefined behavior (≈2× slower; for development).', true], ['-c', 'Stop before linking: output main.o instead of a program.', false],
  ];

  defUnit({
    id: 'tool', num: 1, tier: 1, title: 'The toolchain on Linux', sub: 'Preprocess → compile → link → run; g++ flags; reading error messages; exit codes and argv',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) Given an error message, <b>which stage</b> produced it (preprocessor, compiler, linker, or the running program) and how do you fix it? (2) <b>Which flag</b> does X, or what does flag Y do? (3) <b>Which command</b> builds/runs/redirects correctly? (4) What is the program's <b>exit status</b> (<code>echo $?</code>), and what does <code>./app &amp;&amp; echo OK || echo FAIL</code> print? (5) Given a command line, what are <b>argc and argv</b>?</div>
<h2>Python vs C++: who does the work, and when</h2>
<table><tr><th></th><th>Python</th><th>C++</th></tr>
<tr><td>You run</td><td><code>python3 app.py</code> (every time)</td><td><code>g++ app.cpp -o app</code> once, then <code>./app</code></td></tr>
<tr><td>Type errors found</td><td>when the line runs</td><td>before the program exists (compile time)</td></tr>
<tr><td>Using other files</td><td><code>import</code> runs a module</td><td><code>#include</code> pastes text; the linker joins compiled files</td></tr>
<tr><td>Result</td><td>needs the interpreter</td><td>a standalone machine-code executable</td></tr></table>
<h2>The four stages (g++ runs them all for you)</h2>
<table><tr><th>Stage</th><th>Input → output</th><th>Typical errors</th><th>Stop here with</th></tr>
<tr><td><b>Preprocessor</b></td><td>.cpp → translation unit (text)</td><td><code>fatal error: x.h: No such file or directory</code></td><td><code>-E</code></td></tr>
<tr><td><b>Compiler</b> (+ assembler)</td><td>one translation unit → .o object file</td><td>syntax errors, <code>was not declared in this scope</code>, type mismatches, <code>no matching function</code></td><td><code>-S</code> (asm), <code>-c</code> (.o)</td></tr>
<tr><td><b>Linker</b> (<code>ld</code>)</td><td>all .o files + libraries → executable</td><td><code>undefined reference to</code>, <code>multiple definition of</code></td><td>(final step)</td></tr>
<tr><td><b>Runtime</b></td><td>your program running</td><td><code>Segmentation fault</code>, <code>terminate called after throwing</code>, <code>Floating point exception</code>, sanitizer reports</td><td></td></tr></table>
<div class="box good"><b>Which-stage recipe:</b> (1) Mentions a missing <i>file</i> (<code>No such file</code>, "In file included from")? → preprocessor. (2) Shows <code>file.cpp:LINE:COL: error:</code> about names, types, syntax? → compiler. (3) Mentions <code>/usr/bin/ld</code>, <code>collect2</code>, <code>undefined reference</code> or <code>multiple definition</code>? → linker. (4) Appears after you typed <code>./app</code>? → runtime.</div>
<div class="box warn"><b>Traps.</b> "<code>'cout' is not a member of 'std'</code>" is fixed by an #include, but it's a <b>compiler</b> error (no #include line was wrong; a name was undeclared). A <b>declaration</b> (<code>int f(int);</code>) satisfies the compiler; only a <b>definition</b> (with a body) satisfies the linker. Fix the <b>first</b> error first: later ones are often knock-on effects.</div>
<h2>The command to memorize</h2>
${sh('g++ -std=c++20 -Wall -Wextra -g -fsanitize=address,undefined main.cpp util.cpp -o app\n./app')}
<table><tr><th>Flag</th><th>Meaning</th></tr>${FLAGS.map(([f, m]) => `<tr><td><code>${f}</code></td><td>${m}</td></tr>`).join('')}</table>
<h2>Exit status, argc and argv</h2>
<p><code>return k;</code> from main sets the exit status the shell sees in <code>$?</code>. Only the low 8 bits survive: the shell sees <b>k mod 256</b> (so <code>return 256;</code> looks like success and <code>return -1;</code> shows <code>255</code>). Falling off the end of <code>main</code> returns 0 (only main is allowed to do that). The shell treats <b>0 as success</b>: <code>./app &amp;&amp; echo OK || echo FAIL</code> prints OK only when the status is 0.</p>
${cpp(`int main(int argc, char* argv[]) {   // like sys.argv: argv[0] is the program name
    // ./app in.txt 5   ->  argc == 3, argv[1] == "in.txt", argv[2] == "5" (text, not a number)
    int k = std::stoi(argv[2]);       // int(sys.argv[2])
}`)}
<p class="small muted">Quotes group words into one argument: <code>./app "a b" c</code> has argc = 3. Redirections (<code>&gt; out.txt</code>, <code>2&gt; err.txt</code>, <code>&lt; in.txt</code>) and pipes are handled by the shell and are <b>not</b> arguments.</p>`,
    explore: [
      {
        title: 'From main.cpp to a running program', desc: 'Step through the build one stage at a time. Inject an error to see exactly which stage catches it and what g++ prints. Watch for: a declaration is enough for the compiler; only the linker needs the definition.',
        mount(el) {
          el.innerHTML = `<div class="controls"><label class="inline">Inject: <select class="perr">${Object.entries(PIPE_ERR).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div><div class="pst"></div>`;
          const st = mountStepper($('.pst', el), () => pipeTrace($('.perr', el).value), pipeRender, { newLabel: 'New build' });
          $('.perr', el).onchange = () => st.fresh();
        }
      },
      {
        title: 'Build a g++ command', desc: 'Toggle flags and read what each one changes. The defaults are the recommended development build.',
        mount(el) {
          el.innerHTML = `<div class="checks">${BUILDER.map(([f, , on], i) => `<label class="inline"><input type="checkbox" data-i="${i}" ${on ? 'checked' : ''}><code>${f}</code></label>`).join('')}</div><div class="bout"></div>`;
          const draw = () => {
            const on = $$('input', el).filter(c => c.checked).map(c => +c.dataset.i);
            const fl = on.map(i => BUILDER[i][0]); const c = fl.includes('-c');
            const cmd = `g++ ${fl.join(' ')} main.cpp${c ? '' : ' util.cpp -o app'}`;
            const notes = on.map(i => `<li><code>${BUILDER[i][0]}</code>: ${BUILDER[i][1]}</li>`);
            if (fl.includes('-O2') && fl.includes('-g')) notes.push('<li class="muted">-O2 with -g works, but the debugger may show variables as "optimized out".</li>');
            if (!fl.includes('-std=c++20')) notes.push('<li class="muted">Without -std, g++ 11 uses C++17 (with GNU extensions). Some C++20 features won\'t compile.</li>');
            if (!fl.includes('-Wall')) notes.push('<li class="bad">No -Wall: g++ stays silent about many likely bugs.</li>');
            $('.bout', el).innerHTML = `${sh('$ ' + cmd)}<p><b>Output:</b> ${c ? '<code>main.o</code>, an object file (not runnable; link it later)' : 'the executable <code>app</code>; run it with <code>./app</code>'}</p><ul>${notes.join('')}</ul>`;
          };
          $$('input', el).forEach(c => c.onchange = draw); draw();
        }
      },
    ],
    practice: [
      {
        id: 'stage', title: 'Which stage reports this error?', gen() {
          const st = R.int(0, 3); const e = Object.assign({ st }, R.pick(ERRS.filter(x => x.st === st)).make());
          return {
            prompt: `<p>Building and running a program prints:</p>${term(e.msg)}`,
            parts: [mcFixed('Which stage produced this message?', STAGES, e.st, { fixedOrder: true }), mcPart('What fixes it?', e.fix, e.wrong)],
            solution: `<p><b>${STAGES[e.st]}.</b> ${e.why}</p><p>Fix: ${e.fix}.</p>`, verify: [e.v],
          };
        }
      },
      {
        id: 'flags', title: 'Which g++ flag?', gen() {
          const [f, m] = R.pick(FLAGS); const others = FLAGS.filter(x => x[0] !== f);
          if (R.chance(0.5)) return { prompt: '', parts: [mcPart(`Which flag makes g++ <b>${m}</b>?`, `<code>${f}</code>`, R.sample(others, 3).map(x => `<code>${x[0]}</code>`))], solution: `<p><code>${f}</code>: ${m}.</p>` };
          return { prompt: '', parts: [mcPart(`What does <code>${f}</code> do?`, m, R.sample(others, 3).map(x => x[1]))], solution: `<p><code>${f}</code>: ${m}.</p>` };
        }
      },
      {
        id: 'cmd', title: 'Pick the right command', gen() {
          const s = cmdScenario();
          return { prompt: '', parts: [mcPart(s.q, `<code>${esc(s.a)}</code>`, s.d.map(x => `<code>${esc(x)}</code>`))], solution: `<p><code>${esc(s.a)}</code>. ${s.why}</p>` };
        }
      },
      {
        id: 'exit', title: 'Exit status and && / ||', gen() {
          const kind = R.pick(['small', 'zero', 'big', 'neg', 'expr', 'fall']);
          let body, val, ret;
          const a = R.int(10, 40), b = R.int(3, 9);
          if (kind === 'small') { val = R.int(1, 9); body = `return ${val};`; }
          else if (kind === 'zero') { val = 0; body = `return 0;`; }
          else if (kind === 'big') { val = R.pick([256, 512, R.int(257, 300), R.int(500, 520)]); body = `return ${val};`; }
          else if (kind === 'neg') { val = -R.int(1, 3); body = `return ${val};`; }
          else if (kind === 'expr') { val = a % b; body = `int a = ${a}, b = ${b};\nreturn a % b;`; }
          else { val = 0; body = `std::cout << "done\\n";`; }
          ret = ((val % 256) + 256) % 256;
          const okWord = R.pick(['OK', 'pass', 'yes']), badWord = R.pick(['FAIL', 'error', 'no']);
          const src = `#include <iostream>\nint main() {\n${indent(body)}\n}`;
          return {
            prompt: `${cpp(src)}<p>Built with <code>g++ main.cpp -o app</code>.</p>`,
            parts: [
              { type: 'fields', q: `What does <code>./app; echo $?</code> print last?`, fields: [{ label: '', w: 4, answer: String(ret), check: ck.int(ret) }] },
              mcFixed(`What does <code>./app &gt;/dev/null &amp;&amp; echo ${okWord} || echo ${badWord}</code> print?`, [okWord, badWord], ret === 0 ? 0 : 1, { inline: true }),
            ],
            solution: `<p>${kind === 'fall' ? 'main has no return statement; falling off the end of <code>main</code> (and only main) returns 0.' : kind === 'expr' ? `${a} % ${b} = ${val}.` : `main returns ${val}.`} The shell keeps only the low 8 bits: ${val} mod 256 = <b>${ret}</b>. ${ret === 0 ? `0 means success, so <code>&amp;&amp;</code> runs and prints ${okWord}.` : `Nonzero means failure, so <code>&amp;&amp;</code> is skipped and <code>||</code> prints ${badWord}.`}</p>`,
            verify: [V.exit(src, ret)],
          };
        }
      },
      {
        id: 'argv', title: 'argc and argv', gen() {
          const words = ['in.txt', 'out.txt', '-v', '42', 'hello', 'data.csv', '--fast', '7', 'x', 'report'];
          const args = []; const nargs = R.int(1, 4);
          for (let i = 0; i < nargs; i++) args.push(R.chance(0.2) ? R.sample(words, 2).join(' ') : R.pick(words));
          const shown = args.map(a => a.includes(' ') ? `"${a}"` : a);
          const redirect = R.chance(0.4) ? R.pick([' > out.log', ' 2> err.txt', ' < input.txt', ' | sort']) : '';
          const prog = R.pick(['app', 'tool', 'run']);
          const k = R.int(1, nargs);
          const src = `#include <iostream>\nint main(int argc, char* argv[]) {\n    std::cout << argc << "\\n";\n    std::cout << argv[${k}] << "\\n";\n}`;
          return {
            prompt: `${cpp(src)}${sh(`$ ./${prog} ${shown.join(' ')}${redirect}`)}`,
            parts: [{ type: 'fields', q: 'What is argc, and what is argv[' + k + ']?', format: 'argv text without quotes', fields: [{ label: 'argc =', w: 3, answer: String(nargs + 1), check: ck.int(nargs + 1) }, { label: `argv[${k}] =`, w: 12, answer: args[k - 1], check: s => s.trim().replace(/^"|"$/g, '') === args[k - 1] }] }],
            solution: `<p>argv[0] is the program name (<code>./${prog}</code>), then one entry per argument: ${args.map((a, i) => `argv[${i + 1}] = <code>${esc(a)}</code>`).join(', ')}. So argc = ${nargs + 1}.${args.some(a => a.includes(' ')) ? ' Quotes make a multi-word argument a single entry (the quotes themselves are removed by the shell).' : ''}${redirect ? ` <code>${esc(redirect.trim())}</code> is handled by the shell and never reaches the program.` : ''}</p>`,
            verify: [V.out(src, `${nargs + 1}\n${args[k - 1]}`, { args })],
          };
        }
      },
      {
        id: 'facts', title: 'Compilation model: true or false', gen() {
          const bank = [
            ['#include copies the text of the named file into the source before compiling.', true, 'The preprocessor literally pastes the file in. That is why a header can be "compiled" many times, once per .cpp that includes it.'],
            ['A header file (.h) is compiled on its own into its own object file.', false, 'Headers are never compiled alone; their text is pasted into each .cpp that includes them. Only .cpp files become .o files.'],
            ['Each .cpp file is compiled separately; the linker joins the results.', true, 'Separate compilation is why a declaration is enough to compile a call: the body may live in another .o that only the linker sees.'],
            ['If a function is declared but never defined, the compiler reports the error.', false, 'The compiler is satisfied by the declaration. The linker reports "undefined reference to" when no object file has the body.'],
            ['"undefined reference to" is a linker error.', true, 'It means a symbol was needed (called) but no object file or library defines it.'],
            ['If g++ builds the program without errors, it cannot crash at runtime.', false, 'Out-of-bounds access, null pointers, division by zero and uncaught exceptions all happen at runtime. A clean build only means the code is well-formed and well-typed.'],
            ['A compiled C++ executable runs without g++ installed on the machine.', true, 'It is native machine code. It needs only the shared libraries it links against (such as libstdc++), not the compiler.'],
            ['C++ #include and Python import do the same thing: run the other file once and give you its names.', false, '#include pastes text at compile time; nothing "runs". Python import executes the module at runtime and binds a module object.'],
            ['Type errors in C++ are reported before the program runs.', true, 'Every expression has a static type, checked by the compiler. In Python a type error appears only when that line executes.'],
            ['g++ -c main.cpp produces a runnable program.', false, '-c stops before linking and produces main.o, an object file. You link it with g++ main.o ... -o app.'],
            ['Returning 0 from main tells the shell the program succeeded.', true, 'The shell treats exit status 0 as success; that is what && and || test.'],
            ['A program can return any int from main and the shell sees exactly that number.', false, 'Only the low 8 bits survive: the shell sees the value mod 256 (return 256 looks like 0, return -1 shows 255).'],
            ['g++ checks the types of a function call using only the declaration it has seen.', true, 'The declaration gives the parameter and return types; that is all the compiler needs to check a call and generate code for it.'],
            ['Warnings stop g++ from producing an executable unless you pass -Werror.', false, 'Backwards: warnings do NOT stop the build. -Werror turns them into errors so that they do.'],
            ['Adding -g makes the program faster.', false, '-g adds debug information (line numbers, variable names) for gdb and sanitizers. Speed comes from -O2.'],
            ['The preprocessor understands C++ types and reports type errors.', false, 'The preprocessor only handles # lines and text substitution. Types are the compiler\'s job.'],
            ['If the first compiler error is fixed, several later errors may disappear too.', true, 'One mistake (like a missing brace or semicolon) can confuse the parser and cause a cascade. Always fix the first error first.'],
            ['./app is needed (instead of just app) because the current directory is not in $PATH.', true, 'The shell looks for bare command names only in the $PATH directories; ./ gives an explicit path.'],
          ];
          const want = R.chance(0.5); const pool = bank.filter(b => b[1] === want); const [s, t, why] = R.pick(pool);
          return { prompt: '', parts: [TF(s, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
