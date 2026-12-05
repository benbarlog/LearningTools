# CSCI 340 Database Design Study Lab

Exam prep for both CSCI 340 exams, built to `toolBuildingGuidelines/tool_template.txt`.
Open `DatabaseDesign-study-lab.html` in a browser. It works offline.

| Exam | Units |
|------|-------|
| 1 (midterm) | 1 relational model & keys · 2 relational algebra · 3 basic SQL · 4 DDL & constraints · 5 ER diagrams & mapping |
| 2 | 6 aggregates / GROUP BY / CTEs / views · 7 window functions · 8 functional dependencies · 9 normalization · 10 storage & indexes |

Each unit has a Learn tab, an Explore tab and a Practice tab. The tool also has a timed exam drill (presets for each exam) and an SQL sandbox.

## Layout

- `src/core.js`: practice engine, timed exam and router, adapted from the CS332 reference. It adds an `sql` part type.
- `src/sqlengine.js`: an in-browser evaluator for the PostgreSQL subset the course uses. It covers:
  - queries with joins, subqueries, CTEs, set operations and window frames, including ROWS and RANGE with INTERVAL;
  - DDL with PostgreSQL constraint names and error messages;
  - DML.
- `src/dblib.js`: random scenario databases, result comparison, the "Write SQL" task builder (`sqlTask`), the CREATE TABLE behaviour grader (`ddlCheck`), and FD helpers (closure, keys, normal forms, 3NF synthesis).
- `src/uNN_*.js`: one file per unit.
- `build.sh`: bundles `src/` into `DatabaseDesign-study-lab.html`. Edit the sources, never the built file.

### How Write SQL is graded

A Write SQL answer passes only if it returns the reference result on the shown database and on 3 hidden random variations.

## Tests

```
bash build.sh
node test/selftest.js 300 [unitId]   # structural checks, every generator 300x
node test/audit.js 400 [unitId]      # yes/no balance, answer positions, variety
node test/engine_vs_pg.js            # 148 hand-written statements: evaluator vs PostgreSQL
node test/gen_vs_pg.js 20 [unitId]   # every statement the generators execute, replayed in PostgreSQL
```

### PostgreSQL setup for the two `*_vs_pg` tests

These tests need a local PostgreSQL server with trust authentication:

- Port: the `PGPORT` environment variable, default 55432.
- User: the `PGUSER` environment variable, default `tester`.
- psql location: the `PSQL` environment variable, default PostgreSQL 18 on Windows.

For example, a throwaway cluster:

```
initdb -D <dir> -U tester -A trust --locale=C
pg_ctl -D <dir> -o "-p 55432" start
```
