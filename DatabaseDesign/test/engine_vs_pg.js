// Feature test: hand-written statements run through the evaluator and PostgreSQL; prints mismatches.
const { SQL } = require('./load')({ engineOnly: true });
const { runCases } = require('./pg');
const { compareRel, norm } = require('./compare');
const LIB = `
CREATE TABLE member (member_id integer PRIMARY KEY, name text NOT NULL, city text);
CREATE TABLE item (item_id integer PRIMARY KEY, label text NOT NULL, category text);
CREATE TABLE checkout (checkout_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, member_id integer NOT NULL REFERENCES member(member_id) ON DELETE CASCADE, item_id integer REFERENCES item(item_id) ON DELETE RESTRICT, checked_out_on date NOT NULL, returned_on date);
INSERT INTO member VALUES (1,'Ana','Butte'),(2,'Ben','Helena'),(3,'Cy',NULL),(4,'Ana','Bozeman'),(5,'Dee','Butte');
INSERT INTO item VALUES (7,'Camera','Tech'),(8,'Tripod','Tech'),(9,'Atlas','Book'),(10,'Novel',NULL);
INSERT INTO checkout (member_id,item_id,checked_out_on,returned_on) VALUES (1,7,'2026-10-01','2026-10-05'),(1,8,'2026-10-02',NULL),(2,7,'2026-10-06',NULL),(4,9,'2026-10-03','2026-10-04'),(4,7,'2026-10-08','2026-10-09'),(5,10,'2026-10-09',NULL),(2,9,'2026-10-10',NULL);
CREATE TABLE daily_sales (store_id integer, sale_date date, units integer, coupon_code text, PRIMARY KEY (store_id, sale_date));
INSERT INTO daily_sales VALUES (1,'2026-03-01',4,NULL),(1,'2026-03-02',6,'SPRING'),(1,'2026-03-04',3,NULL),(1,'2026-03-05',6,'SPRING'),(1,'2026-03-08',2,'VIP'),(2,'2026-03-01',5,NULL),(2,'2026-03-03',0,NULL),(2,'2026-03-04',7,'VIP'),(3,'2026-03-02',1,NULL);
`;
const Q = `
SELECT * FROM member
SELECT name FROM member WHERE city = NULL
SELECT name FROM member WHERE city IS NULL
SELECT name FROM member WHERE city <> 'Butte'
SELECT name FROM member WHERE NOT (city = 'Butte')
SELECT member_id, name FROM member WHERE city = 'Butte' OR city = 'Helena' AND member_id > 2
SELECT member_id, name FROM member WHERE (city = 'Butte' OR city = 'Helena') AND member_id > 2
SELECT DISTINCT name FROM member ORDER BY name
SELECT name, city FROM member ORDER BY city, name DESC
SELECT name, city FROM member ORDER BY city DESC
SELECT name, city FROM member ORDER BY city NULLS FIRST, name
SELECT m.name, i.label FROM checkout c JOIN member m ON m.member_id = c.member_id JOIN item i ON i.item_id = c.item_id WHERE c.returned_on IS NULL ORDER BY m.name, i.label DESC
SELECT DISTINCT m.member_id, m.name FROM member AS m JOIN checkout AS c ON c.member_id = m.member_id JOIN item AS i ON i.item_id = c.item_id WHERE i.label = 'Camera'
SELECT DISTINCT m.name FROM member m JOIN checkout c ON c.member_id = m.member_id
SELECT m.name, c.checkout_id FROM member m LEFT JOIN checkout c ON c.member_id = m.member_id ORDER BY m.member_id, c.checkout_id
SELECT * FROM member NATURAL JOIN checkout ORDER BY checkout_id
SELECT member_id, name, item_id FROM member JOIN checkout USING (member_id) ORDER BY 1, 3
SELECT count(*), count(city), count(DISTINCT city), count(DISTINCT name) FROM member
SELECT city, count(*) AS n FROM member GROUP BY city ORDER BY city
SELECT store_id, COUNT(*) AS recorded_days, COUNT(coupon_code) AS coupon_days, SUM(units) AS total_units FROM daily_sales WHERE units > 0 GROUP BY store_id HAVING COUNT(*) >= 2 ORDER BY store_id
SELECT store_id, avg(units), avg(coalesce(units,0)), coalesce(avg(units),0), max(units), min(sale_date) FROM daily_sales GROUP BY store_id ORDER BY store_id
SELECT store_id, count(*) FILTER (WHERE coupon_code IS NOT NULL) AS c, sum(units) FILTER (WHERE units >= 5) AS big FROM daily_sales GROUP BY store_id ORDER BY 1
SELECT store_id, units FROM daily_sales GROUP BY store_id
SELECT m.member_id, m.name, count(c.checkout_id) FROM member m LEFT JOIN checkout c ON c.member_id = m.member_id GROUP BY m.member_id ORDER BY m.member_id
SELECT name, count(*) FROM member GROUP BY name HAVING count(*) > 1
SELECT count(*) FROM member WHERE count(*) > 1
SELECT category, count(*) FROM item GROUP BY 1 ORDER BY 1 NULLS FIRST
WITH store_summary AS (SELECT store_id, SUM(units) AS total_units FROM daily_sales GROUP BY store_id) SELECT * FROM store_summary WHERE total_units >= 10 ORDER BY store_id
SELECT store_id, sale_date, units, SUM(units) OVER (PARTITION BY store_id ORDER BY sale_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_units FROM daily_sales ORDER BY store_id, sale_date
SELECT store_id, sale_date, AVG(units) OVER (PARTITION BY store_id ORDER BY sale_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS a FROM daily_sales ORDER BY store_id, sale_date
SELECT store_id, sale_date, SUM(units) OVER (PARTITION BY store_id ORDER BY sale_date RANGE BETWEEN INTERVAL '2 days' PRECEDING AND CURRENT ROW) AS r FROM daily_sales ORDER BY 1, 2
SELECT store_id, sale_date, SUM(units) OVER (ORDER BY sale_date DESC RANGE BETWEEN INTERVAL '1 day' PRECEDING AND INTERVAL '1 day' FOLLOWING) AS r FROM daily_sales ORDER BY 1, 2
SELECT store_id, sale_date, LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date) AS prev, units - LAG(units) OVER (PARTITION BY store_id ORDER BY sale_date) AS change FROM daily_sales ORDER BY 1, 2
SELECT store_id, sale_date, LEAD(units, 2, -1) OVER (PARTITION BY store_id ORDER BY sale_date) FROM daily_sales ORDER BY 1, 2
SELECT store_id, units, ROW_NUMBER() OVER (ORDER BY units DESC, store_id, sale_date) rn, RANK() OVER (ORDER BY units DESC) rk, DENSE_RANK() OVER (ORDER BY units DESC) dr, NTILE(4) OVER (ORDER BY units DESC, store_id, sale_date) nt FROM daily_sales ORDER BY rn
SELECT store_id, units, SUM(units) OVER (ORDER BY units) AS def_frame FROM daily_sales ORDER BY units, store_id
SELECT store_id, sale_date, units, SUM(units) OVER (PARTITION BY store_id) AS tot, units * 100 / SUM(units) OVER (PARTITION BY store_id) AS pct FROM daily_sales ORDER BY 1, 2
SELECT store_id, sale_date, LAST_VALUE(units) OVER (PARTITION BY store_id ORDER BY sale_date) lv, FIRST_VALUE(units) OVER (PARTITION BY store_id ORDER BY sale_date) fv FROM daily_sales ORDER BY 1,2
WITH r AS (SELECT store_id, sale_date, units, RANK() OVER (PARTITION BY store_id ORDER BY units DESC) AS rk FROM daily_sales) SELECT store_id, sale_date, units FROM r WHERE rk = 1 ORDER BY store_id, sale_date
SELECT store_id, sale_date FROM daily_sales WHERE RANK() OVER (ORDER BY units) = 1
SELECT store_id, SUM(units), RANK() OVER (ORDER BY SUM(units) DESC) FROM daily_sales GROUP BY store_id ORDER BY 3, 1
SELECT 7/2, 7.0/2, 7 % 3, -7/2, round(2.345, 2), round(2.5), 1 + 2 * 3
SELECT member_id FROM member UNION SELECT member_id FROM checkout ORDER BY 1
SELECT member_id FROM member EXCEPT SELECT member_id FROM checkout ORDER BY member_id
SELECT member_id FROM checkout EXCEPT SELECT member_id FROM member
SELECT member_id FROM member INTERSECT SELECT member_id FROM checkout ORDER BY 1
SELECT member_id FROM checkout UNION ALL SELECT member_id FROM member ORDER BY 1
SELECT name FROM member UNION SELECT member_id FROM member
SELECT name FROM member WHERE member_id IN (SELECT member_id FROM checkout WHERE returned_on IS NULL) ORDER BY name
SELECT name FROM member m WHERE NOT EXISTS (SELECT 1 FROM checkout c WHERE c.member_id = m.member_id)
SELECT name, (SELECT count(*) FROM checkout c WHERE c.member_id = m.member_id) AS n FROM member m ORDER BY n DESC, name
SELECT name FROM member WHERE member_id NOT IN (SELECT item_id FROM checkout)
SELECT label, CASE WHEN category IS NULL THEN 'none' ELSE lower(category) END AS cat FROM item ORDER BY label
SELECT name FROM member WHERE name LIKE 'A%' OR name LIKE '_e%' ORDER BY 1
SELECT member_id FROM member WHERE member_id BETWEEN 2 AND 4 AND city IN ('Butte', 'Helena', NULL)
SELECT member_id FROM member WHERE city NOT IN ('Butte', NULL)
SELECT name FROM member LIMIT 2 OFFSET 1
SELECT name AS n FROM member ORDER BY n DESC LIMIT 3
SELECT checkout_id, returned_on - checked_out_on AS days FROM checkout WHERE returned_on IS NOT NULL ORDER BY 1
SELECT checked_out_on + 7 AS due FROM checkout ORDER BY 1 LIMIT 2
SELECT member_id FROM member, checkout
SELECT nope FROM member
SELECT m.name FROM member
SELECT name FROM member m WHERE member.city = 'Butte'
SELECT DISTINCT name FROM member ORDER BY city
SELECT name || ' (' || coalesce(city, '?') || ')' AS who FROM member ORDER BY member_id
SELECT count(*) FROM checkout c JOIN item i ON c.item_id = i.item_id WHERE i.category = 'Tech' AND c.returned_on IS NULL
SELECT i.category, count(DISTINCT c.member_id) FROM item i JOIN checkout c ON c.item_id = i.item_id GROUP BY i.category ORDER BY 1
SELECT sum(units), avg(units) FROM daily_sales WHERE units > 100
SELECT store_id FROM daily_sales GROUP BY store_id HAVING sum(units) > 10
SELECT extract(month from sale_date) AS m, date_trunc('month', sale_date)::date AS mm FROM daily_sales LIMIT 1
SELECT store_id, string_agg(coupon_code, ',' ORDER BY coupon_code) FROM daily_sales GROUP BY store_id ORDER BY 1
SELECT lower(name), count(*) FROM member GROUP BY lower(name) ORDER BY 1
SELECT city, name FROM member GROUP BY city
`.trim().split('\n');
const DML = [
  `DELETE FROM member WHERE member_id = 1; SELECT count(*) FROM checkout`,
  `DELETE FROM item WHERE item_id = 7`,
  `DELETE FROM item WHERE item_id = 10`,
  `UPDATE member SET member_id = 9 WHERE member_id = 3; SELECT member_id FROM member ORDER BY 1`,
  `UPDATE member SET member_id = 9 WHERE member_id = 2`,
  `INSERT INTO checkout (member_id, item_id, checked_out_on) VALUES (3, 99, '2026-11-01')`,
  `INSERT INTO checkout (member_id, item_id, checked_out_on) VALUES (3, NULL, '2026-11-01'); SELECT checkout_id, item_id FROM checkout WHERE member_id = 3`,
  `INSERT INTO checkout (checkout_id, member_id, checked_out_on) VALUES (50, 3, '2026-11-01')`,
  `INSERT INTO member VALUES (6, 'Eve', 'Butte'), (6, 'Fay', 'Butte')`,
  `INSERT INTO member (member_id, city) VALUES (7, 'Butte')`,
  `ALTER TABLE member ADD COLUMN email text; SELECT count(email) FROM member`,
  `ALTER TABLE member ADD COLUMN joined date NOT NULL`,
  `ALTER TABLE member ADD COLUMN active boolean NOT NULL DEFAULT true; SELECT count(*) FROM member WHERE active`,
  `ALTER TABLE member ADD CONSTRAINT one_city UNIQUE (city)`,
  `ALTER TABLE member DROP COLUMN city; SELECT * FROM member ORDER BY 1`,
  `CREATE TABLE request (request_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, member_id integer NOT NULL REFERENCES member(member_id) ON DELETE RESTRICT, quantity integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 4)); INSERT INTO request (member_id) VALUES (1); INSERT INTO request (member_id, quantity) VALUES (2, NULL)`,
  `CREATE TABLE request (request_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, member_id integer NOT NULL REFERENCES member(member_id) ON DELETE RESTRICT, quantity integer DEFAULT 1 CHECK (quantity BETWEEN 1 AND 4)); INSERT INTO request (member_id, quantity) VALUES (2, NULL); INSERT INTO request (member_id, quantity) VALUES (2, 5)`,
  `CREATE TABLE request (request_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, member_id integer REFERENCES member ON DELETE RESTRICT, quantity integer); INSERT INTO request (member_id) VALUES (2); DELETE FROM member WHERE member_id = 2`,
  `CREATE TABLE t (a integer, b text UNIQUE, c numeric(5,2) CHECK (c >= 0), d varchar(3), CHECK (btrim(b) <> '')); INSERT INTO t VALUES (1, NULL, 1.005, 'ab'), (2, NULL, 2, 'abc'); INSERT INTO t VALUES (3, ' ', 1, 'a'); INSERT INTO t VALUES (3, 'x', 1234.5, 'a'); INSERT INTO t VALUES (3, 'x', -1, 'a'); INSERT INTO t VALUES (3, 'x', 1, 'abcd'); INSERT INTO t VALUES ('z', 'y', 1, 'a'); INSERT INTO t VALUES (2.6, 'y', 999.999, 'a'); SELECT * FROM t ORDER BY a`,
  `CREATE TABLE enrollment (student_id integer, section_id integer, grade text, PRIMARY KEY (student_id, section_id)); INSERT INTO enrollment VALUES (1, 1, 'A'), (1, 2, NULL), (2, 1, 'B'); INSERT INTO enrollment VALUES (1, 1, 'C'); INSERT INTO enrollment VALUES (NULL, 3, 'C')`,
  `CREATE TABLE s (id integer PRIMARY KEY, status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')), starts_at timestamptz, ends_at timestamptz, CHECK (ends_at > starts_at)); INSERT INTO s (id) VALUES (1); INSERT INTO s VALUES (2, 'pending'); INSERT INTO s VALUES (3, DEFAULT, '2026-01-02 10:00', '2026-01-02 09:00'); INSERT INTO s VALUES (4, NULL); INSERT INTO s (id, starts_at) VALUES (5, '2026-01-01'); SELECT id, status FROM s ORDER BY id`,
  `CREATE TABLE p (id integer PRIMARY KEY); CREATE TABLE k (id integer PRIMARY KEY, p_id integer REFERENCES p ON DELETE SET NULL); INSERT INTO p VALUES (1),(2); INSERT INTO k VALUES (10,1),(11,1),(12,2); DELETE FROM p WHERE id = 1; SELECT * FROM k ORDER BY id`,
  `CREATE VIEW store_totals AS SELECT store_id, SUM(units) AS total_units FROM daily_sales GROUP BY store_id; INSERT INTO daily_sales VALUES (3, '2026-03-09', 10, NULL); SELECT * FROM store_totals ORDER BY 1`,
  `CREATE TABLE x (a integer REFERENCES nothing(a))`,
  `CREATE TABLE x (a integer REFERENCES member(name))`,
  `UPDATE checkout SET returned_on = '2026-10-22' WHERE checkout_id = 2; SELECT checkout_id FROM checkout WHERE returned_on IS NULL ORDER BY 1`,
  `UPDATE daily_sales SET units = units + 1 WHERE store_id = 2; SELECT sum(units) FROM daily_sales`,
  `DELETE FROM checkout WHERE returned_on IS NULL; DELETE FROM item WHERE item_id = 8; SELECT count(*) FROM item`,
  `INSERT INTO member (member_id, name) VALUES (8, 'Gus') RETURNING member_id, city`,
  `CREATE TABLE b (id integer PRIMARY KEY, x integer CHECK (x > 0) CHECK (x < 10), y integer, CHECK (y > x)); INSERT INTO b VALUES (1, 0, 5); INSERT INTO b VALUES (2, 11, 50); INSERT INTO b VALUES (3, 5, 1); INSERT INTO b VALUES (4, NULL, 1)`,
];
const cases = [{ setup: LIB, stmts: Q }].concat(DML.map(s => ({ setup: LIB, stmts: s.split(/;\s*/).filter(Boolean) })));
const pg = runCases(cases);
let bad = 0, n = 0;
cases.forEach((c, ci) => {
  const E = SQL.Engine(); E.run(c.setup);
  c.stmts.forEach((s, si) => {
    n++;
    const r = E.run(s)[0]; const p = pg[ci][si];
    if (!p) { console.log('NO PG RESULT', s); bad++; return; }
    const tag = `[${ci}.${si}] ${s.slice(0, 110)}`;
    if (!r.ok || !p.ok) {
      if (r.ok !== p.ok) { bad++; console.log(`MISMATCH ${tag}\n   engine: ${r.ok ? 'ok' : r.error.message}\n   pg:     ${p.ok ? 'ok ' + JSON.stringify(p.rows).slice(0, 100) : p.error}`); }
      else if (r.error.message !== p.error) console.log(`msg diff ${tag}\n   engine: ${r.error.message}\n   pg:     ${p.error}`);
      return;
    }
    const res = r.result.kind === 'rows' ? r.result : (r.result.ret || null);
    if (!res) return;
    const d = compareRel(res, p, /order\s+by/i.test(s.replace(/over\s*\([^)]*\)/gi, '')) || /limit/i.test(s));
    if (d) { bad++; console.log(`MISMATCH ${tag}\n   ${d}`); }
  });
});
console.log(`${n} statements, ${bad} mismatches`);
