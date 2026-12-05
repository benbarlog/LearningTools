/* =====================================================================
   SQL ENGINE: a small PostgreSQL-flavoured evaluator for the study lab.
   Supports SELECT (joins, WHERE, GROUP BY/HAVING, aggregates with FILTER
   and DISTINCT, window functions with ROWS/RANGE frames, CTEs, set ops,
   subqueries, ORDER BY with NULLS LAST default, LIMIT/OFFSET), views, and
   DDL/DML with constraints (PK, UNIQUE, NOT NULL, DEFAULT, CHECK, FK with
   ON DELETE RESTRICT/CASCADE/SET NULL/NO ACTION, identity columns).
   Errors use PostgreSQL's wording. Values: null, number, string, boolean;
   dates are 'YYYY-MM-DD' strings, timestamps 'YYYY-MM-DD HH:MM[:SS]'.
   ===================================================================== */
const SQL = (() => {
  class SqlError extends Error { constructor(msg, detail) { super(msg); this.detail = detail || ''; } }
  const err = (m, d) => { throw new SqlError(m, d); };

  /* ---------------- tokenizer ---------------- */
  function tokenize(src) {
    const t = []; let i = 0; const n = src.length;
    while (i < n) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++; const raw = src.slice(i, j); t.push({ k: 'id', v: raw.toLowerCase(), raw, p: i }); i = j; continue; }
      if (c === '"') { let j = i + 1, s = ''; while (j < n) { if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += src[j++]; } if (j >= n) err('unterminated quoted identifier'); t.push({ k: 'qid', v: s, raw: s, p: i }); i = j + 1; continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) { let j = i; while (j < n && /[0-9]/.test(src[j])) j++; let dec = false; if (src[j] === '.' && src[j + 1] !== '.') { dec = true; j++; while (j < n && /[0-9]/.test(src[j])) j++; } if (/[eE]/.test(src[j] || '') && /[-+0-9]/.test(src[j + 1] || '')) { dec = true; j++; if (/[-+]/.test(src[j])) j++; while (j < n && /[0-9]/.test(src[j])) j++; } const raw = src.slice(i, j); t.push({ k: 'num', v: parseFloat(raw), dec, raw, p: i }); i = j; continue; }
      if (c === "'") { let j = i + 1, s = ''; while (j < n) { if (src[j] === "'") { if (src[j + 1] === "'") { s += "'"; j += 2; continue; } break; } s += src[j++]; } if (j >= n) err('unterminated quoted string'); t.push({ k: 'str', v: s, p: i }); i = j + 1; continue; }
      const two = src.slice(i, i + 2);
      if (['<>', '!=', '<=', '>=', '||', '::'].includes(two)) { t.push({ k: 'op', v: two === '!=' ? '<>' : two, p: i }); i += 2; continue; }
      if ('(),.;=<>+-*/%'.includes(c)) { t.push({ k: 'op', v: c, p: i }); i++; continue; }
      err(`syntax error at or near "${c}"`);
    }
    t.push({ k: 'eof', p: n });
    return t;
  }

  const RESERVED = new Set('select from where group by having order limit offset join inner left right full outer cross natural on using union intersect except and or not as is null in between like ilike with when then else end asc desc nulls window over partition rows range filter distinct all case values set into returning fetch create table insert update delete alter drop primary foreign references check unique default constraint true false lateral exists'.split(' '));

  /* ---------------- parser ---------------- */
  function Parser(src) {
    const T = tokenize(src); let pos = 0;
    const peek = (o = 0) => T[pos + o];
    const isKw = (w, o = 0) => { const x = T[pos + o]; return x.k === 'id' && x.v === w; };
    const isOp = (v, o = 0) => { const x = T[pos + o]; return x.k === 'op' && x.v === v; };
    const near = () => { const x = peek(); return x.k === 'eof' ? 'syntax error at end of input' : `syntax error at or near "${x.k === 'str' ? "'" + x.v + "'" : x.raw || x.v}"`; };
    const kw = w => { if (!isKw(w)) err(near()); pos++; };
    const op = v => { if (!isOp(v)) err(near()); pos++; };
    const acceptKw = w => { if (isKw(w)) { pos++; return true; } return false; };
    const acceptOp = v => { if (isOp(v)) { pos++; return true; } return false; };
    const ident = () => { const x = peek(); if (x.k === 'qid') { pos++; return x.v; } if (x.k === 'id' && !RESERVED.has(x.v)) { pos++; return x.v; } err(near()); };
    const identAny = () => { const x = peek(); if (x.k === 'qid' || x.k === 'id') { pos++; return x.v; } err(near()); };

    function statements() {
      const out = [];
      while (peek().k !== 'eof') {
        if (acceptOp(';')) continue;
        const st = statement(); st.src = st.src || '';
        out.push(st);
        if (!acceptOp(';') && peek().k !== 'eof') err(near());
      }
      return out;
    }
    function statement() {
      const start = peek().p;
      let st;
      if (isKw('select') || isKw('with') || isOp('(') || isKw('values')) st = { t: 'query', q: query() };
      else if (isKw('create')) st = create();
      else if (isKw('insert')) st = insert();
      else if (isKw('update')) st = update();
      else if (isKw('delete')) st = del();
      else if (isKw('alter')) st = alter();
      else if (isKw('drop')) st = drop();
      else err(near());
      st.src = src.slice(start, peek().p).trim();
      return st;
    }
    /* ---- queries ---- */
    function query() {
      const q = { t: 'select', with: [] };
      if (acceptKw('with')) {
        acceptKw('recursive');
        do { const name = ident(); let cols = null; if (acceptOp('(')) { cols = []; do cols.push(ident()); while (acceptOp(',')); op(')'); } kw('as'); op('('); const sub = query(); op(')'); q.with.push({ name, cols, q: sub }); } while (acceptOp(','));
      }
      q.body = setExpr();
      q.orderBy = acceptKw('order') ? (kw('by'), orderList()) : [];
      q.limit = null; q.offset = null;
      for (let k = 0; k < 2; k++) {
        if (acceptKw('limit')) q.limit = isKw('all') ? (pos++, null) : expr();
        else if (acceptKw('offset')) { q.offset = expr(); acceptKw('rows') || acceptKw('row'); }
        else if (acceptKw('fetch')) { acceptKw('first') || kw('next'); q.limit = (peek().k === 'num') ? expr() : { t: 'num', v: 1 }; acceptKw('rows') || kw('row'); kw('only'); }
      }
      return q;
    }
    function setExpr() {
      let l = setTerm();
      while (isKw('union') || isKw('except')) { const o = peek().v; pos++; const all = acceptKw('all'); if (!all) acceptKw('distinct'); const r = setTerm(); l = { t: 'setop', op: o, all, l, r }; }
      return l;
    }
    function setTerm() {
      let l = setPrimary();
      while (isKw('intersect')) { pos++; const all = acceptKw('all'); if (!all) acceptKw('distinct'); const r = setPrimary(); l = { t: 'setop', op: 'intersect', all, l, r }; }
      return l;
    }
    function setPrimary() {
      if (acceptOp('(')) { const q = query(); op(')'); return { t: 'subq', q }; }
      if (isKw('values')) { pos++; const rows = []; do { op('('); const r = []; do r.push(expr()); while (acceptOp(',')); op(')'); rows.push(r); } while (acceptOp(',')); return { t: 'values', rows }; }
      return selectCore();
    }
    function selectCore() {
      kw('select');
      const c = { t: 'core', distinct: false, items: [], from: [], where: null, groupBy: [], having: null };
      if (acceptKw('distinct')) { c.distinct = true; if (isKw('on')) err('DISTINCT ON is not supported here'); } else acceptKw('all');
      do {
        if (isOp('*')) { pos++; c.items.push({ star: true }); continue; }
        if ((peek().k === 'id' || peek().k === 'qid') && isOp('.', 1) && isOp('*', 2)) { const tb = identAny(); pos += 2; c.items.push({ star: true, tbl: tb }); continue; }
        const e = expr(); let alias = null;
        if (acceptKw('as')) alias = identAny();
        else if (peek().k === 'qid' || (peek().k === 'id' && !RESERVED.has(peek().v))) alias = ident();
        c.items.push({ e, alias });
      } while (acceptOp(','));
      if (acceptKw('from')) { do c.from.push(fromItem()); while (acceptOp(',')); }
      if (acceptKw('where')) c.where = expr();
      if (acceptKw('group')) { kw('by'); do c.groupBy.push(expr()); while (acceptOp(',')); }
      if (acceptKw('having')) c.having = expr();
      if (isKw('window')) err('named WINDOW clauses are not supported here; write OVER (...) inline');
      return c;
    }
    function tableRef() {
      let r;
      if (acceptOp('(')) { const q = query(); op(')'); r = { t: 'subfrom', q }; }
      else { const name = identAny(); r = { t: 'table', name }; }
      let alias = null, cols = null;
      if (acceptKw('as')) alias = ident();
      else if (peek().k === 'qid' || (peek().k === 'id' && !RESERVED.has(peek().v))) alias = ident();
      if (alias && acceptOp('(')) { cols = []; do cols.push(ident()); while (acceptOp(',')); op(')'); }
      if (r.t === 'subfrom' && !alias) err('subquery in FROM must have an alias');
      r.alias = alias; r.cols = cols;
      return r;
    }
    function fromItem() {
      let l = tableRef();
      for (;;) {
        let kind = null, natural = false;
        if (isKw('natural')) { natural = true; pos++; }
        if (acceptKw('cross')) kind = 'cross';
        else if (acceptKw('inner')) kind = 'inner';
        else if (acceptKw('left')) { acceptKw('outer'); kind = 'left'; }
        else if (acceptKw('right')) { acceptKw('outer'); kind = 'right'; }
        else if (acceptKw('full')) { acceptKw('outer'); kind = 'full'; }
        else if (isKw('join')) kind = 'inner';
        if (!kind) { if (natural) err(near()); return l; }
        kw('join');
        const r = tableRef();
        const j = { t: 'join', kind, natural, l, r, on: null, using: null };
        if (kind !== 'cross' && !natural) {
          if (acceptKw('on')) j.on = expr();
          else if (acceptKw('using')) { op('('); j.using = []; do j.using.push(ident()); while (acceptOp(',')); op(')'); }
          else err(near());
        }
        l = j;
      }
    }
    function orderList() {
      const out = [];
      do {
        const e = expr(); let desc = false, nulls = null;
        if (acceptKw('desc')) desc = true; else acceptKw('asc');
        if (acceptKw('nulls')) { if (acceptKw('first')) nulls = 'first'; else { kw('last'); nulls = 'last'; } }
        out.push({ e, desc, nulls });
      } while (acceptOp(','));
      return out;
    }
    /* ---- expressions ---- */
    function expr() { return orE(); }
    function orE() { let l = andE(); while (acceptKw('or')) l = { t: 'bin', op: 'or', l, r: andE() }; return l; }
    function andE() { let l = notE(); while (acceptKw('and')) l = { t: 'bin', op: 'and', l, r: notE() }; return l; }
    function notE() { if (acceptKw('not')) return { t: 'not', e: notE() }; return isE(); }
    function isE() {
      let l = cmpE();
      while (isKw('is')) {
        pos++; const not = acceptKw('not');
        if (acceptKw('null')) l = { t: 'isnull', e: l, not };
        else if (acceptKw('true')) l = { t: 'istruth', e: l, v: true, not };
        else if (acceptKw('false')) l = { t: 'istruth', e: l, v: false, not };
        else if (acceptKw('unknown')) l = { t: 'isnull', e: l, not };
        else if (acceptKw('distinct')) { kw('from'); l = { t: 'isdistinct', l, r: cmpE(), not }; }
        else err(near());
      }
      return l;
    }
    function cmpE() {
      const l = bilE();
      const x = peek();
      if (x.k === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(x.v)) { pos++; const r = bilE(); return { t: 'bin', op: x.v, l, r }; }
      return l;
    }
    function bilE() {
      let l = otherE();
      for (;;) {
        const not = isKw('not') && (isKw('between', 1) || isKw('in', 1) || isKw('like', 1) || isKw('ilike', 1));
        if (not) pos++;
        if (acceptKw('between')) { acceptKw('symmetric'); const lo = otherE(); kw('and'); const hi = otherE(); l = { t: 'between', e: l, lo, hi, not }; continue; }
        if (acceptKw('in')) {
          op('(');
          if (isKw('select') || isKw('with')) { const q = query(); op(')'); l = { t: 'insub', e: l, q, not }; continue; }
          const list = []; do list.push(expr()); while (acceptOp(',')); op(')'); l = { t: 'in', e: l, list, not }; continue;
        }
        if (isKw('like') || isKw('ilike')) { const ci = peek().v === 'ilike'; pos++; const p = otherE(); l = { t: 'like', e: l, p, not, ci }; continue; }
        if (not) err(near());
        return l;
      }
    }
    function otherE() { let l = addE(); while (isOp('||')) { pos++; l = { t: 'bin', op: '||', l, r: addE() }; } return l; }
    function addE() { let l = mulE(); while (isOp('+') || isOp('-')) { const o = peek().v; pos++; l = { t: 'bin', op: o, l, r: mulE() }; } return l; }
    function mulE() { let l = unE(); while (isOp('*') || isOp('/') || isOp('%')) { const o = peek().v; pos++; l = { t: 'bin', op: o, l, r: unE() }; } return l; }
    function unE() { if (acceptOp('-')) return { t: 'neg', e: unE() }; if (acceptOp('+')) return unE(); return castE(); }
    function castE() { let e = primary(); while (acceptOp('::')) e = { t: 'cast', e, type: typeName() }; return e; }
    function typeName() {
      let name = identAny();
      if (name === 'double') { kw('precision'); name = 'double precision'; }
      if (name === 'character' && acceptKw('varying')) name = 'varchar';
      if (name === 'timestamp' || name === 'time') { if (acceptKw('with')) { kw('time'); kw('zone'); name += 'tz'; } else if (acceptKw('without')) { kw('time'); kw('zone'); } }
      const args = [];
      if (acceptOp('(')) { do { const x = peek(); if (x.k !== 'num') err(near()); pos++; args.push(x.v); } while (acceptOp(',')); op(')'); }
      return normType(name, args);
    }
    function primary() {
      const x = peek();
      if (x.k === 'num') { pos++; return { t: 'num', v: x.v, dec: x.dec }; }
      if (x.k === 'str') { pos++; return { t: 'str', v: x.v }; }
      if (x.k === 'op' && x.v === '(') {
        pos++;
        if (isKw('select') || isKw('with')) { const q = query(); op(')'); return { t: 'scalarsub', q }; }
        const e = expr(); op(')'); return { t: 'paren', e };
      }
      if (x.k === 'qid') { pos++; return colRef(x.v); }
      if (x.k !== 'id') err(near());
      const w = x.v;
      if (w === 'null') { pos++; return { t: 'null' }; }
      if (w === 'true' || w === 'false') { pos++; return { t: 'bool', v: w === 'true' }; }
      if (w === 'case') return caseE();
      if (w === 'exists') { pos++; op('('); const q = query(); op(')'); return { t: 'exists', q }; }
      if (w === 'cast') { pos++; op('('); const e = expr(); kw('as'); const type = typeName(); op(')'); return { t: 'cast', e, type }; }
      if (w === 'interval' && T[pos + 1].k === 'str') { pos += 2; return { t: 'interval', days: parseInterval(T[pos - 1].v) }; }
      if ((w === 'date' || w === 'timestamp' || w === 'timestamptz') && T[pos + 1].k === 'str') { pos += 2; return { t: 'cast', e: { t: 'str', v: T[pos - 1].v }, type: normType(w, []) }; }
      if (w === 'current_date') { pos++; return { t: 'str', v: TODAY }; }
      if (w === 'extract' && isOp('(', 1)) { pos += 2; const f = identAny(); kw('from'); const e = expr(); op(')'); return { t: 'func', name: 'extract', args: [{ t: 'str', v: f }, e] }; }
      if (RESERVED.has(w) && !(isOp('(', 1) && ['left', 'right'].includes(w))) err(near());
      pos++;
      if (isOp('(')) return funcCall(w);
      return colRef(x.raw === x.v ? w : w);
    }
    function colRef(first) {
      if (acceptOp('.')) { const name = identAny(); return { t: 'col', tbl: first, name }; }
      return { t: 'col', tbl: null, name: first };
    }
    function caseE() {
      kw('case'); let subject = null;
      if (!isKw('when')) subject = expr();
      const whens = [];
      while (acceptKw('when')) { const c = expr(); kw('then'); whens.push([c, expr()]); }
      if (!whens.length) err(near());
      const els = acceptKw('else') ? expr() : null; kw('end');
      return { t: 'case', subject, whens, els };
    }
    function funcCall(name) {
      op('(');
      const f = { t: 'func', name, args: [], distinct: false, star: false, filter: null, over: null, order: null };
      if (acceptOp('*')) f.star = true;
      else if (!isOp(')')) {
        if (acceptKw('distinct')) f.distinct = true; else acceptKw('all');
        do f.args.push(expr()); while (acceptOp(','));
        if (acceptKw('order')) { kw('by'); f.order = orderList(); }
      }
      op(')');
      if (acceptKw('filter')) { op('('); kw('where'); f.filter = expr(); op(')'); }
      if (acceptKw('over')) {
        if (!isOp('(')) err('named windows are not supported here; write OVER (...)');
        op('('); const w = { partition: [], order: [], frame: null };
        if (acceptKw('partition')) { kw('by'); do w.partition.push(expr()); while (acceptOp(',')); }
        if (acceptKw('order')) { kw('by'); w.order = orderList(); }
        if (isKw('rows') || isKw('range') || isKw('groups')) {
          const mode = peek().v; pos++;
          if (mode === 'groups') err('GROUPS frames are not supported here');
          let a, b;
          if (acceptKw('between')) { a = bound(); kw('and'); b = bound(); } else { a = bound(); b = { k: 'current' }; }
          w.frame = { mode, a, b };
        }
        op(')'); f.over = w;
      }
      return f;
    }
    function bound() {
      if (acceptKw('unbounded')) { if (acceptKw('preceding')) return { k: 'unb_pre' }; kw('following'); return { k: 'unb_fol' }; }
      if (acceptKw('current')) { kw('row'); return { k: 'current' }; }
      const e = otherE();
      if (acceptKw('preceding')) return { k: 'pre', e };
      kw('following'); return { k: 'fol', e };
    }
    /* ---- DDL / DML ---- */
    function create() {
      kw('create');
      if (acceptKw('or')) { kw('replace'); kw('view'); return viewDef(true); }
      if (acceptKw('view')) return viewDef(false);
      if (acceptKw('index') || (acceptKw('unique') && (kw('index'), true))) { if (!isKw('on')) ident(); kw('on'); const table = ident(); op('('); const cols = []; do cols.push(ident()); while (acceptOp(',')); op(')'); return { t: 'createindex', table, cols }; }
      kw('table');
      let ifne = false; if (acceptKw('if')) { kw('not'); kw('exists'); ifne = true; }
      const name = ident(); op('(');
      const cols = [], cons = [];
      do {
        if (isKw('constraint') || isKw('primary') || isKw('unique') || isKw('check') || isKw('foreign')) cons.push(tableCons());
        else cols.push(colDef());
      } while (acceptOp(','));
      op(')');
      return { t: 'create', name, cols, cons, ifne };
    }
    function viewDef(replace) { const name = ident(); kw('as'); return { t: 'createview', name, q: query(), replace }; }
    function refClause(c) {
      c.refTable = ident(); c.refCols = null;
      if (acceptOp('(')) { c.refCols = []; do c.refCols.push(ident()); while (acceptOp(',')); op(')'); }
      c.onDelete = 'no action'; c.onUpdate = 'no action';
      while (acceptKw('on')) {
        const which = acceptKw('delete') ? 'onDelete' : (kw('update'), 'onUpdate');
        if (acceptKw('cascade')) c[which] = 'cascade';
        else if (acceptKw('restrict')) c[which] = 'restrict';
        else if (acceptKw('set')) { if (acceptKw('null')) c[which] = 'set null'; else { kw('default'); c[which] = 'set default'; } }
        else { kw('no'); kw('action'); c[which] = 'no action'; }
      }
    }
    function colDef() {
      const name = ident(); const type = typeName();
      const c = { name, type, notNull: false, pk: false, unique: false, def: null, checks: [], refs: [], identity: null, cname: {} };
      for (;;) {
        let cname = null;
        if (acceptKw('constraint')) cname = ident();
        if (acceptKw('primary')) { kw('key'); c.pk = true; c.cname.pk = cname; }
        else if (acceptKw('not')) { kw('null'); c.notNull = true; }
        else if (acceptKw('null')) { /* explicit nullable */ }
        else if (acceptKw('unique')) { c.unique = true; c.cname.unique = cname; }
        else if (acceptKw('default')) c.def = otherE();
        else if (acceptKw('check')) { op('('); c.checks.push({ e: expr(), name: cname }); op(')'); }
        else if (acceptKw('references')) { const r = { name: cname }; refClause(r); c.refs.push(r); }
        else if (acceptKw('generated')) { const always = acceptKw('always'); if (!always) { kw('by'); kw('default'); } kw('as'); kw('identity'); c.identity = always ? 'always' : 'default'; }
        else { if (cname) err(near()); break; }
      }
      if (['serial', 'bigserial', 'smallserial'].includes(c.type.base)) { c.identity = 'serial'; c.type = normType(c.type.base === 'bigserial' ? 'bigint' : 'integer', []); }
      return c;
    }
    function tableCons() {
      let name = null; if (acceptKw('constraint')) name = ident();
      const list = () => { op('('); const a = []; do a.push(ident()); while (acceptOp(',')); op(')'); return a; };
      if (acceptKw('primary')) { kw('key'); return { k: 'pk', cols: list(), name }; }
      if (acceptKw('unique')) return { k: 'unique', cols: list(), name };
      if (acceptKw('check')) { op('('); const e = expr(); op(')'); return { k: 'check', e, name }; }
      kw('foreign'); kw('key'); const cols = list(); kw('references'); const c = { k: 'fk', cols, name }; refClause(c); return c;
    }
    function insert() {
      kw('insert'); kw('into'); const table = ident(); let alias = null; if (acceptKw('as')) alias = ident();
      let cols = null;
      if (isOp('(') && !(isKw('select', 1) || isKw('with', 1))) { pos++; cols = []; do cols.push(ident()); while (acceptOp(',')); op(')'); }
      if (acceptKw('overriding')) err('OVERRIDING is not supported here');
      let rows = null, q = null;
      if (acceptKw('default')) { kw('values'); rows = [[]]; return { t: 'insert', table, cols: [], rows, q, defaultValues: true, returning: returning() }; }
      if (acceptKw('values')) {
        rows = [];
        do { op('('); const r = []; do { if (acceptKw('default')) r.push({ t: 'default' }); else r.push(expr()); } while (acceptOp(',')); op(')'); rows.push(r); } while (acceptOp(','));
      } else q = query();
      if (isKw('on')) err('ON CONFLICT is not supported here');
      return { t: 'insert', table, cols, rows, q, returning: returning() };
    }
    function returning() {
      if (!acceptKw('returning')) return null;
      const items = [];
      do { if (acceptOp('*')) items.push({ star: true }); else { const e = expr(); let alias = null; if (acceptKw('as')) alias = identAny(); items.push({ e, alias }); } } while (acceptOp(','));
      return items;
    }
    function update() {
      kw('update'); const table = ident(); let alias = null;
      if (acceptKw('as')) alias = ident(); else if (peek().k === 'id' && !RESERVED.has(peek().v)) alias = ident();
      kw('set'); const sets = [];
      do { const col = ident(); op('='); sets.push({ col, e: acceptKw('default') ? { t: 'default' } : expr() }); } while (acceptOp(','));
      if (isKw('from')) err('UPDATE ... FROM is not supported here');
      const where = acceptKw('where') ? expr() : null;
      return { t: 'update', table, alias, sets, where, returning: returning() };
    }
    function del() {
      kw('delete'); kw('from'); const table = ident(); let alias = null;
      if (acceptKw('as')) alias = ident(); else if (peek().k === 'id' && !RESERVED.has(peek().v)) alias = ident();
      if (isKw('using')) err('DELETE ... USING is not supported here');
      const where = acceptKw('where') ? expr() : null;
      return { t: 'delete', table, alias, where, returning: returning() };
    }
    function alter() {
      kw('alter'); kw('table'); acceptKw('only'); const table = ident(); const acts = [];
      do {
        if (acceptKw('add')) {
          if (isKw('constraint') || isKw('primary') || isKw('unique') || isKw('check') || isKw('foreign')) acts.push({ k: 'addcons', c: tableCons() });
          else { acceptKw('column'); let ifne = false; if (acceptKw('if')) { kw('not'); kw('exists'); ifne = true; } acts.push({ k: 'addcol', c: colDef(), ifne }); }
        } else if (acceptKw('drop')) {
          if (acceptKw('constraint')) { const name = ident(); acts.push({ k: 'dropcons', name }); }
          else { acceptKw('column'); let ife = false; if (acceptKw('if')) { kw('exists'); ife = true; } const col = ident(); const cascade = acceptKw('cascade'); if (!cascade) acceptKw('restrict'); acts.push({ k: 'dropcol', col, ife, cascade }); }
        } else if (acceptKw('rename')) {
          if (acceptKw('to')) acts.push({ k: 'renametable', to: ident() });
          else { acceptKw('column'); const from = ident(); kw('to'); acts.push({ k: 'renamecol', from, to: ident() }); }
        } else if (acceptKw('alter')) {
          acceptKw('column'); const col = ident();
          if (acceptKw('set')) { if (acceptKw('not')) { kw('null'); acts.push({ k: 'setnotnull', col }); } else { kw('default'); acts.push({ k: 'setdefault', col, e: otherE() }); } }
          else if (acceptKw('drop')) { if (acceptKw('not')) { kw('null'); acts.push({ k: 'dropnotnull', col }); } else { kw('default'); acts.push({ k: 'dropdefault', col }); } }
          else if (acceptKw('type')) { acts.push({ k: 'settype', col, type: typeName() }); }
          else err(near());
        } else err(near());
      } while (acceptOp(','));
      return { t: 'alter', table, acts };
    }
    function drop() {
      kw('drop'); const what = acceptKw('view') ? 'view' : (kw('table'), 'table');
      let ife = false; if (acceptKw('if')) { kw('exists'); ife = true; }
      const names = []; do names.push(ident()); while (acceptOp(','));
      const cascade = acceptKw('cascade'); if (!cascade) acceptKw('restrict');
      return { t: 'drop', what, names, ife, cascade };
    }
    return { statements, expr: () => { const e = expr(); if (peek().k !== 'eof') err(near()); return e; } };
  }

  /* ---------------- types ---------------- */
  const TODAY = '2026-12-04';
  function normType(name, args) {
    const map = { int: 'integer', int4: 'integer', int2: 'smallint', int8: 'bigint', decimal: 'numeric', bool: 'boolean', float8: 'double precision', float: 'double precision', float4: 'real', 'character': 'char', datetime: 'datetime' };
    const base = map[name] || name;
    const known = ['integer', 'smallint', 'bigint', 'numeric', 'real', 'double precision', 'text', 'varchar', 'char', 'boolean', 'date', 'timestamp', 'timestamptz', 'time', 'serial', 'bigserial', 'smallserial', 'money', 'interval'];
    if (!known.includes(base)) err(`type "${name}" does not exist`);
    const ty = { base, args };
    ty.show = base + (args.length ? `(${args.join(',')})` : '');
    return ty;
  }
  const isIntType = b => ['integer', 'smallint', 'bigint'].includes(b);
  const isNumType = b => isIntType(b) || ['numeric', 'real', 'double precision', 'money'].includes(b);
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TS_RE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?([+-]\d{2}(:?\d{2})?|Z)?$/;
  const validDate = s => { if (!DATE_RE.test(s.slice(0, 10))) return false; const [y, m, d] = s.slice(0, 10).split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d)); return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d; };
  const dayNum = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
  const fromDay = n => new Date(n * 86400000).toISOString().slice(0, 10);
  function parseInterval(s) {
    const m = String(s).trim().toLowerCase().match(/^(-?\d+)\s*(day|days|d|week|weeks|month|months|mon|year|years)?$/);
    if (!m) err(`invalid input syntax for type interval: "${s}"`);
    const k = +m[1], u = m[2] || 'day';
    if (/^d/.test(u)) return k; if (/^w/.test(u)) return 7 * k;
    if (/^mon/.test(u)) return { months: k }; return { months: 12 * k };
  }
  function addDays(dateStr, days, sign) {
    if (typeof days === 'object') { const [y, mo, d] = dateStr.slice(0, 10).split('-').map(Number); const t = y * 12 + (mo - 1) + sign * days.months; const ny = Math.floor(t / 12), nm = t % 12 + 1; const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate(); return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}` + dateStr.slice(10); }
    return fromDay(dayNum(dateStr) + sign * days) + dateStr.slice(10);
  }
  /* coerce a value to a column type, as INSERT/UPDATE do */
  function coerce(v, ty, colName) {
    if (v === null || v === undefined) return null;
    const b = ty.base;
    const bad = () => err(`invalid input syntax for type ${b === 'integer' ? 'integer' : b === 'timestamptz' ? 'timestamp with time zone' : b}: "${v}"`);
    if (isNumType(b)) {
      let x = v;
      if (typeof v === 'boolean') err(`column "${colName}" is of type ${b} but expression is of type boolean`);
      if (typeof v === 'string') { if (!/^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(v)) bad(); if (isIntType(b) && !/^\s*[-+]?\d+\s*$/.test(v)) bad(); x = parseFloat(v); }
      if (isIntType(b)) { x = Math.sign(x) * Math.round(Math.abs(x)); const lim = b === 'smallint' ? 32767 : b === 'integer' ? 2147483647 : 9e18; if (Math.abs(x) > lim) err(`${b} out of range`); return x; }
      if (b === 'numeric' && ty.args.length) { const p = ty.args[0], s = ty.args[1] || 0; const r = roundHalfAway(x, s); if (Math.abs(r) >= Math.pow(10, p - s)) err('numeric field overflow', `A field with precision ${p}, scale ${s} must round to an absolute value less than ${p - s === 0 ? '1' : '10^' + (p - s)}.`); return r; }
      return x;
    }
    if (b === 'text' || b === 'varchar' || b === 'char') {
      let s = typeof v === 'string' ? v : typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v);
      if (typeof v === 'number' && false) bad();
      if (b === 'varchar' && ty.args.length && s.length > ty.args[0]) { if (s.slice(ty.args[0]).trim() === '') s = s.slice(0, ty.args[0]); else err(`value too long for type character varying(${ty.args[0]})`); }
      if (b === 'char') { const n = ty.args[0] || 1; if (s.length > n) { if (s.slice(n).trim() === '') s = s.slice(0, n); else err(`value too long for type character(${n})`); } s = s.padEnd(n); }
      return s;
    }
    if (b === 'boolean') {
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') err(`column "${colName}" is of type boolean but expression is of type integer`);
      const s = String(v).trim().toLowerCase();
      if (['t', 'true', 'y', 'yes', 'on', '1'].includes(s)) return true;
      if (['f', 'false', 'n', 'no', 'off', '0'].includes(s)) return false;
      err(`invalid input syntax for type boolean: "${v}"`);
    }
    if (b === 'date') {
      if (typeof v !== 'string') err(`column "${colName}" is of type date but expression is of type ${typeof v === 'number' ? 'integer' : 'boolean'}`);
      const s = v.trim(); if (!(DATE_RE.test(s) || TS_RE.test(s))) err(`invalid input syntax for type date: "${v}"`); if (!validDate(s)) err(`date/time field value out of range: "${v}"`);
      return s.slice(0, 10);
    }
    if (b === 'timestamp' || b === 'timestamptz') {
      if (typeof v !== 'string') err(`column "${colName}" is of type ${b === 'timestamp' ? 'timestamp without time zone' : 'timestamp with time zone'} but expression is of type ${typeof v === 'number' ? 'integer' : 'boolean'}`);
      const s = v.trim(); if (DATE_RE.test(s) && validDate(s)) return s + ' 00:00';
      if (!TS_RE.test(s)) bad(); if (!validDate(s)) err(`date/time field value out of range: "${v}"`);
      return s.replace('T', ' ');
    }
    if (b === 'time') { if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(String(v).trim())) bad(); return String(v).trim(); }
    return v;
  }
  function roundHalfAway(x, s) { const f = Math.pow(10, s); const r = Math.round(Math.abs(x) * f + 1e-9) / f; return x < 0 ? -r : r; }

  /* ---------------- value helpers ---------------- */
  const isDateLike = v => typeof v === 'string' && DATE_RE.test(v.slice(0, 10)) && (v.length === 10 || TS_RE.test(v));
  function cmpVals(a, b) {
    // a, b non-null. returns -1/0/1, coercing numeric strings when compared with numbers
    if (typeof a === 'number' && typeof b === 'string') { const x = numOf(b); return a < x ? -1 : a > x ? 1 : 0; }
    if (typeof a === 'string' && typeof b === 'number') { const x = numOf(a); return x < b ? -1 : x > b ? 1 : 0; }
    if (typeof a === 'boolean' && typeof b === 'string') b = coerce(b, { base: 'boolean', args: [] });
    if (typeof b === 'boolean' && typeof a === 'string') a = coerce(a, { base: 'boolean', args: [] });
    if (typeof a !== typeof b) err(`operator does not exist: ${typeName(a)} = ${typeName(b)}`);
    if (typeof a === 'string' && a.length === 16 && b.length === 10 && isDateLike(a) && isDateLike(b)) b = b + ' 00:00';
    if (typeof a === 'string' && b.length === 16 && a.length === 10 && isDateLike(a) && isDateLike(b)) a = a + ' 00:00';
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const typeName = v => typeof v === 'number' ? 'integer' : typeof v === 'boolean' ? 'boolean' : 'text';
  function numOf(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && /^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(v)) return parseFloat(v);
    if (typeof v === 'boolean') err('operator does not exist: boolean + integer');
    err(`invalid input syntax for type numeric: "${v}"`);
  }
  // sort comparator with nulls: ASC → NULLS LAST, DESC → NULLS FIRST (PostgreSQL defaults)
  function sortCmp(a, b, desc, nulls) {
    const nl = nulls || (desc ? 'first' : 'last');
    if (a === null && b === null) return 0;
    if (a === null) return nl === 'first' ? -1 : 1;
    if (b === null) return nl === 'first' ? 1 : -1;
    const c = cmpVals(a, b); return desc ? -c : c;
  }
  const keyOf = v => v === null ? '\u0000N' : typeof v === 'number' ? 'n' + (Math.round(v * 1e9) / 1e9) : typeof v === 'boolean' ? 'b' + v : 's' + v;
  const rowKey = r => r.map(keyOf).join('\u0001');

  /* ---------------- expression helpers ---------------- */
  const AGGS = new Set(['count', 'sum', 'avg', 'min', 'max', 'string_agg', 'bool_and', 'bool_or', 'every', 'array_agg']);
  const WINONLY = new Set(['row_number', 'rank', 'dense_rank', 'ntile', 'lag', 'lead', 'first_value', 'last_value', 'nth_value', 'percent_rank', 'cume_dist']);
  const isAgg = e => e.t === 'func' && AGGS.has(e.name) && !e.over;
  const isWin = e => e.t === 'func' && !!e.over;
  function walk(e, f, intoSub = false) {
    if (!e || typeof e !== 'object') return;
    if (f(e) === false) return;
    const kids = [];
    switch (e.t) {
      case 'bin': kids.push(e.l, e.r); break;
      case 'not': case 'neg': case 'paren': case 'isnull': case 'istruth': case 'cast': kids.push(e.e); break;
      case 'isdistinct': kids.push(e.l, e.r); break;
      case 'between': kids.push(e.e, e.lo, e.hi); break;
      case 'in': kids.push(e.e, ...e.list); break;
      case 'insub': kids.push(e.e); break;
      case 'like': kids.push(e.e, e.p); break;
      case 'case': if (e.subject) kids.push(e.subject); e.whens.forEach(([a, b]) => kids.push(a, b)); if (e.els) kids.push(e.els); break;
      case 'func': kids.push(...e.args); if (e.filter) kids.push(e.filter); if (e.over) { kids.push(...e.over.partition, ...e.over.order.map(o => o.e)); } if (e.order) kids.push(...e.order.map(o => o.e)); break;
    }
    kids.forEach(k => walk(k, f, intoSub));
  }
  const hasAgg = e => { let f = false; walk(e, x => { if (isAgg(x)) { f = true; return false; } if (isWin(x)) { x.args.forEach(a => { if (hasAgg(a)) f = true; }); x.over.partition.forEach(a => { if (hasAgg(a)) f = true; }); x.over.order.forEach(o => { if (hasAgg(o.e)) f = true; }); return false; } if (x.t === 'scalarsub' || x.t === 'exists' || x.t === 'insub') return x.t === 'insub' ? undefined : false; }); return f; };
  const hasWin = e => { let f = false; walk(e, x => { if (isWin(x)) { f = true; return false; } }); return f; };
  function exprKey(e) {
    // structural key for GROUP BY matching
    return JSON.stringify(e, (k, v) => k === 'id' ? undefined : (v && v.t === 'paren') ? v.e : v);
  }
  function exprName(e) {
    if (e.t === 'paren') return exprName(e.e);
    if (e.t === 'col') return e.name;
    if (e.t === 'func') return e.name === 'extract' ? 'extract' : e.name;
    if (e.t === 'cast') return e.e.t === 'col' ? e.e.name : e.e.t === 'str' ? e.type.base : exprName(e.e);
    if (e.t === 'case') return 'case';
    if (e.t === 'scalarsub') { const it = (e.q.body.items || [])[0]; return it && !it.star ? (it.alias || exprName(it.e)) : '?column?'; }
    if (e.t === 'exists') return 'exists';
    return '?column?';
  }

  /* ---------------- database ---------------- */
  function Database() {
    this.tables = new Map(); this.views = new Map(); this.indexes = [];
  }
  const cloneDB = db => { const d = new Database(); db.tables.forEach((t, k) => d.tables.set(k, Object.assign({}, t, { cols: t.cols.map(c => Object.assign({}, c)), rows: t.rows.map(r => r.slice()), cons: t.cons.slice(), seq: Object.assign({}, t.seq) }))); db.views.forEach((v, k) => d.views.set(k, v)); d.indexes = db.indexes.slice(); return d; };

  /* ---------------- query execution ---------------- */
  // relation: { cols: [{tbl, name, hidden?, type?}], rows: [[...]] }
  function Exec(db) {
    const self = {};
    function lookupCol(cols, tbl, name) {
      const hits = [];
      cols.forEach((c, i) => { if (c.name !== name) return; if (tbl) { if (c.tbl === tbl) hits.push(i); } else if (!c.hidden) hits.push(i); });
      return hits;
    }
    function resolve(ctx, tbl, name) {
      for (let c = ctx, depth = 0; c; c = c.outer, depth++) {
        if (!c.cols) continue;
        const hits = lookupCol(c.cols, tbl, name);
        if (hits.length > 1) err(`column reference "${name}" is ambiguous`);
        if (hits.length === 1) return { c, i: hits[0], depth };
        if (tbl && c.cols.some(x => x.tbl === tbl) && !hits.length) err(`column ${tbl}.${name} does not exist`);
      }
      if (tbl) {
        // was the table name used at all?
        let known = false; for (let c = ctx; c; c = c.outer) if (c.cols && c.cols.some(x => x.tbl === tbl || x.tblName === tbl)) known = true;
        if (!known) err(`missing FROM-clause entry for table "${tbl}"`);
        err(`invalid reference to FROM-clause entry for table "${tbl}"`, 'Perhaps you meant to reference the table alias.');
      }
      err(`column "${name}" does not exist`);
    }
    function truthy(v) { if (v === null) return null; if (typeof v === 'boolean') return v; if (typeof v === 'string') return coerce(v, { base: 'boolean', args: [] }); err(`argument of WHERE must be type boolean, not type integer`); }
    function ev(e, ctx) {
      switch (e.t) {
        case 'num': return e.v;
        case 'str': return e.v;
        case 'null': return null;
        case 'bool': return e.v;
        case 'paren': return ev(e.e, ctx);
        case 'interval': return { interval: e.days };
        case 'default': err('DEFAULT is not allowed in this context');
        case 'col': {
          const r = resolve(ctx, e.tbl, e.name);
          if (r.c.groupCheck && !r.c.inAgg) r.c.groupCheck(r.i, e);
          return r.c.row[r.i];
        }
        case 'neg': { const v = ev(e.e, ctx); return v === null ? null : -numOf(v); }
        case 'not': { const v = truthy(ev(e.e, ctx)); return v === null ? null : !v; }
        case 'isnull': { const v = ev(e.e, ctx); const r = v === null; return e.not ? !r : r; }
        case 'istruth': { const v = truthy(ev(e.e, ctx)); const r = v === e.v; return e.not ? !r : r; }
        case 'isdistinct': { const a = ev(e.l, ctx), b = ev(e.r, ctx); const same = (a === null && b === null) || (a !== null && b !== null && cmpVals(a, b) === 0); return e.not ? same : !same; }
        case 'bin': return binop(e, ctx);
        case 'between': { const v = ev(e.e, ctx), lo = ev(e.lo, ctx), hi = ev(e.hi, ctx); const a = v === null || lo === null ? null : cmpVals(v, lo) >= 0, b = v === null || hi === null ? null : cmpVals(v, hi) <= 0; const r = and3(a, b); return e.not ? not3(r) : r; }
        case 'in': { const v = ev(e.e, ctx); if (v === null) return null; let sawNull = false; for (const x of e.list) { const w = ev(x, ctx); if (w === null) { sawNull = true; continue; } if (cmpVals(v, w) === 0) return !e.not; } return sawNull ? null : e.not; }
        case 'insub': { const v = ev(e.e, ctx); const res = runQuery(e.q, ctx, ctx.env); if (res.cols.length !== 1) err('subquery has too many columns'); if (v === null) return res.rows.length ? null : e.not; let sawNull = false; for (const r of res.rows) { if (r[0] === null) { sawNull = true; continue; } if (cmpVals(v, r[0]) === 0) return !e.not; } return sawNull ? null : e.not; }
        case 'exists': return runQuery(e.q, ctx, ctx.env).rows.length > 0;
        case 'scalarsub': { const res = runQuery(e.q, ctx, ctx.env); if (res.cols.length !== 1) err('subquery must return only one column'); if (res.rows.length > 1) err('more than one row returned by a subquery used as an expression'); return res.rows.length ? res.rows[0][0] : null; }
        case 'like': { const v = ev(e.e, ctx), p = ev(e.p, ctx); if (v === null || p === null) return null; const re = new RegExp('^' + String(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '[\\s\\S]*').replace(/_/g, '[\\s\\S]') + '$', e.ci ? 'i' : ''); const r = re.test(String(v)); return e.not ? !r : r; }
        case 'case': {
          if (e.subject) { const s = ev(e.subject, ctx); for (const [w, t] of e.whens) { const x = ev(w, ctx); if (s !== null && x !== null && cmpVals(s, x) === 0) return ev(t, ctx); } }
          else for (const [w, t] of e.whens) if (truthy(ev(w, ctx)) === true) return ev(t, ctx);
          return e.els ? ev(e.els, ctx) : null;
        }
        case 'cast': { const v = ev(e.e, ctx); if (v === null) return null; if (e.type.base === 'text' || e.type.base === 'varchar') return typeof v === 'number' ? fmtNum(v) : String(v); if (e.type.base === 'date' && typeof v === 'string' && v.length > 10 && TS_RE.test(v)) return v.slice(0, 10); if (isIntType(e.type.base) && typeof v === 'number') return Math.sign(v) * Math.round(Math.abs(v)); return coerce(v, e.type, '?'); }
        case 'func': return func(e, ctx);
        default: err('unsupported expression ' + e.t);
      }
    }
    const and3 = (a, b) => a === false || b === false ? false : a === null || b === null ? null : true;
    const not3 = a => a === null ? null : !a;
    function binop(e, ctx) {
      const o = e.op;
      if (o === 'and') { const a = truthy(ev(e.l, ctx)); if (a === false) return false; const b = truthy(ev(e.r, ctx)); return and3(a, b); }
      if (o === 'or') { const a = truthy(ev(e.l, ctx)); if (a === true) return true; const b = truthy(ev(e.r, ctx)); if (b === true) return true; return a === null || b === null ? null : false; }
      const a = ev(e.l, ctx), b = ev(e.r, ctx);
      if (o === '||') return a === null || b === null ? null : fmtCat(a) + fmtCat(b);
      if (a === null || b === null) return null;
      if (['=', '<>', '<', '>', '<=', '>='].includes(o)) {
        if (typeof a === 'object' || typeof b === 'object') err('cannot compare an interval here');
        const c = cmpVals(a, b);
        return o === '=' ? c === 0 : o === '<>' ? c !== 0 : o === '<' ? c < 0 : o === '>' ? c > 0 : o === '<=' ? c <= 0 : c >= 0;
      }
      // date arithmetic
      if ((o === '+' || o === '-') && isDateLike(a) && b && typeof b === 'object') return addDays(a, b.interval, o === '+' ? 1 : -1);
      if ((o === '+' || o === '-') && isDateLike(a) && a.length === 10 && typeof b === 'number' && Number.isInteger(b)) return fromDay(dayNum(a) + (o === '+' ? b : -b));
      if (o === '-' && isDateLike(a) && isDateLike(b) && a.length === 10 && b.length === 10) return dayNum(a) - dayNum(b);
      const x = numOf(a), y = numOf(b);
      const intDiv = isIntExpr(e.l, ctx) && isIntExpr(e.r, ctx);
      switch (o) {
        case '+': return x + y;
        case '-': return x - y;
        case '*': return x * y;
        case '/': if (y === 0) err('division by zero'); return intDiv ? Math.trunc(x / y) : x / y;
        case '%': if (y === 0) err('division by zero'); return x % y;
      }
      err('unknown operator ' + o);
    }
    // static "is this an integer-typed expression?" for integer division
    function isIntExpr(e, ctx) {
      switch (e.t) {
        case 'num': return !e.dec;
        case 'paren': case 'neg': return isIntExpr(e.e, ctx);
        case 'col': { try { const r = resolve(ctx, e.tbl, e.name); const ty = r.c.cols[r.i].type; return ty ? isIntType(ty.base) : Number.isInteger(r.c.row[r.i]); } catch (x) { return false; } }
        case 'bin': return ['+', '-', '*', '/', '%'].includes(e.op) && isIntExpr(e.l, ctx) && isIntExpr(e.r, ctx);
        case 'cast': return isIntType(e.type.base);
        case 'func': return ['count', 'row_number', 'rank', 'dense_rank', 'ntile', 'length', 'char_length'].includes(e.name) || (['sum', 'min', 'max', 'lag', 'lead', 'first_value', 'last_value', 'coalesce', 'abs'].includes(e.name) && e.args.length > 0 && isIntExpr(e.args[0], ctx)) || (e.name === 'extract');
        case 'scalarsub': return false;
        default: return false;
      }
    }
    const fmtCat = v => typeof v === 'number' ? fmtNum(v) : typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v);
    function func(e, ctx) {
      const n = e.name;
      if (e.over) { if (!ctx.win || !ctx.win.has(e)) err('window functions are not allowed here'); return ctx.win.get(e); }
      if (WINONLY.has(n)) err(`window function ${n} requires an OVER clause`);
      if (AGGS.has(n)) return aggregate(e, ctx);
      if (e.filter) err(`FILTER specified, but ${n} is not an aggregate function`);
      const A = e.args.map(a => ev(a, ctx));
      const need = k => { if (A.length !== k) err(`function ${n}(${A.map(typeName).join(', ')}) does not exist`); };
      switch (n) {
        case 'coalesce': for (const v of A) if (v !== null) return v; return null;
        case 'nullif': need(2); return A[0] !== null && A[1] !== null && cmpVals(A[0], A[1]) === 0 ? null : A[0];
        case 'greatest': case 'least': { const xs = A.filter(v => v !== null); if (!xs.length) return null; return xs.reduce((m, v) => (n === 'greatest' ? cmpVals(v, m) > 0 : cmpVals(v, m) < 0) ? v : m); }
        case 'lower': need(1); return A[0] === null ? null : String(A[0]).toLowerCase();
        case 'upper': need(1); return A[0] === null ? null : String(A[0]).toUpperCase();
        case 'length': case 'char_length': need(1); return A[0] === null ? null : String(A[0]).length;
        case 'btrim': case 'trim': return A[0] === null ? null : String(A[0]).trim();
        case 'ltrim': return A[0] === null ? null : String(A[0]).replace(/^\s+/, '');
        case 'rtrim': return A[0] === null ? null : String(A[0]).replace(/\s+$/, '');
        case 'concat': return A.map(v => v === null ? '' : fmtCat(v)).join('');
        case 'substr': case 'substring': { if (A[0] === null) return null; const s = String(A[0]); const st = Math.max(1, A[1]); return A.length > 2 ? s.substr(st - 1, A[2] - (st - A[1])) : s.slice(st - 1); }
        case 'round': { if (A[0] === null) return null; const s = A.length > 1 ? A[1] : 0; return roundHalfAway(numOf(A[0]), s); }
        case 'trunc': { if (A[0] === null) return null; const f = Math.pow(10, A[1] || 0); return Math.trunc(numOf(A[0]) * f) / f; }
        case 'abs': return A[0] === null ? null : Math.abs(numOf(A[0]));
        case 'ceil': case 'ceiling': return A[0] === null ? null : Math.ceil(numOf(A[0]));
        case 'floor': return A[0] === null ? null : Math.floor(numOf(A[0]));
        case 'sqrt': return A[0] === null ? null : Math.sqrt(numOf(A[0]));
        case 'power': return A[0] === null || A[1] === null ? null : Math.pow(numOf(A[0]), numOf(A[1]));
        case 'now': return TODAY + ' 12:00';
        case 'date_trunc': { if (A[1] === null) return null; const f = String(A[0]).toLowerCase(), d = String(A[1]); if (f === 'month') return d.slice(0, 8) + '01' + (d.length > 10 ? ' 00:00' : ''); if (f === 'year') return d.slice(0, 5) + '01-01' + (d.length > 10 ? ' 00:00' : ''); if (f === 'day') return d.slice(0, 10) + (d.length > 10 ? ' 00:00' : ''); if (f === 'week') { const dn = dayNum(d); const dow = (new Date(dn * 86400000).getUTCDay() + 6) % 7; return fromDay(dn - dow) + (d.length > 10 ? ' 00:00' : ''); } err(`unit "${f}" not supported here`); }
        case 'extract': case 'date_part': { if (A[1] === null) return null; const f = String(A[0]).toLowerCase(), d = String(A[1]); if (f === 'year') return +d.slice(0, 4); if (f === 'month') return +d.slice(5, 7); if (f === 'day') return +d.slice(8, 10); if (f === 'dow') return new Date(dayNum(d) * 86400000).getUTCDay(); if (f === 'hour') return +(d.slice(11, 13) || 0); err(`unit "${f}" not supported here`); }
        case 'to_char': { if (A[0] === null) return null; const d = String(A[0]), f = String(A[1]); if (f === 'YYYY-MM') return d.slice(0, 7); if (f === 'YYYY') return d.slice(0, 4); if (f === 'Mon') return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+d.slice(5, 7) - 1]; return d; }
      }
      err(`function ${n}(${A.map(typeName).join(', ')}) does not exist`);
    }
    function aggregate(e, ctx) {
      if (ctx.inAgg) err('aggregate function calls cannot be nested');
      if (!ctx.group) err(`aggregate functions are not allowed ${ctx.where || 'here'}`);
      let rows = ctx.group;
      const sub = r => Object.assign({}, ctx, { row: r, group: null, inAgg: true, win: null });
      if (e.filter) rows = rows.filter(r => truthy(ev(e.filter, sub(r))) === true);
      const n = e.name;
      if (n === 'count' && e.star) return rows.length;
      if (e.star) err(`${n}(*) is not allowed`);
      if (!e.args.length) err(`function ${n}() does not exist`);
      let vals = rows.map(r => ev(e.args[0], sub(r))).filter(v => v !== null);
      if (e.distinct) { const seen = new Set(); vals = vals.filter(v => { const k = keyOf(v); if (seen.has(k)) return false; seen.add(k); return true; }); }
      switch (n) {
        case 'count': return vals.length;
        case 'sum': return vals.length ? vals.reduce((s, v) => s + numOf(v), 0) : null;
        case 'avg': return vals.length ? vals.reduce((s, v) => s + numOf(v), 0) / vals.length : null;
        case 'min': return vals.length ? vals.reduce((m, v) => cmpVals(v, m) < 0 ? v : m) : null;
        case 'max': return vals.length ? vals.reduce((m, v) => cmpVals(v, m) > 0 ? v : m) : null;
        case 'bool_and': case 'every': return vals.length ? vals.every(v => truthy(v)) : null;
        case 'bool_or': return vals.length ? vals.some(v => truthy(v)) : null;
        case 'string_agg': case 'array_agg': {
          let rs = rows.map(r => ({ v: ev(e.args[0], sub(r)), k: (e.order || []).map(o => ev(o.e, sub(r))) })).filter(x => x.v !== null);
          if (e.order) rs.sort((a, b) => { for (let i = 0; i < e.order.length; i++) { const c = sortCmp(a.k[i], b.k[i], e.order[i].desc, e.order[i].nulls); if (c) return c; } return 0; });
          if (!rs.length) return null;
          const sep = n === 'string_agg' ? ev(e.args[1], sub(rows[0])) : ', ';
          return (n === 'array_agg' ? '{' : '') + rs.map(x => fmtCat(x.v)).join(sep) + (n === 'array_agg' ? '}' : '');
        }
      }
    }

    /* ---- FROM ---- */
    function scanTable(name, alias, colAliases, ctx, env) {
      const cte = env.ctes && env.ctes.get(name);
      let rel;
      if (cte) rel = { cols: cte.cols.map(c => ({ name: c.name, type: c.type })), rows: cte.rows };
      else if (db.views.has(name)) { const v = db.views.get(name); const r = runQuery(v.q, null, { ctes: new Map() }); rel = { cols: r.cols.map((c, i) => ({ name: c, type: r.types ? r.types[i] : null })), rows: r.rows }; }
      else if (db.tables.has(name)) { const t = db.tables.get(name); rel = { cols: t.cols.map(c => ({ name: c.name, type: c.type, pk: t.pkCols && t.pkCols.includes(c.name) })), rows: t.rows, pkCols: t.pkCols }; }
      else err(`relation "${name}" does not exist`);
      const tbl = alias || name;
      if (colAliases) { if (colAliases.length > rel.cols.length) err(`table "${tbl}" has ${rel.cols.length} columns available but ${colAliases.length} columns specified`); }
      return { cols: rel.cols.map((c, i) => ({ tbl, name: colAliases && colAliases[i] ? colAliases[i] : c.name, type: c.type, tblName: name, pk: c.pk, origin: tbl })), rows: rel.rows, pkCols: rel.pkCols, tbl };
    }
    function fromRel(item, ctx, env) {
      if (item.t === 'table') return scanTable(item.name, item.alias, item.cols, ctx, env);
      if (item.t === 'subfrom') { const r = runQuery(item.q, ctx, env); return { cols: r.cols.map((c, i) => ({ tbl: item.alias, name: item.cols && item.cols[i] ? item.cols[i] : c, type: r.types ? r.types[i] : null })), rows: r.rows }; }
      // join
      const L = fromRel(item.l, ctx, env), Rr = fromRel(item.r, ctx, env);
      const lt = new Set(L.cols.map(c => c.tbl).filter(Boolean)), dupe = Rr.cols.find(c => c.tbl && lt.has(c.tbl));
      if (dupe) err(`table name "${dupe.tbl}" specified more than once`);
      let using = item.using;
      if (item.natural) using = [...new Set(L.cols.filter(c => !c.hidden && Rr.cols.some(d => !d.hidden && d.name === c.name)).map(c => c.name))];
      const cols = L.cols.concat(Rr.cols);
      let pairs = [];
      const lw = L.cols.length;
      let mergeL = [], mergeR = [];
      if (using) {
        using.forEach(nm => { const a = lookupCol(L.cols, null, nm), b = lookupCol(Rr.cols, null, nm); if (a.length !== 1 || b.length !== 1) err(`column "${nm}" specified in USING clause does not exist in ${a.length !== 1 ? 'left' : 'right'} table`); mergeL.push(a[0]); mergeR.push(b[0]); });
      }
      const match = (lr, rr) => {
        if (item.kind === 'cross') return true;
        if (using) return mergeL.every((li, k) => lr[li] !== null && rr[mergeR[k]] !== null && cmpVals(lr[li], rr[mergeR[k]]) === 0);
        const c = { cols, row: lr.concat(rr), outer: ctx, group: null, where: 'in JOIN conditions', win: null, groupCheck: null, env };
        const v = ev(item.on, c); if (v !== null && typeof v !== 'boolean') err('argument of JOIN/ON must be type boolean');
        return v === true;
      };
      const lUsed = new Set(), rUsed = new Set();
      L.rows.forEach((lr, i) => Rr.rows.forEach((rr, j) => { if (match(lr, rr)) { pairs.push(lr.concat(rr)); lUsed.add(i); rUsed.add(j); } }));
      if (item.kind === 'left' || item.kind === 'full') L.rows.forEach((lr, i) => { if (!lUsed.has(i)) pairs.push(lr.concat(Rr.cols.map(() => null))); });
      if (item.kind === 'right' || item.kind === 'full') Rr.rows.forEach((rr, j) => { if (!rUsed.has(j)) pairs.push(L.cols.map(() => null).concat(rr)); });
      if (using && using.length) {
        // merged columns first, originals hidden from unqualified lookup and from *
        const mcols = using.map((nm, k) => ({ tbl: null, name: nm, type: L.cols[mergeL[k]].type, merged: true }));
        const hideL = new Set(mergeL), hideR = new Set(mergeR.map(x => x + lw));
        const ncols = mcols.concat(cols.map((c, i) => (hideL.has(i) || hideR.has(i)) ? Object.assign({}, c, { hidden: true }) : c));
        pairs = pairs.map(r => using.map((nm, k) => r[mergeL[k]] !== null ? r[mergeL[k]] : r[mergeR[k] + lw]).concat(r));
        return { cols: ncols, rows: pairs };
      }
      return { cols, rows: pairs };
    }

    /* ---- SELECT core ---- */
    function runCore(c, ctx, env, orderBy) {
      // FROM
      let rel;
      if (!c.from.length) rel = { cols: [], rows: [[]] };
      else {
        rel = fromRel(c.from[0], ctx, env);
        for (let k = 1; k < c.from.length; k++) { const r = fromRel(c.from[k], ctx, env); const lt = new Set(rel.cols.map(x => x.tbl).filter(Boolean)); const d = r.cols.find(x => x.tbl && lt.has(x.tbl)); if (d) err(`table name "${d.tbl}" specified more than once`); const rows = []; rel.rows.forEach(a => r.rows.forEach(b => rows.push(a.concat(b)))); rel = { cols: rel.cols.concat(r.cols), rows }; }
      }
      const cols = rel.cols;
      const mk = (row, extra) => Object.assign({ cols, row, outer: ctx, group: null, win: null, env }, extra || {});
      // WHERE
      let rows = rel.rows;
      if (c.where) {
        if (hasAgg(c.where)) err('aggregate functions are not allowed in WHERE');
        if (hasWin(c.where)) err('window functions are not allowed in WHERE');
        rows = rows.filter(r => { const v = ev(c.where, mk(r, { where: 'in WHERE' })); if (v !== null && typeof v !== 'boolean') err(`argument of WHERE must be type boolean, not type ${typeName(v)}`); return v === true; });
      }
      // expand select list
      const items = [];
      c.items.forEach(it => {
        if (it.star) {
          const vis = cols.map((col, i) => ({ col, i })).filter(({ col }) => it.tbl ? col.tbl === it.tbl : !col.hidden);
          if (it.tbl && !vis.length) err(`missing FROM-clause entry for table "${it.tbl}"`);
          if (!it.tbl && !cols.length) err('SELECT * with no tables specified is not valid');
          vis.forEach(({ col, i }) => items.push({ e: { t: 'col', tbl: col.tbl, name: col.name, _idx: i }, alias: col.name, starIdx: i }));
        } else items.push(it);
      });
      // group-by resolution (output alias / position allowed)
      const gb = c.groupBy.map(g => {
        if (g.t === 'num' && !g.dec) { const it = items[g.v - 1]; if (!it) err(`GROUP BY position ${g.v} is not in select list`); return it.e; }
        if (g.t === 'col' && !g.tbl && !lookupCol(cols, null, g.name).length && !(ctx && tryResolve(ctx, g))) { const it = items.find(x => x.alias === g.name); if (it) return it.e; }
        return g;
      });
      gb.forEach(g => { if (hasAgg(g)) err('aggregate functions are not allowed in GROUP BY'); if (hasWin(g)) err('window functions are not allowed in GROUP BY'); });
      const grouped = gb.length > 0 || items.some(it => hasAgg(it.e)) || (c.having != null) || (orderBy || []).some(o => hasAgg(o.e));
      let units; // each unit: ctx for evaluating select items
      if (grouped) {
        const gbKeys = gb.map(exprKey);
        // columns allowed outside aggregates: grouped plain columns + all columns of a table whose PK is grouped
        const allowed = new Set();
        gb.forEach(g => { const x = g.t === 'paren' ? g.e : g; if (x.t === 'col') { const r = tryResolveIn(cols, x); if (r != null) allowed.add(r); } });
        const byTbl = {}; cols.forEach((col, i) => { if (col.tbl) (byTbl[col.tbl] = byTbl[col.tbl] || []).push(i); });
        Object.values(byTbl).forEach(idxs => { const pk = idxs.filter(i => cols[i].pk); if (pk.length && pk.every(i => allowed.has(i))) idxs.forEach(i => allowed.add(i)); });
        cols.forEach((col, i) => { if (col.merged && allowed.has(i)) { /* merged using col */ } });
        const groupCheck = (i, e) => { if (!allowed.has(i)) { const col = cols[i]; err(`column "${col.tbl ? col.tbl + '.' : ''}${col.name}" must appear in the GROUP BY clause or be used in an aggregate function`); } };
        const map = new Map();
        rows.forEach(r => { const k = rowKey(gb.map(g => ev(g, mk(r)))); if (!map.has(k)) map.set(k, []); map.get(k).push(r); });
        let groups = [...map.values()];
        if (!gb.length && !groups.length) groups = [[]];
        units = groups.map(g => {
          const rep = g.length ? g[0] : cols.map(() => null);
          const u = mk(rep, { group: g, groupCheck, gbKeys });
          return u;
        });
        // expressions equal to a GROUP BY expression are allowed even if they mention ungrouped columns
        units.forEach(u => { u.evGrouped = e => gbKeys.includes(exprKey(e)); });
        if (c.having) {
          if (hasWin(c.having)) err('window functions are not allowed in HAVING');
          units = units.filter(u => { const v = evG(c.having, u); if (v !== null && typeof v !== 'boolean') err('argument of HAVING must be type boolean'); return v === true; });
        }
      } else units = rows.map(r => mk(r));
      // window functions
      const wins = [];
      items.forEach(it => walk(it.e, x => { if (isWin(x)) { wins.push(x); return false; } }));
      (orderBy || []).forEach(o => walk(o.e, x => { if (isWin(x)) { wins.push(x); return false; } }));
      if (wins.length) computeWindows(wins, units);
      // project
      const outCols = items.map(it => it.alias || exprName(it.e));
      const out = units.map(u => items.map(it => evG(it.e, u)));
      const types = items.map(it => staticType(it.e, cols));
      return { cols: outCols, rows: out, units, items, types, distinct: c.distinct, srcCols: cols };
    }
    function tryResolve(ctx, g) { try { resolve(ctx, g.tbl, g.name); return true; } catch (e) { return false; } }
    function tryResolveIn(cols, x) { const h = lookupCol(cols, x.tbl, x.name); return h.length === 1 ? h[0] : null; }
    // evaluate in a group context, letting whole GROUP BY expressions through the grouping check
    function evG(e, u) {
      if (!u.group) return ev(e, u);
      if (u.evGrouped && e.t !== 'col' && u.evGrouped(e)) { const save = u.groupCheck; u.groupCheck = null; try { return ev(e, u); } finally { u.groupCheck = save; } }
      // recurse manually for composite nodes so sub-expressions get the same chance
      if (u.evGrouped && (e.t === 'bin' || e.t === 'func' && !AGGS.has(e.name) && !e.over || e.t === 'paren' || e.t === 'cast' || e.t === 'case' || e.t === 'not' || e.t === 'neg' || e.t === 'isnull')) {
        const shadow = deepMapGrouped(e, u);
        return ev(shadow, u);
      }
      return ev(e, u);
    }
    function deepMapGrouped(e, u) {
      if (u.evGrouped(e) && e.t !== 'col') { const save = u.groupCheck; u.groupCheck = null; let v; try { v = ev(e, u); } finally { u.groupCheck = save; } return v === null ? { t: 'null' } : typeof v === 'number' ? { t: 'num', v, dec: !isIntExpr(e, u) } : typeof v === 'boolean' ? { t: 'bool', v } : { t: 'str', v }; }
      if (isAgg(e) || isWin(e) || e.t === 'col') return e;
      const c = Object.assign({}, e);
      if (e.l) c.l = deepMapGrouped(e.l, u); if (e.r) c.r = deepMapGrouped(e.r, u);
      if (e.e) c.e = deepMapGrouped(e.e, u);
      if (e.args) c.args = e.args.map(a => deepMapGrouped(a, u));
      if (e.whens) c.whens = e.whens.map(([a, b]) => [deepMapGrouped(a, u), deepMapGrouped(b, u)]);
      if (e.els) c.els = deepMapGrouped(e.els, u);
      if (e.subject) c.subject = deepMapGrouped(e.subject, u);
      if (e.over && false) { }
      // keep identity for window lookup
      return c;
    }
    function staticType(e, cols) {
      if (e.t === 'col') { const h = lookupCol(cols, e.tbl, e.name); return h.length === 1 ? cols[h[0]].type : null; }
      if (e.t === 'func' && ['count', 'row_number', 'rank', 'dense_rank', 'ntile'].includes(e.name)) return { base: 'bigint', args: [] };
      if (e.t === 'func' && ['sum', 'min', 'max', 'lag', 'lead', 'coalesce', 'first_value', 'last_value'].includes(e.name) && e.args[0]) return staticType(e.args[0], cols);
      if (e.t === 'func' && ['avg', 'round'].includes(e.name)) return { base: 'numeric', args: [] };
      if (e.t === 'cast') return e.type;
      if (e.t === 'num') return { base: e.dec ? 'numeric' : 'integer', args: [] };
      return null;
    }
    function computeWindows(wins, units) {
      wins.forEach(w => {
        const o = w.over;
        const parts = new Map();
        units.forEach((u, i) => { const k = rowKey(o.partition.map(p => evG(p, u))); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(i); });
        parts.forEach(idxs => {
          const keys = idxs.map(i => o.order.map(ob => evG(ob.e, units[i])));
          const ord = idxs.map((i, k) => k);
          ord.sort((a, b) => { for (let j = 0; j < o.order.length; j++) { const c = sortCmp(keys[a][j], keys[b][j], o.order[j].desc, o.order[j].nulls); if (c) return c; } return a - b; });
          const seq = ord.map(k => idxs[k]), sk = ord.map(k => keys[k]);
          const n = seq.length;
          const peer = (a, b) => o.order.length === 0 || sk[a].every((v, j) => (v === null && sk[b][j] === null) || (v !== null && sk[b][j] !== null && cmpVals(v, sk[b][j]) === 0));
          const firstPeer = p => { let s = p; while (s > 0 && peer(s - 1, p)) s--; return s; };
          const lastPeer = p => { let s = p; while (s < n - 1 && peer(s + 1, p)) s++; return s; };
          const argAt = (p, a = 0) => evG(w.args[a], units[seq[p]]);
          const name = w.name;
          // frame bounds [lo, hi] for position p
          const frame = p => {
            const fr = w.over.frame || (o.order.length ? { mode: 'range', a: { k: 'unb_pre' }, b: { k: 'current' } } : { mode: 'range', a: { k: 'unb_pre' }, b: { k: 'unb_fol' } });
            const edge = (bd, isStart) => {
              if (bd.k === 'unb_pre') return 0;
              if (bd.k === 'unb_fol') return n - 1;
              if (bd.k === 'current') return fr.mode === 'rows' ? p : (isStart ? firstPeer(p) : lastPeer(p));
              const off = ev(bd.e, { cols: [], row: [] });
              if (fr.mode === 'rows') { if (typeof off !== 'number' || off < 0 || !Number.isInteger(off)) err('frame starting offset must not be negative'); return bd.k === 'pre' ? p - off : p + off; }
              // RANGE with offset
              if (o.order.length !== 1) err('RANGE with offset PRECEDING/FOLLOWING requires exactly one ORDER BY column');
              const desc = o.order[0].desc, cur = sk[p][0];
              if (cur === null) return isStart ? firstPeer(p) : lastPeer(p);
              const isDate = isDateLike(cur);
              const toNum = v => isDate ? dayNum(v) : numOf(v);
              let d;
              if (isDate) { if (!off || typeof off !== 'object') err('RANGE offset for a date column must be an INTERVAL, e.g. INTERVAL \'6 days\''); if (typeof off.interval === 'object') err('month intervals are not supported in RANGE frames here'); d = off.interval; }
              else { if (typeof off !== 'number') err('invalid RANGE offset'); d = off; }
              const t = toNum(cur) + ((bd.k === 'pre') !== desc ? -d : d);
              const ok = (q, start) => { const v = sk[q][0]; if (v === null) return false; const x = toNum(v); return start ? (desc ? x <= t : x >= t) : (desc ? x >= t : x <= t); };
              if (isStart) { let q = 0; while (q < n && !ok(q, true)) q++; return q; }
              let q = n - 1; while (q >= 0 && !ok(q, false)) q--; return q;
            };
            return [Math.max(0, edge(fr.a, true)), Math.min(n - 1, edge(fr.b, false))];
          };
          for (let p = 0; p < n; p++) {
            const u = units[seq[p]]; let v;
            switch (name) {
              case 'row_number': v = p + 1; break;
              case 'rank': v = firstPeer(p) + 1; break;
              case 'dense_rank': { let r = 1; for (let q = 1; q <= p; q++) if (!peer(q - 1, q)) r++; v = r; break; }
              case 'percent_rank': v = n > 1 ? firstPeer(p) / (n - 1) : 0; break;
              case 'cume_dist': v = (lastPeer(p) + 1) / n; break;
              case 'ntile': { const b = ev(w.args[0], { cols: [], row: [] }); if (!(b > 0)) err('argument of ntile must be greater than zero'); const base = Math.floor(n / b), extra = n % b; let acc = 0, bucket = 0; for (let k = 0; k < b; k++) { const sz = base + (k < extra ? 1 : 0); if (p < acc + sz) { bucket = k + 1; break; } acc += sz; } v = bucket; break; }
              case 'lag': case 'lead': { const k = w.args[1] ? ev(w.args[1], { cols: [], row: [] }) : 1; const q = name === 'lag' ? p - k : p + k; v = q >= 0 && q < n ? argAt(q) : (w.args[2] ? evG(w.args[2], u) : null); break; }
              case 'first_value': case 'last_value': case 'nth_value': { const [lo, hi] = frame(p); if (lo > hi) { v = null; break; } if (name === 'first_value') v = argAt(lo); else if (name === 'last_value') v = argAt(hi); else { const k = ev(w.args[1], { cols: [], row: [] }); v = lo + k - 1 <= hi ? argAt(lo + k - 1) : null; } break; }
              default: {
                if (!AGGS.has(name)) err(`function ${name} is not a window function`);
                const [lo, hi] = frame(p);
                const g = []; for (let q = lo; q <= hi; q++) g.push(q);
                // evaluate the aggregate over the frame rows using a synthetic group of unit contexts
                let vals = g.map(q => units[seq[q]]);
                if (w.filter) vals = vals.filter(x => evG(w.filter, x) === true);
                if (w.star) { v = vals.length; break; }
                let xs = vals.map(x => evG(w.args[0], x)).filter(x => x !== null);
                if (w.distinct) err('DISTINCT is not implemented for window functions');
                if (name === 'count') v = xs.length;
                else if (name === 'sum') v = xs.length ? xs.reduce((s, x) => s + numOf(x), 0) : null;
                else if (name === 'avg') v = xs.length ? xs.reduce((s, x) => s + numOf(x), 0) / xs.length : null;
                else if (name === 'min') v = xs.length ? xs.reduce((m, x) => cmpVals(x, m) < 0 ? x : m) : null;
                else if (name === 'max') v = xs.length ? xs.reduce((m, x) => cmpVals(x, m) > 0 ? x : m) : null;
                else err(`${name} is not supported as a window function here`);
              }
            }
            if (!u.win) u.win = new Map();
            u.win.set(w, v);
          }
        });
      });
    }
    function runBody(b, ctx, env, orderBy) {
      if (b.t === 'core') return runCore(b, ctx, env, orderBy);
      if (b.t === 'subq') return runQuery(b.q, ctx, env);
      if (b.t === 'values') { const rows = b.rows.map(r => r.map(e => ev(e, { cols: [], row: [], outer: ctx }))); const w = rows[0].length; if (rows.some(r => r.length !== w)) err('VALUES lists must all be the same length'); return { cols: rows[0].map((_, i) => 'column' + (i + 1)), rows }; }
      // set operation
      const L = finish(runBody(b.l, ctx, env), []), Rr = finish(runBody(b.r, ctx, env), []);
      if (L.cols.length !== Rr.cols.length) err(`each ${b.op.toUpperCase()} query must have the same number of columns`);
      L.rows.forEach(r => Rr.rows[0] && r.forEach((v, i) => { const w = Rr.rows[0][i]; if (v !== null && w !== null && typeof v !== typeof w && !(typeof v === 'number' && typeof w === 'string' && !isNaN(+w)) && !(typeof w === 'number' && typeof v === 'string' && !isNaN(+v))) err(`${b.op.toUpperCase()} types ${typeName(v) === 'integer' ? 'integer' : 'text'} and ${typeName(w) === 'integer' ? 'integer' : 'text'} cannot be matched`); }));
      let rows;
      const count = rs => { const m = new Map(); rs.forEach(r => { const k = rowKey(r); m.set(k, (m.get(k) || 0) + 1); }); return m; };
      if (b.op === 'union') rows = b.all ? L.rows.concat(Rr.rows) : dedupe(L.rows.concat(Rr.rows));
      else if (b.op === 'intersect') { const m = count(Rr.rows); rows = []; (b.all ? L.rows : dedupe(L.rows)).forEach(r => { const k = rowKey(r); if (m.get(k) > 0) { rows.push(r); if (b.all) m.set(k, m.get(k) - 1); } }); }
      else { const m = count(Rr.rows); rows = []; (b.all ? L.rows : dedupe(L.rows)).forEach(r => { const k = rowKey(r); if (m.get(k) > 0) { if (b.all) m.set(k, m.get(k) - 1); } else rows.push(r); }); }
      return { cols: L.cols, rows, types: L.types, setop: true };
    }
    const dedupe = rows => { const s = new Set(); return rows.filter(r => { const k = rowKey(r); if (s.has(k)) return false; s.add(k); return true; }); };
    function finish(res, orderBy, limit, offset, ctx) {
      // DISTINCT, ORDER BY, LIMIT
      let idx = res.rows.map((r, i) => i);
      if (res.distinct) { const seen = new Set(); idx = idx.filter(i => { const k = rowKey(res.rows[i]); if (seen.has(k)) return false; seen.add(k); return true; }); }
      if (orderBy && orderBy.length) {
        const keyFns = orderBy.map(o => {
          const e = o.e.t === 'paren' ? o.e : o.e;
          if (e.t === 'num' && !e.dec) { const k = e.v - 1; if (k < 0 || k >= res.cols.length) err(`ORDER BY position ${e.v} is not in select list`); return i => res.rows[i][k]; }
          if (e.t === 'col' && !e.tbl) { const hits = res.cols.map((c, k) => c === e.name ? k : -1).filter(k => k >= 0); if (hits.length > 1 && !(res.items && hits.every(k => exprKey(res.items[k].e) === exprKey(res.items[hits[0]].e)))) err(`ORDER BY "${e.name}" is ambiguous`); if (hits.length) return i => res.rows[i][hits[0]]; }
          if (res.setop || !res.units) err(res.setop ? 'invalid UNION/INTERSECT/EXCEPT ORDER BY clause' : `column "${e.name}" does not exist`, 'Only result column names can be used, not expressions or functions.');
          if (res.distinct) { const k = res.items.findIndex(it => exprKey(it.e) === exprKey(e)); if (k < 0) err('for SELECT DISTINCT, ORDER BY expressions must appear in select list'); return i => res.rows[i][k]; }
          return i => evG(e, res.units[i]);
        });
        const keys = new Map(idx.map(i => [i, keyFns.map(f => f(i))]));
        idx.sort((a, b) => { for (let j = 0; j < orderBy.length; j++) { const c = sortCmp(keys.get(a)[j], keys.get(b)[j], orderBy[j].desc, orderBy[j].nulls); if (c) return c; } return a - b; });
      }
      const num = e => { if (e == null) return null; const v = ev(e, { cols: [], row: [], outer: ctx }); if (v === null) return null; if (typeof v !== 'number' || v < 0) err('LIMIT must not be negative'); return Math.floor(v); };
      const off = num(offset) || 0, lim = num(limit);
      idx = idx.slice(off, lim == null ? undefined : off + lim);
      return { cols: res.cols, rows: idx.map(i => res.rows[i]), types: res.types, ordered: !!(orderBy && orderBy.length) };
    }
    function runQuery(q, ctx, env) {
      env = { ctes: new Map(env && env.ctes || []) };
      q.with.forEach(w => { const r = runQuery(w.q, ctx, env); const names = w.cols ? r.cols.map((c, i) => w.cols[i] || c) : r.cols; env.ctes.set(w.name, { cols: names.map((nm, i) => ({ name: nm, type: r.types ? r.types[i] : null })), rows: r.rows }); });
      const res = runBody(q.body, ctx, env, q.orderBy);
      return finish(res, q.orderBy, q.limit, q.offset, ctx);
    }
    self.runQuery = (q) => runQuery(q, null, null);
    self.ev = ev; self.truthy = truthy;
    return self;
  }

  /* ---------------- DDL / DML ---------------- */
  function conName(t, kind, cols) {
    const base = t.name + (cols.length ? '_' + cols.join('_') : '') + '_' + kind;
    let nm = base, k = 0;
    const used = new Set(t.cons.map(c => c.name));
    while (used.has(nm)) nm = base + (++k);
    return nm;
  }
  function checkCols(e) { const s = []; walk(e, x => { if (x.t === 'col' && !s.includes(x.name)) s.push(x.name); }); return s; }
  function addConstraint(db, t, c, fromCol) {
    if (c.k === 'pk') {
      if (t.cons.some(x => x.k === 'pk')) err(`multiple primary keys for table "${t.name}" are not allowed`);
      c.cols.forEach(cn => { const col = t.cols.find(x => x.name === cn); if (!col) err(`column "${cn}" named in key does not exist`); col.notNull = true; });
      t.pkCols = c.cols.slice();
      c.name = c.name || t.name + '_pkey';
    } else if (c.k === 'unique') {
      c.cols.forEach(cn => { if (!t.cols.find(x => x.name === cn)) err(`column "${cn}" named in key does not exist`); });
      c.name = c.name || conName(t, 'key', c.cols);
    } else if (c.k === 'check') {
      const cs = checkCols(c.e); cs.forEach(cn => { if (!t.cols.find(x => x.name === cn)) err(`column "${cn}" does not exist`); });
      if (hasAgg(c.e)) err('aggregate functions are not allowed in check constraints');
      walk(c.e, x => { if (x.t === 'scalarsub' || x.t === 'exists' || x.t === 'insub') err('cannot use subquery in check constraint'); });
      c.name = c.name || conName(t, 'check', fromCol ? [fromCol] : cs.length === 1 ? cs : []);
    } else if (c.k === 'fk') {
      const p = db.tables.get(c.refTable) || (c.refTable === t.name ? t : null);
      if (!p) err(`relation "${c.refTable}" does not exist`);
      const rc = c.refCols || p.pkCols;
      if (!rc) err(`there is no primary key for referenced table "${c.refTable}"`);
      if (rc.length !== c.cols.length) err('number of referencing and referenced columns for foreign key disagree');
      rc.forEach(cn => { if (!p.cols.find(x => x.name === cn)) err(`column "${cn}" referenced in foreign key constraint does not exist`); });
      const isKey = (p.pkCols && sameSet(p.pkCols, rc)) || p.cons.some(x => x.k === 'unique' && sameSet(x.cols, rc));
      if (!isKey) err(`there is no unique constraint matching given keys for referenced table "${c.refTable}"`);
      c.cols.forEach(cn => { if (!t.cols.find(x => x.name === cn)) err(`column "${cn}" referenced in foreign key constraint does not exist`); });
      c.refCols = rc.slice();
      c.name = c.name || conName(t, 'fkey', c.cols);
    }
    t.cons.push(c);
  }
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

  function Engine(db) {
    db = db || new Database();
    const X = () => Exec(db);
    function rowCtx(t, row, alias) { return { cols: t.cols.map(c => ({ tbl: alias || t.name, name: c.name, type: c.type })), row, group: null, win: null }; }
    function fmtRow(t, r) { return '(' + r.map(v => v === null ? 'null' : fmtNum(v)).join(', ') + ')'; }
    // validate a full row of table t; throws on the first violated constraint (PostgreSQL order: NOT NULL, CHECK, then UNIQUE/PK, then FK)
    function validate(t, r, exceptIdx) {
      t.cols.forEach((c, i) => { if (c.notNull && r[i] === null) err(`null value in column "${c.name}" of relation "${t.name}" violates not-null constraint`, `Failing row contains ${fmtRow(t, r)}.`); });
      const ex = X();
      t.cons.filter(c => c.k === 'check').forEach(c => { const v = ex.truthy(ex.ev(c.e, rowCtx(t, r))); if (v === false) err(`new row for relation "${t.name}" violates check constraint "${c.name}"`, `Failing row contains ${fmtRow(t, r)}.`); });
    }
    function uniqueCheck(t) {
      t.cons.filter(c => c.k === 'pk' || c.k === 'unique').forEach(c => {
        const idx = c.cols.map(cn => t.cols.findIndex(x => x.name === cn));
        const seen = new Map();
        t.rows.forEach(r => { const vals = idx.map(i => r[i]); if (vals.some(v => v === null)) return; const k = rowKey(vals); if (seen.has(k)) err(`duplicate key value violates unique constraint "${c.name}"`, `Key (${c.cols.join(', ')})=(${vals.map(fmtNum).join(', ')}) already exists.`); seen.set(k, 1); });
      });
    }
    function fkCheckChild(t, rows) {
      t.cons.filter(c => c.k === 'fk').forEach(c => {
        const p = db.tables.get(c.refTable); const ci = c.cols.map(cn => t.cols.findIndex(x => x.name === cn)), pi = c.refCols.map(cn => p.cols.findIndex(x => x.name === cn));
        rows.forEach(r => { const vals = ci.map(i => r[i]); if (vals.some(v => v === null)) return; if (!p.rows.some(pr => pi.every((j, k) => pr[j] !== null && cmpVals(pr[j], vals[k]) === 0))) err(`insert or update on table "${t.name}" violates foreign key constraint "${c.name}"`, `Key (${c.cols.join(', ')})=(${vals.map(fmtNum).join(', ')}) is not present in table "${p.name}".`); });
      });
    }
    function referencing(pname) { const out = []; db.tables.forEach(ct => ct.cons.forEach(c => { if (c.k === 'fk' && c.refTable === pname) out.push({ ct, c }); })); return out; }
    // after removing rows from parent table, enforce ON DELETE actions; returns log of cascaded changes
    function onParentDelete(p, removed, log) {
      referencing(p.name).forEach(({ ct, c }) => {
        const ci = c.cols.map(cn => ct.cols.findIndex(x => x.name === cn)), pi = c.refCols.map(cn => p.cols.findIndex(x => x.name === cn));
        const stillThere = vals => p.rows.some(pr => pi.every((j, k) => cmpVals(pr[j], vals[k]) === 0));
        const hit = ct.rows.filter(r => { const vals = ci.map(i => r[i]); if (vals.some(v => v === null)) return false; return removed.some(pr => pi.every((j, k) => cmpVals(pr[j], vals[k]) === 0)) && !stillThere(vals); });
        if (!hit.length) return;
        const keyTxt = () => { const r = hit[0]; return `Key (${c.refCols.join(', ')})=(${ci.map(i => fmtNum(r[i])).join(', ')}) is ${c.onDelete === 'restrict' ? '' : 'still '}referenced from table "${ct.name}".`; };
        if (c.onDelete === 'restrict') err(`update or delete on table "${p.name}" violates RESTRICT setting of foreign key constraint "${c.name}" on table "${ct.name}"`, keyTxt());
        if (c.onDelete === 'no action') err(`update or delete on table "${p.name}" violates foreign key constraint "${c.name}" on table "${ct.name}"`, keyTxt());
        if (c.onDelete === 'cascade') { ct.rows = ct.rows.filter(r => !hit.includes(r)); log.push(`cascade: deleted ${hit.length} row${hit.length > 1 ? 's' : ''} from ${ct.name}`); onParentDelete(ct, hit, log); }
        else if (c.onDelete === 'set null' || c.onDelete === 'set default') { hit.forEach(r => ci.forEach(i => { r[i] = c.onDelete === 'set null' ? null : evalDefault(ct, ct.cols[i]); })); log.push(`${c.onDelete}: changed ${hit.length} row${hit.length > 1 ? 's' : ''} in ${ct.name}`); hit.forEach(r => validate(ct, r)); }
      });
    }
    function onParentUpdate(p, before, after) {
      referencing(p.name).forEach(({ ct, c }) => {
        const ci = c.cols.map(cn => ct.cols.findIndex(x => x.name === cn)), pi = c.refCols.map(cn => p.cols.findIndex(x => x.name === cn));
        before.forEach((old, k) => {
          const changed = pi.some(j => !(old[j] === null && after[k][j] === null) && (old[j] === null || after[k][j] === null || cmpVals(old[j], after[k][j]) !== 0));
          if (!changed) return;
          const vals = pi.map(j => old[j]);
          if (p.rows.some(pr => pi.every((j, m) => pr[j] !== null && cmpVals(pr[j], vals[m]) === 0))) return;
          const kids = ct.rows.filter(r => ci.every((i, m) => r[i] !== null && cmpVals(r[i], vals[m]) === 0));
          if (!kids.length) return;
          if (c.onUpdate === 'cascade') { kids.forEach(r => ci.forEach((i, m) => r[i] = after[k][pi[m]])); return; }
          err(`update or delete on table "${p.name}" violates ${c.onUpdate === 'restrict' ? 'RESTRICT setting of ' : ''}foreign key constraint "${c.name}" on table "${ct.name}"`, `Key (${c.refCols.join(', ')})=(${vals.map(fmtNum).join(', ')}) is ${c.onUpdate === 'restrict' ? '' : 'still '}referenced from table "${ct.name}".`);
        });
      });
    }
    function evalDefault(t, c) {
      if (c.identity) { t.seq[c.name] = (t.seq[c.name] || 0) + 1; return t.seq[c.name]; }
      if (!c.def) return null;
      return coerce(X().ev(c.def, { cols: [], row: [] }), c.type, c.name);
    }
    const getT = name => { const t = db.tables.get(name); if (!t) err(db.views.has(name) ? `cannot change view "${name}"` : `relation "${name}" does not exist`); return t; };
    function exec(st) {
      switch (st.t) {
        case 'query': { const r = X().runQuery(st.q); return { kind: 'rows', cols: r.cols, rows: r.rows, ordered: r.ordered, msg: `${r.rows.length} row${r.rows.length === 1 ? '' : 's'}` }; }
        case 'create': {
          if (db.tables.has(st.name) || db.views.has(st.name)) { if (st.ifne) return { kind: 'msg', msg: `relation "${st.name}" already exists, skipping` }; err(`relation "${st.name}" already exists`); }
          const t = { name: st.name, cols: [], rows: [], cons: [], seq: {}, pkCols: null };
          st.cols.forEach(c => { if (t.cols.some(x => x.name === c.name)) err(`column "${c.name}" specified more than once`); t.cols.push({ name: c.name, type: c.type, notNull: c.notNull || !!c.identity, def: c.def, identity: c.identity }); if (c.identity && !isIntType(c.type.base)) err('identity column type must be smallint, integer, or bigint'); if (c.identity && c.def) err(`both default and identity specified for column "${c.name}" of table "${st.name}"`); });
          db.tables.set(st.name, t);
          try {
            // PostgreSQL order: column constraints in order of columns (pk/unique/check/fk), then table constraints
            st.cols.forEach(c => { if (c.pk) addConstraint(db, t, { k: 'pk', cols: [c.name], name: c.cname.pk }); });
            st.cons.filter(c => c.k === 'pk').forEach(c => addConstraint(db, t, Object.assign({}, c)));
            st.cols.forEach(c => { if (c.unique) addConstraint(db, t, { k: 'unique', cols: [c.name], name: c.cname.unique }); });
            st.cons.filter(c => c.k === 'unique').forEach(c => addConstraint(db, t, Object.assign({}, c)));
            st.cols.forEach(c => c.checks.forEach(ch => addConstraint(db, t, { k: 'check', e: ch.e, name: ch.name }, c.name)));
            st.cons.filter(c => c.k === 'check').forEach(c => addConstraint(db, t, Object.assign({}, c)));
            st.cols.forEach(c => c.refs.forEach(r => addConstraint(db, t, Object.assign({ k: 'fk', cols: [c.name] }, r))));
            st.cons.filter(c => c.k === 'fk').forEach(c => addConstraint(db, t, Object.assign({}, c)));
            t.cols.forEach(c => { if (c.def) { const v = X().ev(c.def, { cols: [], row: [] }); coerce(v, c.type, c.name); } });
          } catch (e) { db.tables.delete(st.name); throw e; }
          return { kind: 'msg', msg: 'CREATE TABLE' };
        }
        case 'createview': {
          if ((db.views.has(st.name) && !st.replace) || db.tables.has(st.name)) err(`relation "${st.name}" already exists`);
          X().runQuery(st.q); db.views.set(st.name, { q: st.q, src: st.src }); return { kind: 'msg', msg: 'CREATE VIEW' };
        }
        case 'createindex': { getT(st.table); db.indexes.push({ table: st.table, cols: st.cols }); return { kind: 'msg', msg: 'CREATE INDEX' }; }
        case 'drop': {
          st.names.forEach(nm => {
            const has = st.what === 'table' ? db.tables.has(nm) : db.views.has(nm);
            if (!has) { if (st.ife) return; err(`${st.what} "${nm}" does not exist`); }
            if (st.what === 'table') { const refs = referencing(nm).filter(x => x.ct.name !== nm && !st.names.includes(x.ct.name)); if (refs.length && !st.cascade) err(`cannot drop table ${nm} because other objects depend on it`, `constraint ${refs[0].c.name} on table ${refs[0].ct.name} depends on table ${nm}`); refs.forEach(x => { x.ct.cons = x.ct.cons.filter(c => c !== x.c); }); db.tables.delete(nm); }
            else db.views.delete(nm);
          });
          return { kind: 'msg', msg: st.what === 'table' ? 'DROP TABLE' : 'DROP VIEW' };
        }
        case 'insert': {
          const t = getT(st.table);
          const cols = st.cols && st.cols.length ? st.cols : t.cols.map(c => c.name);
          cols.forEach(cn => { if (!t.cols.some(c => c.name === cn)) err(`column "${cn}" of relation "${t.name}" does not exist`); });
          if (new Set(cols).size !== cols.length) err('column specified more than once');
          let srcRows;
          if (st.q) { const r = X().runQuery(st.q); if (r.cols.length > cols.length) err('INSERT has more expressions than target columns'); srcRows = r.rows.map(row => row.map(v => ({ v }))); }
          else srcRows = st.rows.map(r => { if (r.length > cols.length) err('INSERT has more expressions than target columns'); if (r.length < cols.length && st.cols && st.cols.length) err('INSERT has more target columns than expressions'); return r.map(e => e.t === 'default' ? { def: true } : { v: X().ev(e, { cols: [], row: [] }) }); });
          const newRows = srcRows.map(vals => {
            const r = t.cols.map(() => undefined);
            cols.forEach((cn, k) => {
              const i = t.cols.findIndex(c => c.name === cn), c = t.cols[i];
              if (k >= vals.length || vals[k].def) return;
              if (c.identity === 'always') err(`cannot insert a non-DEFAULT value into column "${c.name}"`, `Column "${c.name}" is an identity column defined as GENERATED ALWAYS.`);
              r[i] = coerce(vals[k].v, c.type, c.name);
            });
            t.cols.forEach((c, i) => { if (r[i] === undefined) r[i] = evalDefault(t, c); });
            return r;
          });
          newRows.forEach(r => { validate(t, r); t.rows.push(r); uniqueCheck(t); });
          fkCheckChild(t, newRows);
          return { kind: 'msg', msg: `INSERT 0 ${newRows.length}`, count: newRows.length, ret: st.returning ? retRows(t, newRows, st.returning) : null };
        }
        case 'update': {
          const t = getT(st.table); const ex = X();
          st.sets.forEach(s => { if (!t.cols.some(c => c.name === s.col)) err(`column "${s.col}" of relation "${t.name}" does not exist`); });
          const hit = t.rows.filter(r => !st.where || ex.ev(st.where, rowCtx(t, r, st.alias)) === true);
          const before = hit.map(r => r.slice());
          const after = hit.map(r => {
            const nr = r.slice();
            st.sets.forEach(s => { const i = t.cols.findIndex(c => c.name === s.col), c = t.cols[i]; if (s.e.t === 'default') nr[i] = evalDefault(t, c); else { if (c.identity === 'always') err(`column "${c.name}" can only be updated to DEFAULT`, `Column "${c.name}" is an identity column defined as GENERATED ALWAYS.`); nr[i] = coerce(ex.ev(s.e, rowCtx(t, r, st.alias)), c.type, c.name); } });
            return nr;
          });
          after.forEach(r => validate(t, r));
          hit.forEach((r, k) => { r.splice(0, r.length, ...after[k]); });
          uniqueCheck(t); fkCheckChild(t, hit); onParentUpdate(t, before, after);
          return { kind: 'msg', msg: `UPDATE ${hit.length}`, count: hit.length, ret: st.returning ? retRows(t, hit, st.returning) : null };
        }
        case 'delete': {
          const t = getT(st.table); const ex = X();
          const hit = t.rows.filter(r => !st.where || ex.ev(st.where, rowCtx(t, r, st.alias)) === true);
          t.rows = t.rows.filter(r => !hit.includes(r));
          const log = []; onParentDelete(t, hit, log);
          return { kind: 'msg', msg: `DELETE ${hit.length}` + (log.length ? ` (${log.join('; ')})` : ''), count: hit.length, log, ret: st.returning ? retRows(t, hit, st.returning) : null };
        }
        case 'alter': {
          const t = getT(st.table);
          st.acts.forEach(a => {
            if (a.k === 'addcol') {
              const c = a.c; if (t.cols.some(x => x.name === c.name)) { if (a.ifne) return; err(`column "${c.name}" of relation "${t.name}" already exists`); }
              const col = { name: c.name, type: c.type, notNull: c.notNull || !!c.identity, def: c.def, identity: c.identity };
              t.cols.push(col);
              t.rows.forEach(r => r.push(evalDefault(t, col)));
              if (col.notNull && t.rows.some(r => r[r.length - 1] === null)) err(`column "${c.name}" of relation "${t.name}" contains null values`);
              if (c.pk) addConstraint(db, t, { k: 'pk', cols: [c.name] });
              if (c.unique) addConstraint(db, t, { k: 'unique', cols: [c.name] });
              c.checks.forEach(ch => addConstraint(db, t, { k: 'check', e: ch.e, name: ch.name }, c.name));
              c.refs.forEach(r => addConstraint(db, t, Object.assign({ k: 'fk', cols: [c.name] }, r)));
              t.rows.forEach(r => validate(t, r)); uniqueCheck(t); fkCheckChild(t, t.rows);
            } else if (a.k === 'dropcol') {
              const i = t.cols.findIndex(c => c.name === a.col);
              if (i < 0) { if (a.ife) return; err(`column "${a.col}" of relation "${t.name}" does not exist`); }
              const deps = referencing(t.name).filter(x => x.c.refCols.includes(a.col));
              if (deps.length && !a.cascade) err(`cannot drop column ${a.col} of table ${t.name} because other objects depend on it`, `constraint ${deps[0].c.name} on table ${deps[0].ct.name} depends on column ${a.col} of table ${t.name}`);
              deps.forEach(x => x.ct.cons = x.ct.cons.filter(c => c !== x.c));
              t.cols.splice(i, 1); t.rows.forEach(r => r.splice(i, 1));
              t.cons = t.cons.filter(c => !((c.cols && c.cols.includes(a.col)) || (c.k === 'check' && checkCols(c.e).includes(a.col))));
              if (t.pkCols && t.pkCols.includes(a.col)) t.pkCols = null;
            } else if (a.k === 'addcons') { addConstraint(db, t, Object.assign({}, a.c)); t.rows.forEach(r => validate(t, r)); try { uniqueCheck(t); } catch (e) { const c = t.cons[t.cons.length - 1]; err(`could not create unique index "${c.name}"`, e.detail.replace('already exists', 'is duplicated')); } fkCheckChild(t, t.rows); }
            else if (a.k === 'dropcons') { const c = t.cons.find(x => x.name === a.name); if (!c) err(`constraint "${a.name}" of relation "${t.name}" does not exist`); t.cons = t.cons.filter(x => x !== c); if (c.k === 'pk') t.pkCols = null; }
            else if (a.k === 'renamecol') { const c = t.cols.find(x => x.name === a.from); if (!c) err(`column "${a.from}" does not exist`); c.name = a.to; t.cons.forEach(k => { if (k.cols) k.cols = k.cols.map(x => x === a.from ? a.to : x); }); if (t.pkCols) t.pkCols = t.pkCols.map(x => x === a.from ? a.to : x); }
            else if (a.k === 'renametable') { db.tables.delete(t.name); t.name = a.to; db.tables.set(a.to, t); }
            else {
              const c = t.cols.find(x => x.name === a.col); if (!c) err(`column "${a.col}" of relation "${t.name}" does not exist`);
              const i = t.cols.indexOf(c);
              if (a.k === 'setnotnull') { if (t.rows.some(r => r[i] === null)) err(`column "${a.col}" of relation "${t.name}" contains null values`); c.notNull = true; }
              else if (a.k === 'dropnotnull') { if (t.pkCols && t.pkCols.includes(c.name)) err(`column "${c.name}" is in a primary key`); c.notNull = false; }
              else if (a.k === 'setdefault') c.def = a.e;
              else if (a.k === 'dropdefault') c.def = null;
              else if (a.k === 'settype') { t.rows.forEach(r => r[i] = coerce(r[i], a.type, c.name)); c.type = a.type; }
            }
          });
          return { kind: 'msg', msg: 'ALTER TABLE' };
        }
      }
      err('unsupported statement');
    }
    function retRows(t, rows, items) {
      const ex = X(); const cols = [], out = rows.map(r => []);
      items.forEach(it => { if (it.star) { t.cols.forEach((c, i) => { cols.push(c.name); rows.forEach((r, k) => out[k].push(r[i])); }); } else { cols.push(it.alias || exprName(it.e)); rows.forEach((r, k) => out[k].push(ex.ev(it.e, rowCtx(t, r)))); } });
      return { cols, rows: out };
    }
    // run one statement atomically (roll back on error)
    function runStmt(st) {
      const snap = cloneDB(db);
      try { return exec(st); }
      catch (e) { db.tables = snap.tables; db.views = snap.views; db.indexes = snap.indexes; throw e; }
    }
    return {
      db,
      // run a script; returns list of {ok, stmt, result|error}; stops at first error unless keepGoing
      run(src, keepGoing = false) {
        const out = [];
        let sts;
        try { sts = Parser(src).statements(); } catch (e) { return [{ ok: false, error: e, src }]; }
        for (const st of sts) {
          try { out.push({ ok: true, src: st.src, stmt: st, result: runStmt(st) }); }
          catch (e) { if (!(e instanceof SqlError)) { console.error(e); e = new SqlError('internal evaluator error: ' + e.message); } out.push({ ok: false, src: st.src, stmt: st, error: e }); if (!keepGoing) break; }
        }
        return out;
      },
      query(src) { // single SELECT → {cols, rows, ordered}; throws SqlError
        const sts = Parser(src).statements();
        if (sts.length !== 1) err(sts.length ? 'enter exactly one statement' : 'empty query');
        if (sts[0].t !== 'query') err('expected a SELECT query here');
        try { const r = Exec(db).runQuery(sts[0].q); return { cols: r.cols, rows: r.rows, ordered: r.ordered, ast: sts[0].q }; }
        catch (e) { if (e instanceof SqlError) throw e; console.error(e); throw new SqlError('internal evaluator error: ' + e.message); }
      },
      clone() { return Engine(cloneDB(db)); },
      table(name) { return db.tables.get(name); },
    };
  }
  function fmtNum(v) {
    if (v === null) return 'NULL';
    if (typeof v === 'number') { if (Number.isInteger(v)) return String(v); const r = Math.round(v * 10000) / 10000; return String(r); }
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    return String(v);
  }
  return { Engine, Database, Parser, SqlError, tokenize, fmtVal: fmtNum, cmpVals, sortCmp, rowKey, keyOf, dayNum, fromDay, TODAY };
})();
