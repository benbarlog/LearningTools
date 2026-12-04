# C++ Study Lab

Python → C++ on Linux, built to `toolBuildingGuidelines/tool_template.txt`.
Open `cpp-study-lab.html` in a browser (works offline).

## Layout

- `src/core.js` practice engine, timed exam, router (adapted from the CS332 reference)
- `src/cpplib.js` code highlighting, `prog()` program wrapper, C++ number semantics
  (`cdiv`, `cmod`, `fmtD` = how cout prints a double), memory view, generic stepper
- `src/uNN_*.js` one file per unit (`tier: 1|2|3` groups them in the sidebar and exam presets)
- `build.sh` bundles `src/` into `cpp-study-lab.html`. Edit sources, never the built file.

## Tests

```
bash build.sh
node test/selftest.js 300 [unitId]      # structural checks, every generator 300x
node test/audit.js 1000 [unitId]        # yes/no balance, answer positions, variety
node test/gxx_verify.js 30 [unitId|genId]  # compile + run generated programs with real g++
```

`gxx_verify.js` needs WSL with `Ubuntu-22.04` and g++ 11+ (`--distro=Name` to change).
Generators attach `verify` records (see `V` in `cpplib.js`): expected stdout, expected
compile failure and message, expected AddressSanitizer/UBSan report, or exit status.
Programs are built with `-std=c++20 -O0 -g -Wall -Wextra -fsanitize=address,undefined`
unless a record overrides `flags`.
