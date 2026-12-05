/* UNIT 4 — Table definitions and constraints (DDL) */
(() => {
  /* ---------- schemas with constraint labels (names are PostgreSQL's generated names) ---------- */
  const SCHEMAS = [
    {
      id: 'request', ddl: `CREATE TABLE member (
  member_id integer PRIMARY KEY,
  name text NOT NULL,
  email text UNIQUE
);
CREATE TABLE request (
  request_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id integer NOT NULL
    REFERENCES member(member_id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1
    CHECK (quantity BETWEEN 1 AND 4),
  note text
);`,
      data: () => { const ns = R.sample(DB.NAMES, 3); return `INSERT INTO member VALUES (1, '${ns[0]}', '${ns[0].toLowerCase()}@mail'), (2, '${ns[1]}', NULL), (3, '${ns[2]}', '${ns[2].toLowerCase()}@mail');\nINSERT INTO request (member_id, quantity) VALUES (1, 2), (1, 1), (3, 4);`; },
      labels: { member_pkey: 'PRIMARY KEY (member_id)', member_email_key: 'UNIQUE (email)', request_pkey: 'PRIMARY KEY (request_id)', request_member_id_fkey: 'FOREIGN KEY member_id → member, ON DELETE RESTRICT', request_quantity_check: 'CHECK (quantity BETWEEN 1 AND 4)', 'nn:member.name': 'NOT NULL on member.name', 'nn:request.member_id': 'NOT NULL on request.member_id', 'nn:request.quantity': 'NOT NULL on request.quantity', 'id:request.request_id': 'request_id is GENERATED ALWAYS AS IDENTITY', type: 'a column\'s data type (the value cannot be stored in it)' },
      stmts: () => {
        const m = R.pick([1, 2, 3]), q = R.int(0, 6), nm = R.pick(DB.NAMES);
        return [
          `INSERT INTO request (member_id) VALUES (${m})`,
          `INSERT INTO request (member_id, quantity) VALUES (${m}, ${q})`,
          `INSERT INTO request (member_id, quantity) VALUES (${m}, NULL)`,
          `INSERT INTO request (member_id, quantity) VALUES (${R.pick([4, 9, 99])}, 2)`,
          `INSERT INTO request (request_id, member_id) VALUES (10, ${m})`,
          `INSERT INTO request (member_id, quantity, note) VALUES (${m}, DEFAULT, 'gift wrap')`,
          `INSERT INTO request (member_id, quantity) VALUES (${m}, '${R.pick(['two', '2', 'many'])}')`,
          `INSERT INTO request (member_id, quantity) VALUES (${m}, ${R.pick([2.4, 2.6, 4.4, 4.6, 0.6])})`,
          `INSERT INTO request (quantity) VALUES (${R.int(1, 4)})`,
          `INSERT INTO member VALUES (${R.pick([2, 3, 4, 5])}, '${nm}', NULL)`,
          `INSERT INTO member VALUES (${R.int(4, 6)}, '${nm}', '${R.pick(['new@mail', 'x@mail'])}')`,
          `INSERT INTO member (member_id, email) VALUES (${R.int(4, 6)}, 'x@mail')`,
          `INSERT INTO member VALUES (${R.int(4, 6)}, '', NULL)`,
          `DELETE FROM member WHERE member_id = ${m}`,
          `DELETE FROM request WHERE member_id = ${m}`,
          `UPDATE request SET quantity = quantity + ${R.int(1, 3)} WHERE member_id = ${R.pick([1, 3])}`,
          `UPDATE member SET email = NULL WHERE member_id = ${m}`,
          `UPDATE request SET member_id = ${R.pick([2, 5])} WHERE quantity = ${R.pick([1, 2, 4])}`,
          `ALTER TABLE request ADD COLUMN due_on date NOT NULL`,
          `ALTER TABLE request ADD COLUMN rush boolean NOT NULL DEFAULT false`,
          `ALTER TABLE member ADD COLUMN phone text`,
        ];
      },
    },
    {
      id: 'escape', ddl: `CREATE TABLE escape_room (
  room_code text PRIMARY KEY,
  room_name text NOT NULL CHECK (btrim(room_name) <> ''),
  capacity integer NOT NULL CHECK (capacity BETWEEN 2 AND 8),
  difficulty text NOT NULL
    CHECK (difficulty IN ('introductory', 'standard', 'challenging')),
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE escape_booking (
  booking_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_code text NOT NULL REFERENCES escape_room ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  party_size integer NOT NULL CHECK (party_size >= 1),
  total_price numeric(6,2) NOT NULL CHECK (total_price >= 0),
  status text NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'completed', 'cancelled')),
  CHECK (ends_at > starts_at)
);`,
      data: () => `INSERT INTO escape_room VALUES ('RM1', 'Vault', 6, 'standard', true), ('RM2', 'Lab', 4, 'challenging', true), ('RM3', 'Attic', 8, 'introductory', false);\nINSERT INTO escape_booking (room_code, starts_at, ends_at, party_size, total_price) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 19:00', 4, 120.00), ('RM2', '2026-10-03 17:00', '2026-10-03 18:00', 3, 90.00);`,
      labels: { escape_room_pkey: 'PRIMARY KEY (room_code)', escape_room_room_name_check: "CHECK (btrim(room_name) <> '')", escape_room_capacity_check: 'CHECK (capacity BETWEEN 2 AND 8)', escape_room_difficulty_check: 'CHECK (difficulty IN (…))', escape_booking_room_code_fkey: 'FOREIGN KEY room_code → escape_room, ON DELETE CASCADE', escape_booking_party_size_check: 'CHECK (party_size >= 1)', escape_booking_total_price_check: 'CHECK (total_price >= 0)', escape_booking_status_check: 'CHECK (status IN (…))', escape_booking_check: 'CHECK (ends_at > starts_at)', 'nn:escape_room.room_name': 'NOT NULL on room_name', 'nn:escape_room.capacity': 'NOT NULL on capacity', 'nn:escape_room.difficulty': 'NOT NULL on difficulty', 'nn:escape_booking.party_size': 'NOT NULL on party_size', 'nn:escape_booking.ends_at': 'NOT NULL on ends_at', 'nn:escape_booking.status': 'NOT NULL on status', 'nn:escape_room.is_active': 'NOT NULL on is_active', 'id:escape_booking.booking_id': 'booking_id is GENERATED ALWAYS AS IDENTITY', type: 'a column\'s data type (the value cannot be stored in it)' },
      stmts: () => {
        const rc = R.pick(['RM1', 'RM2', 'RM3']);
        return [
          `INSERT INTO escape_room (room_code, room_name, capacity, difficulty) VALUES ('RM4', '${R.pick(['Mine', 'Ship', '   ', ''])}', ${R.int(1, 9)}, '${R.pick(['standard', 'hard', 'introductory'])}')`,
          `INSERT INTO escape_room VALUES ('${R.pick(['RM2', 'RM5'])}', 'Cabin', 5, 'standard', NULL)`,
          `INSERT INTO escape_room (room_code, room_name, capacity, difficulty) VALUES ('RM6', 'Tomb', NULL, 'standard')`,
          `INSERT INTO escape_booking (room_code, starts_at, ends_at, party_size, total_price) VALUES ('${R.pick(['RM1', 'RM9'])}', '2026-10-05 18:00', '2026-10-05 ${R.pick(['17:00', '19:00', '18:00'])}', ${R.int(0, 6)}, ${R.pick([80, 99.5, -10])})`,
          `INSERT INTO escape_booking (room_code, starts_at, ends_at, party_size, total_price, status) VALUES ('${rc}', '2026-10-06 12:00', '2026-10-06 13:00', 2, ${R.pick([50, 12345.67, 9999.99])}, '${R.pick(['reserved', 'completed', 'pending'])}')`,
          `INSERT INTO escape_booking (room_code, starts_at, ends_at, party_size, total_price, status) VALUES ('${rc}', '2026-10-06 12:00', NULL, 2, 50, DEFAULT)`,
          `INSERT INTO escape_booking (booking_id, room_code, starts_at, ends_at, party_size, total_price) VALUES (7, '${rc}', '2026-10-07 12:00', '2026-10-07 13:00', 2, 40)`,
          `DELETE FROM escape_room WHERE room_code = '${rc}'`,
          `UPDATE escape_booking SET ends_at = starts_at WHERE room_code = '${R.pick(['RM1', 'RM3'])}'`,
          `UPDATE escape_room SET capacity = capacity + ${R.int(1, 3)}`,
          `UPDATE escape_booking SET status = '${R.pick(['cancelled', 'canceled'])}' WHERE booking_id = 1`,
          `ALTER TABLE escape_booking ADD COLUMN notes text`,
          `ALTER TABLE escape_room ADD COLUMN opened_on date NOT NULL`,
        ];
      },
    },
    {
      id: 'games', ddl: `CREATE TABLE video_game (
  game_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  released_on date,
  price numeric(5,2) CHECK (price >= 0),
  is_available boolean NOT NULL DEFAULT true
);
CREATE TABLE player_account (
  player_id integer PRIMARY KEY,
  username varchar(8) NOT NULL UNIQUE
);
CREATE TABLE save_file (
  player_id integer REFERENCES player_account ON DELETE CASCADE,
  game_id integer REFERENCES video_game ON DELETE RESTRICT,
  slot integer CHECK (slot BETWEEN 1 AND 3),
  PRIMARY KEY (player_id, game_id, slot)
);`,
      data: () => `INSERT INTO video_game (title, released_on, price) VALUES ('Snake', '2020-01-15', 9.99), ('Pong', NULL, 0), ('Tetris', '2019-06-01', 19.50);\nINSERT INTO player_account VALUES (1, 'ace'), (2, 'byte'), (3, 'cobra');\nINSERT INTO save_file VALUES (1, 1, 1), (1, 2, 1), (2, 1, 3);`,
      labels: { video_game_pkey: 'PRIMARY KEY (game_id)', video_game_price_check: 'CHECK (price >= 0)', player_account_pkey: 'PRIMARY KEY (player_id)', player_account_username_key: 'UNIQUE (username)', save_file_pkey: 'PRIMARY KEY (player_id, game_id, slot)', save_file_player_id_fkey: 'FOREIGN KEY player_id → player_account, ON DELETE CASCADE', save_file_game_id_fkey: 'FOREIGN KEY game_id → video_game, ON DELETE RESTRICT', save_file_slot_check: 'CHECK (slot BETWEEN 1 AND 3)', 'nn:video_game.title': 'NOT NULL on title', 'nn:player_account.username': 'NOT NULL on username', 'nn:save_file.slot': 'PRIMARY KEY (player_id, game_id, slot) (primary-key columns are NOT NULL)', 'nn:save_file.player_id': 'PRIMARY KEY (player_id, game_id, slot) (primary-key columns are NOT NULL)', 'nn:save_file.game_id': 'PRIMARY KEY (player_id, game_id, slot) (primary-key columns are NOT NULL)', 'nn:video_game.is_available': 'NOT NULL on is_available', 'id:video_game.game_id': 'game_id is GENERATED ALWAYS AS IDENTITY', type: 'a column\'s data type (the value cannot be stored in it)' },
      stmts: () => [
        `INSERT INTO save_file VALUES (${R.int(1, 3)}, ${R.int(1, 3)}, ${R.int(0, 4)})`,
        `INSERT INTO save_file VALUES (${R.pick([1, 2])}, 1, NULL)`,
        `INSERT INTO save_file VALUES (${R.pick([2, 3, 4])}, ${R.pick([2, 3, 5])}, 2)`,
        `INSERT INTO player_account VALUES (${R.int(3, 5)}, '${R.pick(['dash', 'ace', 'speedrunner', 'echo'])}')`,
        `INSERT INTO video_game (title, price) VALUES ('${R.pick(['Doom', 'Myst'])}', ${R.pick([59.99, 999.99, 1000, -1, 12.345])})`,
        `INSERT INTO video_game (title, price, is_available) VALUES ('Myst', NULL, ${R.pick(['NULL', 'false', "'yes'"])})`,
        `INSERT INTO video_game (title, released_on) VALUES ('Zork', '${R.pick(['2026-02-30', '1980-12-01', 'soon'])}')`,
        `DELETE FROM player_account WHERE player_id = ${R.int(1, 3)}`,
        `DELETE FROM video_game WHERE game_id = ${R.int(1, 3)}`,
        `UPDATE save_file SET slot = ${R.int(2, 4)} WHERE player_id = 1 AND game_id = 1`,
        `UPDATE player_account SET username = '${R.pick(['byte', 'zed', 'cobra'])}' WHERE player_id = 1`,
        `ALTER TABLE player_account ADD COLUMN joined_on date NOT NULL DEFAULT '2026-01-01'`,
        `ALTER TABLE video_game DROP COLUMN price`,
      ],
    },
  ];
  function setup(S) { const E = DB.fromSql(S.ddl + '\n' + S.data()); E.S = S; return E; }
  function classify(S, e) {
    const m = e.message;
    let x;
    if ((x = m.match(/null value in column "(\w+)" of relation "(\w+)"/))) return S.labels[`nn:${x[2]}.${x[1]}`] || `NOT NULL on ${x[2]}.${x[1]}`;
    if ((x = m.match(/constraint "(\w+)"/))) return S.labels[x[1]] || x[1];
    if (/cannot insert a non-DEFAULT value into column "(\w+)"/.test(m)) { const c = m.match(/column "(\w+)"/)[1]; const k = Object.keys(S.labels).find(k => k.startsWith('id:') && k.endsWith('.' + c)); return S.labels[k]; }
    if (/invalid input syntax|value too long|numeric field overflow|out of range|is of type/.test(m)) return S.labels.type;
    if (/contains null values/.test(m)) return 'ADD COLUMN … NOT NULL with no default: existing rows would get NULL';
    return m;
  }
  const tables = E => DB.dbHTML(E);
  const outcomeHTML = r => r.ok ? `<span class="good">Accepted</span>: <span class="sqlok">${esc(r.result.msg)}</span>` : `<span class="bad">Rejected</span><div class="sqlerr">ERROR:  ${esc(r.error.message)}${r.error.detail ? '\nDETAIL:  ' + esc(r.error.detail) : ''}</div>`;

  /* ---------- write-a-CREATE-TABLE tasks: rules + behavioural tests ---------- */
  const DDL_TASKS = [
    () => { const t = R.pick(['request', 'hold_request', 'order_request']), hi = R.int(3, 6), def = R.int(1, 2), del = R.pick(['blocked', 'deleted']); return {
      parent: 'CREATE TABLE member (member_id integer PRIMARY KEY, name text NOT NULL);\nINSERT INTO member VALUES (1, \'Ana\'), (2, \'Ben\');',
      table: t,
      rules: ['<code>request_id</code>: an integer the database always generates (users may not supply it); the primary key.', `<code>member_id</code>: required; must refer to an existing member. Deleting a member who has requests must ${del === 'blocked' ? 'be <b>blocked</b>' : '<b>delete</b> those requests too'}.`, `<code>quantity</code>: required whole number from 1 to ${hi}; ${def} when not given.`, '<code>note</code>: optional text.'],
      ref: `CREATE TABLE ${t} (
  request_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id integer NOT NULL REFERENCES member(member_id) ON DELETE ${del === 'blocked' ? 'RESTRICT' : 'CASCADE'},
  quantity integer NOT NULL DEFAULT ${def} CHECK (quantity BETWEEN 1 AND ${hi}),
  note text
);`,
      tests: [
        [`INSERT INTO ${t} (member_id) VALUES (1)`, `SELECT quantity, note FROM ${t}`, `a request with only member_id gets quantity ${def} and no note`],
        [`INSERT INTO ${t} (member_id, quantity, note) VALUES (2, ${hi}, 'rush')`, null, `quantity ${hi} with a note is accepted`],
        [`INSERT INTO ${t} (member_id, quantity) VALUES (1, ${hi + 1})`, null, `quantity ${hi + 1} is rejected`],
        [`INSERT INTO ${t} (member_id, quantity) VALUES (1, 0)`, null, 'quantity 0 is rejected'],
        [`INSERT INTO ${t} (member_id, quantity) VALUES (1, NULL)`, null, 'an explicit NULL quantity is rejected'],
        [`INSERT INTO ${t} (member_id) VALUES (9)`, null, 'a missing member is rejected'],
        [`INSERT INTO ${t} (quantity) VALUES (2)`, null, 'a request without member_id is rejected'],
        [`INSERT INTO ${t} (request_id, member_id) VALUES (50, 1)`, null, 'supplying request_id is rejected'],
        [`INSERT INTO ${t} (member_id) VALUES (1); INSERT INTO ${t} (member_id) VALUES (1); SELECT count(DISTINCT request_id) FROM ${t}`, `SELECT count(DISTINCT request_id) FROM ${t}`, 'generated IDs are distinct'],
        [`INSERT INTO ${t} (member_id) VALUES (1); DELETE FROM member WHERE member_id = 1`, del === 'blocked' ? null : `SELECT count(*) FROM ${t}`, del === 'blocked' ? 'deleting a member who has a request is blocked' : "deleting a member also deletes that member's requests"],
        ['DELETE FROM member WHERE member_id = 2', null, 'deleting a member without requests works'],
      ],
    }; },
    () => ({
      parent: '', table: 'ticket',
      rules: ['<code>ticket_id</code>: generated integer primary key.', '<code>event_name</code>: required text that is not blank (not empty or only spaces).', '<code>price</code>: required amount of money with cents, up to 9999.99, never negative.', '<code>seat_code</code>: optional text; no two tickets may have the same seat code.', '<code>status</code>: required; one of \'open\', \'sold\', \'void\'; \'open\' when not given.'],
      ref: `CREATE TABLE ticket (
  ticket_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_name text NOT NULL CHECK (btrim(event_name) <> ''),
  price numeric(6,2) NOT NULL CHECK (price >= 0),
  seat_code text UNIQUE,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'sold', 'void'))
);`,
      tests: [
        ["INSERT INTO ticket (event_name, price) VALUES ('Gala', 25.50)", 'SELECT event_name, price, seat_code, status FROM ticket', 'defaults: no seat, status open'],
        ["INSERT INTO ticket (event_name, price) VALUES ('   ', 10)", null, 'a blank event name is rejected'],
        ['INSERT INTO ticket (price) VALUES (10)', null, 'a missing event name is rejected'],
        ["INSERT INTO ticket (event_name, price) VALUES ('Gala', -1)", null, 'a negative price is rejected'],
        ["INSERT INTO ticket (event_name, price) VALUES ('Gala', 9999.99)", null, 'price 9999.99 fits'],
        ["INSERT INTO ticket (event_name, price) VALUES ('Gala', 12.345)", 'SELECT price FROM ticket', 'prices are stored with exactly two decimals'],
        ["INSERT INTO ticket (event_name) VALUES ('Gala')", null, 'a missing price is rejected'],
        ["INSERT INTO ticket (event_name, price, seat_code) VALUES ('A', 1, 'B7'), ('B', 1, 'B7')", null, 'two tickets with the same seat are rejected'],
        ["INSERT INTO ticket (event_name, price) VALUES ('A', 1), ('B', 1)", null, 'many tickets without a seat are fine'],
        ["INSERT INTO ticket (event_name, price, status) VALUES ('A', 1, 'pending')", null, 'an unknown status is rejected'],
        ["INSERT INTO ticket (event_name, price, status) VALUES ('A', 1, 'sold')", null, "status 'sold' is accepted"],
        ["INSERT INTO ticket (event_name, price, status) VALUES ('A', 1, NULL)", null, 'an explicit NULL status is rejected'],
      ],
    }),
    () => ({
      parent: "CREATE TABLE student (student_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE section (section_id integer PRIMARY KEY, course text NOT NULL);\nINSERT INTO student VALUES (1, 'Ana'), (2, 'Ben');\nINSERT INTO section VALUES (10, 'CS340'), (11, 'CS332');",
      table: 'enrollment',
      rules: ['One row per student per section: a student enrolls in a given section at most once.', '<code>student_id</code> refers to a student; deleting a student <b>deletes</b> their enrollments.', '<code>section_id</code> refers to a section; deleting a section that has enrollments must be <b>blocked</b>.', '<code>grade</code>: optional; when present one of \'A\', \'B\', \'C\', \'D\', \'F\'. It describes the enrollment, not the student.'],
      ref: `CREATE TABLE enrollment (
  student_id integer REFERENCES student(student_id) ON DELETE CASCADE,
  section_id integer REFERENCES section(section_id) ON DELETE RESTRICT,
  grade text CHECK (grade IN ('A', 'B', 'C', 'D', 'F')),
  PRIMARY KEY (student_id, section_id)
);`,
      tests: [
        ['INSERT INTO enrollment (student_id, section_id) VALUES (1, 10)', 'SELECT student_id, section_id, grade FROM enrollment', 'an enrollment without a grade is accepted'],
        ["INSERT INTO enrollment VALUES (1, 10, 'A'), (1, 11, 'B'), (2, 10, NULL)", null, 'several enrollments per student and per section'],
        ["INSERT INTO enrollment VALUES (1, 10, 'A'), (1, 10, 'B')", null, 'the same student and section twice is rejected'],
        ["INSERT INTO enrollment VALUES (1, 10, 'E')", null, "grade 'E' is rejected"],
        ['INSERT INTO enrollment VALUES (3, 10, NULL)', null, 'a missing student is rejected'],
        ['INSERT INTO enrollment VALUES (1, 12, NULL)', null, 'a missing section is rejected'],
        ['INSERT INTO enrollment VALUES (NULL, 10, NULL)', null, 'a NULL student_id is rejected'],
        ["INSERT INTO enrollment VALUES (1, 10, 'A'), (2, 11, 'B'); DELETE FROM student WHERE student_id = 1", 'SELECT student_id, section_id FROM enrollment', "deleting a student removes that student's enrollments"],
        ["INSERT INTO enrollment VALUES (1, 10, 'A'); DELETE FROM section WHERE section_id = 10", null, 'deleting a section with enrollments is blocked'],
        ['DELETE FROM section WHERE section_id = 11', null, 'deleting an unused section works'],
      ],
    }),
    () => ({
      parent: "CREATE TABLE room (room_code text PRIMARY KEY, capacity integer NOT NULL);\nINSERT INTO room VALUES ('RM1', 6), ('RM2', 4);",
      table: 'booking',
      rules: ['<code>booking_id</code>: generated integer primary key.', '<code>room_code</code>: required, refers to a room; deleting a room <b>deletes</b> its bookings.', '<code>starts_at</code>, <code>ends_at</code>: required date-and-time instants (time-zone aware); a booking must end after it starts.', '<code>party_size</code>: required, from 1 to 8.', '<code>paid</code>: required true/false; false when not given.'],
      ref: `CREATE TABLE booking (
  booking_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_code text NOT NULL REFERENCES room(room_code) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  party_size integer NOT NULL CHECK (party_size BETWEEN 1 AND 8),
  paid boolean NOT NULL DEFAULT false,
  CHECK (ends_at > starts_at)
);`,
      tests: [
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 19:00', 4)", 'SELECT room_code, party_size, paid FROM booking', 'a booking with defaults: paid = false'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 17:00', 4)", null, 'ending before the start is rejected'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 18:00', 4)", null, 'ending exactly at the start is rejected'],
        ["INSERT INTO booking (room_code, starts_at, party_size) VALUES ('RM1', '2026-10-02 18:00', 4)", null, 'a missing end time is rejected'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 19:00', 9)", null, 'party size 9 is rejected'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 19:00', 8)", null, 'party size 8 is accepted'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM9', '2026-10-02 18:00', '2026-10-02 19:00', 2)", null, 'an unknown room is rejected'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size, paid) VALUES ('RM2', '2026-10-02 18:00', '2026-10-02 19:00', 2, NULL)", null, 'an explicit NULL paid is rejected'],
        ["INSERT INTO booking (room_code, starts_at, ends_at, party_size) VALUES ('RM1', '2026-10-02 18:00', '2026-10-02 19:00', 2), ('RM2', '2026-10-02 18:00', '2026-10-02 19:00', 2); DELETE FROM room WHERE room_code = 'RM1'", 'SELECT room_code FROM booking', "deleting a room removes its bookings"],
      ],
    }),
  ];
  const ddlCheck = DB.ddlCheck;

  const TYPES = [
    ['a product price in dollars and cents', 'numeric(8,2)', ['real', 'integer', 'text']],
    ['how many copies are on hold', 'integer', ['numeric(8,2)', 'text', 'boolean']],
    ['a date of birth', 'date', ['timestamptz', 'text', 'integer']],
    ['the instant a payment was received (users are in several time zones)', 'timestamptz', ['date', 'text', 'integer']],
    ['whether an account is active', 'boolean', ['text', 'integer', 'char(1)']],
    ['a ZIP code such as 02139', 'text', ['integer', 'numeric(5,0)', 'bigint']],
    ['a phone number such as (406) 555-0101', 'text', ['bigint', 'integer', 'numeric(10,0)']],
    ['a member\'s name', 'text', ['char(1)', 'integer', 'date']],
    ['a generated identifier', 'integer GENERATED ALWAYS AS IDENTITY', ['text', 'numeric(8,2)', 'timestamptz']],
    ['a course grade such as \'A\' or \'B+\'', 'text', ['numeric(2,1)', 'integer', 'boolean']],
    ['an exact account balance up to 999,999.99', 'numeric(8,2)', ['numeric(6,2)', 'integer', 'real']],
    ['the calendar day a library item is due', 'date', ['timestamptz', 'integer', 'boolean']],
  ];
  const RULES = [
    ['Every member must have an email, and no two members may share one.', 'email text NOT NULL UNIQUE', ['email text UNIQUE', 'email text NOT NULL', 'email text DEFAULT \'\'']],
    ['An email is optional, but no two members may share one.', 'email text UNIQUE', ['email text NOT NULL UNIQUE', 'email text NOT NULL', 'email text PRIMARY KEY']],
    ['A name is required and may not be blank.', "name text NOT NULL CHECK (btrim(name) <> '')", ['name text NOT NULL', "name text CHECK (btrim(name) <> '')", 'name text UNIQUE']],
    ['Status is one of open or closed, and open when not given.', "status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed'))", ["status text DEFAULT 'open'", "status text CHECK (status = 'open' OR 'closed')", "status text NOT NULL CHECK (status IN ('open', 'closed'))"]],
    ['A reservation must end after it starts.', 'CHECK (ends_at > starts_at) as a table constraint', ['ends_at timestamptz NOT NULL', 'UNIQUE (starts_at, ends_at)', 'ends_at timestamptz DEFAULT now()']],
    ['Each player has at most one save per slot.', 'PRIMARY KEY (player_id, slot)', ['player_id integer PRIMARY KEY', 'slot integer UNIQUE', 'UNIQUE (slot)']],
    ['Deleting an order should also delete its order lines.', 'order_line.order_id REFERENCES orders ON DELETE CASCADE', ['orders.order_id REFERENCES order_line ON DELETE CASCADE', 'order_line.order_id REFERENCES orders ON DELETE RESTRICT', 'order_line.order_id UNIQUE']],
    ['A member who still has checkouts may not be deleted.', 'checkout.member_id REFERENCES member ON DELETE RESTRICT', ['checkout.member_id REFERENCES member ON DELETE CASCADE', 'member.member_id REFERENCES checkout', 'checkout.member_id UNIQUE']],
    ['Quantity is a required whole number from 1 to 4.', 'quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 4)', ['quantity integer CHECK (quantity BETWEEN 1 AND 4)', 'quantity numeric(1,0) NOT NULL', 'quantity integer NOT NULL DEFAULT 4']],
    ['The ID is generated by the database and users may never supply it.', 'id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY', ['id integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY', 'id integer PRIMARY KEY', 'id integer DEFAULT 1 PRIMARY KEY']],
    ['Each user has at most one profile (one-to-one).', 'profile.user_id integer NOT NULL UNIQUE REFERENCES app_user', ['profile.user_id integer REFERENCES app_user', 'app_user.user_id REFERENCES profile', 'profile.user_id integer NOT NULL']],
  ];
  const FACTS = [
    ['DEFAULT supplies a value when the column is omitted from the INSERT.', true, 'It also applies when you write the keyword DEFAULT.'],
    ['DEFAULT replaces an explicit NULL.', false, 'An explicit NULL is stored as NULL (or rejected by NOT NULL). DEFAULT only fills omitted columns.'],
    ['A CHECK constraint rejects a row when its condition is unknown.', false, 'CHECK rejects only FALSE; NULL makes the condition unknown, so the row passes. Pair with NOT NULL.'],
    ['UNIQUE allows several rows with NULL in that column.', true, 'NULLs are not equal to each other, so they do not collide.'],
    ['NOT NULL rejects the empty string \'\'.', false, "'' is a value. Use CHECK (btrim(x) <> '') to reject blank text."],
    ['PRIMARY KEY implies UNIQUE and NOT NULL.', true, 'A primary key can span several columns: PRIMARY KEY (a, b).'],
    ['A foreign key generates the parent\'s ID.', false, 'It uses an existing parent ID; inserting a missing one is rejected.'],
    ['ALTER TABLE … ADD COLUMN adds a nullable column unless you say otherwise.', true, 'Existing rows get NULL (or the DEFAULT, if one is given).'],
    ['ADD COLUMN x text NOT NULL with no default succeeds on a table that already has rows.', false, 'Existing rows would hold NULL, so PostgreSQL refuses: "column x contains null values".'],
    ['DROP COLUMN keeps the column\'s data in case you add it back.', false, 'Dropping a column removes it and its stored values.'],
    ['ON DELETE CASCADE on checkout.member_id deletes a member when one of their checkouts is deleted.', false, 'Cascade goes from parent to child: deleting a member deletes their checkouts, never the reverse.'],
    ['ON DELETE RESTRICT blocks deleting a parent row that is still referenced.', true, 'The default, NO ACTION, also blocks it for the ordinary constraints used in this course.'],
    ['A row-level CHECK can compare a row with rows in another table.', false, 'An ordinary CHECK sees only the row being inserted or updated.'],
    ['numeric(6,2) can store 12345.67.', false, 'numeric(6,2) has 6 digits in total, 2 after the point: the largest value is 9999.99.'],
    ['numeric(8,2) is a good type for money.', true, 'It is exact (no binary floating-point rounding) and keeps 2 decimal places.'],
    ['Inserting 2.6 into an integer column stores 3.', true, 'PostgreSQL rounds the numeric value when assigning it to an integer column.'],
    ['GENERATED ALWAYS AS IDENTITY lets you insert your own ID value.', false, 'Only DEFAULT is allowed (GENERATED BY DEFAULT would accept your own value).'],
    ['DDL stands for Data Definition Language: CREATE TABLE, ALTER TABLE, DROP TABLE.', true, 'INSERT/UPDATE/DELETE are data manipulation (DML).'],
    ['timestamptz stores an instant; input and display are time-zone aware.', true, 'timestamp (without time zone) just stores a date and a time of day.'],
    ['varchar(5) silently truncates \'abcdefg\' to \'abcde\'.', false, 'PostgreSQL raises "value too long for type character varying(5)" (it only trims trailing spaces).'],
  ];

  defUnit({
    id: 'ddl', num: 4, exam: 1, title: 'Tables & constraints (DDL)', sub: 'CREATE/ALTER TABLE, types, PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE, DEFAULT, CHECK, ON DELETE RESTRICT vs CASCADE',
    learn: `
<h2>What gets asked</h2>
<div class="box">(1) <b>Write</b> CREATE TABLE (and ALTER TABLE) for stated rules: pick types for IDs, text, quantities, money, dates and times; use generated keys, foreign keys, NOT NULL, UNIQUE, DEFAULT, CHECK. (2) Given a schema and data, is an INSERT/UPDATE/DELETE <b>accepted or rejected</b>, and by which constraint? (3) ON DELETE RESTRICT vs CASCADE: what happens to the child rows? (Assignment 3 asked for exactly this: tables, types, constraints and valid/invalid inserts.)</div>
<h2>Template</h2>
${code(`CREATE TABLE request (
  request_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id  integer NOT NULL
             REFERENCES member(member_id) ON DELETE RESTRICT,
  quantity   integer NOT NULL DEFAULT 1
             CHECK (quantity BETWEEN 1 AND 4),
  note       text,                                  -- optional
  starts_at  timestamptz, ends_at timestamptz,
  CHECK (ends_at > starts_at),                      -- table-level: several columns
  UNIQUE (member_id, starts_at)                     -- table-level combination
);
ALTER TABLE request ADD COLUMN rush boolean NOT NULL DEFAULT false;
ALTER TABLE request DROP COLUMN note;               -- data is gone`)}
<h2>Types</h2>
<table><tr><th>Data</th><th>Type</th><th>Note</th></tr>
<tr><td>IDs, counts, quantities</td><td>integer (bigint)</td><td>generated: <code>GENERATED ALWAYS AS IDENTITY</code></td></tr>
<tr><td>names, codes, ZIP, phone</td><td>text (varchar(n) caps length)</td><td>ZIP/phone are text: leading zeros, no arithmetic</td></tr>
<tr><td>money</td><td>numeric(p, s)</td><td>p total digits, s after the point: numeric(6,2) ≤ 9999.99; extra decimals are rounded</td></tr>
<tr><td>yes/no</td><td>boolean</td><td>true / false</td></tr>
<tr><td>calendar day</td><td>date</td><td>no time</td></tr>
<tr><td>moment in time</td><td>timestamptz</td><td>time-zone aware instant (timestamp = no zone)</td></tr></table>
<h2>Constraints: what each one does and does not do</h2>
<table><tr><th>Constraint</th><th>Rejects</th><th>Does <b>not</b></th></tr>
<tr><td>PRIMARY KEY</td><td>duplicates and NULLs (can be several columns)</td><td>generate values by itself</td></tr>
<tr><td>UNIQUE</td><td>repeated non-null values/combinations</td><td>require a value: many NULLs are fine</td></tr>
<tr><td>NOT NULL</td><td>missing values</td><td>reject '' or '   ' (use CHECK (btrim(x) &lt;&gt; ''))</td></tr>
<tr><td>CHECK (p)</td><td>rows where p is <b>false</b></td><td>reject unknown: NULL passes; it cannot look at other rows/tables</td></tr>
<tr><td>DEFAULT v</td><td>(fills omitted columns, or the keyword DEFAULT)</td><td>replace an explicit NULL</td></tr>
<tr><td>REFERENCES</td><td>non-null values with no matching parent key</td><td>create the parent; check NULLs (add NOT NULL)</td></tr></table>
<div class="box good"><b>Accepted or rejected? Check in this order.</b> (1) Can each value be stored in its column's type (integer from 'two'? numeric(5,2) from 1234.5? varchar(8) from a 10-letter name?) (2) GENERATED ALWAYS column given a value? (3) NOT NULL: after applying DEFAULTs for omitted columns, is any required value NULL? (4) CHECK: is any condition <b>false</b> (NULL passes)? (5) PRIMARY KEY / UNIQUE: duplicate of an existing row? (6) FOREIGN KEY: does each non-null reference exist? For DELETE of a parent: any child with RESTRICT/NO ACTION → rejected; CASCADE → children deleted too; SET NULL → children's FK set to NULL.</div>
<div class="box warn"><b>Traps.</b> Explicit <code>NULL</code> does not trigger the DEFAULT. CHECK (quantity BETWEEN 1 AND 4) lets NULL through: that's why it is paired with NOT NULL. Cascade direction: deleting the <b>parent</b> deletes children, never the other way. 2.6 into an integer column is stored as 3. ADD COLUMN … NOT NULL without a DEFAULT fails on a non-empty table. A failed statement changes nothing (a multi-row INSERT is all or nothing).</div>`,
    explore: [
      {
        title: 'Constraint lab', desc: 'The study guide\'s member/request schema with some rows. Run a statement (or pick one) and see whether PostgreSQL would accept it, which constraint fires, and the tables afterwards. Changes stay until Reset.',
        mount(el) {
          const S = SCHEMAS[0];
          const PRE = ['INSERT INTO request (member_id) VALUES (2)', 'INSERT INTO request (member_id, quantity) VALUES (2, NULL)', 'INSERT INTO request (member_id, quantity) VALUES (2, 7)', 'INSERT INTO request (member_id) VALUES (9)', 'INSERT INTO request (request_id, member_id) VALUES (50, 1)', "INSERT INTO member VALUES (4, '', NULL), (5, 'Eli', NULL)", "INSERT INTO member VALUES (6, 'Fay', 'x@mail'), (7, 'Gus', 'x@mail')", 'DELETE FROM member WHERE member_id = 1', 'DELETE FROM member WHERE member_id = 2', 'ALTER TABLE request ADD COLUMN due_on date NOT NULL'];
          el.innerHTML = `<details><summary>Schema</summary>${code(esc(S.ddl))}</details><div class="controls">${PRE.map((p, i) => `<button class="btn sm pre" data-i="${i}">${esc(p.length > 46 ? p.slice(0, 44) + '…' : p)}</button>`).join('')}</div><textarea class="sqlin" rows="2" spellcheck="false"></textarea><div class="controls"><button class="btn sm primary run">▶ Run</button><button class="btn sm reset">Reset data</button></div><div class="res"></div><div class="tbls"></div>`;
          let E; const ta = $('textarea', el);
          const draw = () => { $('.tbls', el).innerHTML = tables(E); };
          const run = () => { const out = E.run(ta.value); $('.res', el).innerHTML = out.map(r => `<div class="stepnote"><code>${esc(r.src || ta.value)}</code><br>${outcomeHTML(r)}${r.ok ? '' : `<div>Constraint: <b>${esc(classify(S, r.error))}</b></div>`}</div>`).join(''); draw(); };
          const reset = () => { E = setup(S); $('.res', el).innerHTML = ''; draw(); };
          $$('.pre', el).forEach(b => b.onclick = () => { ta.value = PRE[+b.dataset.i]; run(); });
          $('.run', el).onclick = run; $('.reset', el).onclick = reset; reset();
        }
      },
      {
        title: 'ON DELETE: RESTRICT vs CASCADE vs SET NULL', desc: 'The same data three times; only the ON DELETE action of checkout.member_id differs. Delete a member and compare.',
        mount(el) {
          const acts = ['RESTRICT', 'CASCADE', 'SET NULL'];
          el.innerHTML = `<div class="controls"><button class="btn sm newg">🎲 New data</button><span class="btns"></span></div><div class="out"></div>`;
          let data, Es;
          const mk = a => DB.fromSql(`CREATE TABLE member (member_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE checkout (checkout_id integer PRIMARY KEY, member_id integer REFERENCES member ON DELETE ${a}, item text);\n` + data);
          const draw = (msgs) => { $('.out', el).innerHTML = `<div class="row">${Es.map((E, i) => `<div><h4>ON DELETE ${acts[i]}</h4>${msgs ? `<div class="stepnote">${msgs[i]}</div>` : ''}${tables(E)}</div>`).join('')}</div>`; };
          const fresh = () => {
            const ms = R.sample(DB.NAMES, 3); const rows = []; for (let k = 0; k < 4; k++) rows.push(`(${k + 10}, ${R.int(1, 2)}, '${R.pick(['Camera', 'Atlas', 'Novel', 'Tripod'])}')`);
            data = `INSERT INTO member VALUES (1, '${ms[0]}'), (2, '${ms[1]}'), (3, '${ms[2]}');\nINSERT INTO checkout VALUES ${rows.join(', ')};`;
            Es = acts.map(mk);
            $('.btns', el).innerHTML = [1, 2, 3].map(i => `<button class="btn sm del" data-i="${i}">DELETE member ${i}</button>`).join('');
            $$('.del', el).forEach(b => b.onclick = () => {
              const id = +b.dataset.i; const kids = Es[0].table('checkout').rows.filter(r => r[1] === id).length;
              const msgs = Es.map((E, i) => { const r = E.run(`DELETE FROM member WHERE member_id = ${id}`)[0]; if (!r.ok) return `<span class="bad">Rejected</span>: member ${id} still has ${kids} checkout${kids === 1 ? '' : 's'}, and RESTRICT blocks the delete. Nothing changes.`; return kids ? (i === 1 ? `<span class="good">Deleted</span>, and its ${kids} checkout${kids === 1 ? ' was' : 's were'} deleted automatically.` : `<span class="good">Deleted</span>; its ${kids} checkout${kids === 1 ? ' now has' : 's now have'} member_id = NULL.`) : `<span class="good">Deleted</span>: no checkout referenced member ${id}, so the action never mattered.`; });
              draw(msgs);
            });
            draw();
          };
          $('.newg', el).onclick = fresh; fresh();
        }
      },
      {
        title: 'What does each type store?', desc: 'Pick a column type and a value. See the stored value or PostgreSQL\'s error. Try 2.6 into integer, 1234.567 into numeric(5,2), \'02139\' into integer, and \'2026-02-30\' into date.',
        mount(el) {
          const TY = ['integer', 'numeric(5,2)', 'numeric(8,2)', 'varchar(5)', 'text', 'boolean', 'date', 'timestamptz'];
          el.innerHTML = `<div class="controls"><label>Type <select class="ty">${TY.map(t => `<option>${t}</option>`).join('')}</select></label><label>Value <input type="text" class="val" value="2.6" style="width:16ch"></label><button class="btn sm primary go">Insert</button></div><div class="out"></div><p class="small muted">The value is written as an SQL literal: numbers bare (2.6), text in single quotes ('abc'), or NULL.</p>`;
          const go = () => {
            const ty = $('.ty', el).value, v = $('.val', el).value.trim() || 'NULL';
            const E = SQL.Engine(); const r = E.run(`CREATE TABLE t (x ${ty}); INSERT INTO t VALUES (${v}); SELECT x FROM t;`, false);
            const bad = r.find(x => !x.ok);
            $('.out', el).innerHTML = bad ? `<div class="sqlerr">ERROR:  ${esc(bad.error.message)}${bad.error.detail ? '\nDETAIL:  ' + esc(bad.error.detail) : ''}</div>` : `<p>Stored: <b>${esc(DB.fv(r[2].result.rows[0][0]))}</b>${ty.startsWith('numeric') ? ` (displayed by PostgreSQL with exactly ${ty.match(/,(\d)/)[1]} decimals)` : ''}</p>`;
          };
          $('.go', el).onclick = go; $('.val', el).addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); go();
        }
      },
    ],
    practice: [
      {
        id: 'accept', title: 'Accepted or rejected? Which constraint?', gen() {
          const want = R.chance(0.5);
          let S, E, st, r;
          for (let t = 0; t < 60; t++) { S = R.pick(SCHEMAS); E = setup(S); st = R.pick(S.stmts()); r = E.clone().run(st)[0]; if (r.ok === want) break; }
          const labels = [...new Set(Object.values(S.labels))];
          const parts = [mcFixed(`<code>${esc(st)};</code>`, ['Accepted', 'Rejected'], r.ok ? 0 : 1, { inline: true })];
          let why = '';
          if (!r.ok) { const lab = classify(S, r.error); parts.push(mcPart('Which rule rejects it?', esc(lab), labels.filter(l => l !== lab).map(esc))); why = `<p>Rejected by <b>${esc(lab)}</b>.</p><div class="sqlerr">ERROR:  ${esc(r.error.message)}${r.error.detail ? '\nDETAIL:  ' + esc(r.error.detail) : ''}</div>`; }
          else { const C = E.clone(); C.run(st); why = `<p>Every constraint is satisfied. <span class="sqlok">${esc(r.result.msg)}</span></p><p>Tables afterwards:</p>${tables(C)}`; }
          return { prompt: `${code(esc(S.ddl))}<p>Current data:</p>${tables(E)}`, parts, solution: why };
        }
      },
      {
        id: 'ondelete', title: 'ON DELETE: what survives?', gen() {
          const a1 = R.pick(['CASCADE', 'RESTRICT', 'SET NULL']), a2 = R.pick(['CASCADE', 'RESTRICT', 'NO ACTION']);
          const ms = R.sample(DB.NAMES, 3);
          const co = range(R.int(3, 5)).map(k => `(${10 + k}, ${R.int(1, 3)})`), rq = range(R.int(2, 4)).map(k => `(${20 + k}, ${R.int(1, 3)})`);
          const ddl = `CREATE TABLE member (member_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE checkout (checkout_id integer PRIMARY KEY,\n  member_id integer REFERENCES member ON DELETE ${a1});\nCREATE TABLE hold (hold_id integer PRIMARY KEY,\n  member_id integer NOT NULL REFERENCES member ON DELETE ${a2});`;
          const E = DB.fromSql(ddl + `\nINSERT INTO member VALUES (1, '${ms[0]}'), (2, '${ms[1]}'), (3, '${ms[2]}');\nINSERT INTO checkout VALUES ${co.join(', ')};\nINSERT INTO hold VALUES ${rq.join(', ')};`);
          // choose a member so that success is about 50/50
          const blocks = id => (/RESTRICT|NO ACTION/.test(a1) && E.table('checkout').rows.some(r => r[1] === id)) || (/RESTRICT|NO ACTION/.test(a2) && E.table('hold').rows.some(r => r[1] === id));
          const want = R.chance(0.5); const ids = [1, 2, 3].filter(i => blocks(i) !== want); const id = ids.length ? R.pick(ids) : R.int(1, 3);
          const C = E.clone(); const r = C.run(`DELETE FROM member WHERE member_id = ${id}`)[0];
          const cnt = t => C.table(t).rows.length;
          const nulls = C.table('checkout').rows.filter(x => x[1] === null).length;
          return {
            prompt: `${code(esc(ddl))}${tables(E)}<p><code>DELETE FROM member WHERE member_id = ${id};</code></p>`,
            parts: [YN('Does the DELETE succeed?', r.ok), { type: 'fields', q: 'How many rows does each table have afterwards?', fields: ['member', 'checkout', 'hold'].map(t => ({ label: t, w: 3, answer: String(cnt(t)), check: ck.int(cnt(t)) })) }],
            solution: r.ok ? `<p>Nothing blocks it. checkout uses ${a1}: ${a1 === 'CASCADE' ? 'member ' + id + '\'s checkouts are deleted' : a1 === 'SET NULL' ? `member ${id}'s checkouts keep their rows with member_id set to NULL (${nulls} now NULL)` : 'no checkout referenced member ' + id}. hold uses ${a2}: ${a2 === 'CASCADE' ? 'member ' + id + '\'s holds are deleted' : 'no hold referenced member ' + id}.</p>${tables(C)}` : `<p>Rejected: ${esc(r.error.message)}. A failed statement changes nothing, so every table keeps its rows${/RESTRICT|NO ACTION/.test(a1) && /CASCADE|SET NULL/.test(a2) || /RESTRICT|NO ACTION/.test(a2) && /CASCADE|SET NULL/.test(a1) ? ', including the child rows that a cascade would otherwise have removed' : ''}.</p>`
          };
        }
      },
      {
        id: 'stored', title: 'What gets stored? (DEFAULT, NULL, rounding)', gen() {
          const S = SCHEMAS[0]; const E = setup(S);
          const m = R.pick([1, 2, 3]);
          const v = R.chance(0.35) ? ['NULL', 'null'] : R.pick([['DEFAULT', 'omitted'], [String(R.int(1, 4)), 'num'], [String(R.pick([1.4, 2.5, 3.6])), 'round'], ['omit', 'omitted']]);
          const note = R.pick(['NULL', "'gift'", 'omit']);
          const cols = ['member_id'], vals = [String(m)];
          if (v[0] !== 'omit') { cols.push('quantity'); vals.push(v[0]); }
          if (note !== 'omit') { cols.push('note'); vals.push(note); }
          const st = `INSERT INTO request (${cols.join(', ')}) VALUES (${vals.join(', ')})`;
          const C = E.clone(); const r = C.run(st)[0];
          const parts = [mcFixed(`<code>${esc(st)};</code>`, ['Accepted', 'Rejected'], r.ok ? 0 : 1, { inline: true })];
          let sol;
          if (r.ok) {
            const row = C.table('request').rows.slice(-1)[0];
            parts.push({ type: 'fields', q: 'What is stored in the new row?', format: 'a value, or NULL', fields: [['request_id', row[0]], ['quantity', row[2]], ['note', row[3]]].map(([l, x]) => ({ label: l, w: 6, answer: DB.fv(x), check: s => x === null ? /^\s*null\s*$/i.test(s) : String(s).trim().replace(/^'(.*)'$/, '$1') === String(x) })) });
            sol = `<p>request_id comes from the identity sequence: the next value after the ${E.table('request').rows.length} existing requests is ${row[0]}. quantity: ${v[1] === 'omitted' ? 'omitted (or DEFAULT), so the DEFAULT 1 applies' : v[1] === 'round' ? `${v[0]} is rounded to the integer ${row[2]}` : 'the given value'}. note: ${note === 'omit' ? 'omitted and has no DEFAULT, so NULL' : note === 'NULL' ? 'explicit NULL' : 'the given text'}.</p>`;
          } else sol = `<p>Rejected: <b>${esc(r.error.message)}</b>. An explicit NULL does <b>not</b> trigger DEFAULT 1, so NOT NULL rejects it.</p>`;
          return { prompt: `${code(esc(S.ddl))}${tables(E)}`, parts, solution: sol };
        }
      },
      {
        id: 'numeric', title: 'numeric(p, s): what fits?', gen() {
          const p = R.int(4, 8), s = R.int(1, 3); const ty = { base: 'numeric', args: [p, s] };
          const max = (Math.pow(10, p) - 1) / Math.pow(10, s);
          const intDigits = p - s;
          const cands = [max, max + Math.pow(10, -s), Math.pow(10, intDigits) - 0.4 * Math.pow(10, -s), Math.pow(10, intDigits - 1) + 0.123456, R.int(1, 9) * Math.pow(10, intDigits - 1) + 0.5555, Math.pow(10, intDigits)].map(x => +x.toFixed(6));
          const v = R.pick(cands);
          let stored = null, err = null;
          const E = SQL.Engine(); const rr = E.run(`CREATE TABLE t (x numeric(${p},${s})); INSERT INTO t VALUES (${v}); SELECT x FROM t`);
          const ok = rr.every(x => x.ok); if (ok) stored = rr[2].result.rows[0][0]; else err = rr.find(x => !x.ok).error.message;
          const mx = max.toFixed(s);
          return {
            prompt: `<p>A column is declared <code>numeric(${p},${s})</code>.</p>`,
            parts: [{ type: 'fields', q: 'What is the largest value it can store?', fields: [{ label: '', w: 12, answer: mx, check: ck.num(max, 1e-9) }] }, YN(`Can you insert <code>${v}</code>?`, ok)].concat(ok ? [{ type: 'fields', q: 'What value is stored?', fields: [{ label: '', w: 12, answer: stored.toFixed(s), check: ck.num(stored, 1e-9) }] }] : []),
            solution: `<p>numeric(${p},${s}): ${p} digits in total, ${s} after the decimal point, so ${intDigits} before it: largest value ${mx}. Extra decimal places are <b>rounded</b> to ${s}; a value that still needs more than ${intDigits} digits before the point is rejected ("${err ? esc(err) : 'numeric field overflow'}").</p><p><code>${v}</code> → ${ok ? `stored as <b>${stored.toFixed(s)}</b>` : '<b>rejected</b>'}.</p>`
          };
        }
      },
      {
        id: 'types', title: 'Choose the data type', gen() {
          const [what, right, wrong] = R.pick(TYPES);
          return { prompt: '', parts: [mcPart(`Best PostgreSQL type for <b>${what}</b>:`, `<code>${right}</code>`, wrong.map(w => `<code>${w}</code>`))], solution: `<p><code>${right}</code>. ${right === 'text' && /ZIP|phone/.test(what) ? 'Codes with leading zeros or punctuation are text, not numbers: you never do arithmetic on them.' : right.startsWith('numeric') ? 'numeric is exact; real/double are binary floating point and can round cents.' : right === 'timestamptz' ? 'An instant that users in different zones must agree on.' : right === 'date' ? 'Only the calendar day matters.' : ''}</p>` };
        }
      },
      {
        id: 'rule', title: 'Choose the constraint for a rule', gen() {
          const [rule, right, wrong] = R.pick(RULES);
          return { prompt: '', parts: [mcPart(`Rule: <i>${rule}</i> Which declaration enforces it exactly?`, `<code>${esc(right)}</code>`, wrong.map(w => `<code>${esc(w)}</code>`))], solution: `<p><code>${esc(right)}</code>. Required → NOT NULL; no repeats → UNIQUE (NULLs still allowed); allowed values or comparisons → CHECK; "when not given" → DEFAULT; parent/child behavior → REFERENCES … ON DELETE.</p>` };
        }
      },
      {
        id: 'write', title: 'Write CREATE TABLE from rules', gen() {
          const T = R.pick(DDL_TASKS)();
          const check = ddlCheck(T);
          return {
            prompt: `${T.parent ? `<p>These tables already exist:</p>${code(esc(T.parent.split('\n').filter(l => !l.startsWith('INSERT')).join('\n')))}` : ''}<p>Write <code>CREATE TABLE ${T.table}</code> with these rules:</p><ul>${T.rules.map(r => `<li>${r}</li>`).join('')}</ul>`,
            parts: [{ type: 'sql', q: `Your CREATE TABLE ${T.table} statement. It is graded by running ${T.tests.length} INSERT/DELETE tests and checking that each is accepted or rejected exactly as the rules say.`, answer: T.ref, check, rows: 9, run: text => { const E = DB.fromSql(T.parent || 'SELECT 1'); return DB.runHTML(E, text) + `<p class="small muted">Tip: after it runs, try an INSERT in the same box to test a rule.</p>`; } }],
            solution: `${code(esc(T.ref))}<p>Tests used:</p><ul>${T.tests.map(t => `<li>${t[2]}</li>`).join('')}</ul>`
          };
        }
      },
      {
        id: 'facts', title: 'True or false: DDL and constraints', gen() {
          const [q, t, why] = R.pick(FACTS); return { prompt: '', parts: [TF(q, t)], solution: `<p><b>${t ? 'True' : 'False'}.</b> ${why}</p>` };
        }
      },
    ],
  });
})();
