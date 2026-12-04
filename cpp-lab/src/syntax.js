/* =====================================================================
   SYNTAX REFERENCE: C++ next to Python, with short descriptions and
   one runnable example per section (each example is compiled and run
   by test/gxx_verify.js, so its stated output is real)
   ===================================================================== */
/* rows: [C++, Python ('' = no direct equivalent), description]
   ex:   { cpp: body of main (or a full program if full: true), py, out, inc: extra headers } */
const SYNTAX = [
  {
    id: 'skeleton', title: 'Program skeleton', intro: 'Every C++ program starts in <code>main</code>. Code is compiled first, then run.',
    rows: [
      ['#include <iostream>', 'import ...', 'Paste in a header so its names are declared (here: std::cout). Done by the preprocessor before compiling.'],
      ['int main() { ... }', 'if __name__ == "__main__":', 'The entry point. Returns an int: 0 means success.'],
      ['return 0;', 'sys.exit(0)', 'End main with an exit status. Falling off the end of main also returns 0.'],
      ['std::cout << "hi\\n";', 'print("hi")', 'Print. std:: means "from the standard library namespace".'],
      ['g++ -std=c++20 -Wall main.cpp -o main', 'python3 main.py', 'Build an executable from source (then run it with ./main).'],
    ],
    ex: { full: true, cpp: `#include <iostream>\n\nint main() {\n    std::cout << "Hello, world!\\n";\n    return 0;\n}`, py: `def main():\n    print("Hello, world!")\n\nif __name__ == "__main__":\n    main()`, out: 'Hello, world!' },
  },
  {
    id: 'basics', title: 'Statements, blocks & comments', intro: 'Braces define blocks; indentation is only for humans. Every statement ends with a semicolon.',
    rows: [
      ['x = 5;', 'x = 5', 'Statements end with <code>;</code> (forgetting it is the most common compile error).'],
      ['{ ... }', '(indentation)', 'A block. Variables declared inside die at the closing brace.'],
      ['// comment', '# comment', 'Comment to the end of the line.'],
      ['/* comment */', '"""docstring"""', 'Block comment (can span lines).'],
      ['if (x > 0) y = 1;', 'if x > 0: y = 1', 'A single statement doesn\'t need braces, but always using them avoids bugs.'],
    ],
    ex: { cpp: `int x = 3;   // a comment\nif (x > 0) {\n    std::cout << "positive\\n";\n}\n/* block\n   comment */\nstd::cout << x << "\\n";`, py: `x = 3   # a comment\nif x > 0:\n    print("positive")\n\nprint(x)`, out: 'positive\n3' },
  },
  {
    id: 'vars', title: 'Variables & basic types', intro: 'A variable has a fixed type, declared before the name. It cannot change type later.',
    rows: [
      ['int n = 42;', 'n = 42', 'Whole number, 32 bits (about ±2.1 billion). Overflow is a bug, unlike Python ints.'],
      ['long long big = 10000000000LL;', 'big = 10_000_000_000', '64-bit whole number (about ±9.2×10¹⁸).'],
      ['double x = 3.14;', 'x = 3.14', 'Floating point (same as Python float).'],
      ['bool ok = true;', 'ok = True', 'Lowercase true/false. Prints as 1/0 with cout.'],
      ["char c = 'a';", "c = 'a'", "One character, single quotes. Really a small integer ('a' is 97)."],
      ['std::string s = "hi";', 's = "hi"', 'Text, double quotes. Needs <code>#include &lt;string&gt;</code>. Mutable.'],
      ['auto y = 2.5;', 'y = 2.5', 'Let the compiler deduce the type from the initializer (here double).'],
      ['const int MAX = 100;', 'MAX = 100  # by convention', 'Cannot be changed after initialization (enforced by the compiler).'],
      ['constexpr int K = 8 * 8;', '', 'A constant computed at compile time.'],
      ['int a = 1, b = 2;', 'a, b = 1, 2', 'Several variables of the same type in one declaration.'],
      ['int x;', '', 'Declared but NOT initialized: holds garbage. Always initialize.'],
      ['int n{2};', '', 'Brace initialization: like = but rejects narrowing (int n{2.5}; is an error).'],
    ],
    ex: { cpp: `int n = 7;\ndouble x = 2.5;\nbool ok = n > 5;\nchar c = 'A';\nstd::string s = "C++";\nauto total = n * x;     // double\nconst int LIMIT = 10;\nstd::cout << n << " " << x << " " << ok << " " << c << " " << s << " " << total << " " << LIMIT << "\\n";`, py: `n = 7\nx = 2.5\nok = n > 5\nc = 'A'\ns = "C++"\ntotal = n * x\nLIMIT = 10\nprint(n, x, ok, c, s, total, LIMIT)   # 7 2.5 True A C++ 17.5 10`, out: '7 2.5 1 A C++ 17.5 10' },
  },
  {
    id: 'ops', title: 'Operators', intro: 'Mostly the same symbols as Python, with a few important differences in division and logic.',
    rows: [
      ['a + b   a - b   a * b', 'a + b   a - b   a * b', 'Arithmetic.'],
      ['a / b', 'a // b (if both int)', 'With two ints this is INTEGER division, truncating toward zero: 7 / 2 == 3, -7 / 2 == -3.'],
      ['a / 2.0', 'a / 2', 'Make one side a double to get true division.'],
      ['a % b', 'a % b', 'Remainder. Sign follows the left side: -7 % 2 == -1 (Python gives 1).'],
      ['std::pow(a, b)', 'a ** b', 'Power, from &lt;cmath&gt;; returns double. <code>a ^ b</code> is XOR, not power!'],
      ['x += 1;   x++;   ++x;', 'x += 1', 'Increment. x++ and ++x both add 1 (they differ only in the value the expression gives).'],
      ['x--;   x -= 2;   x *= 3;', 'x -= 1; x -= 2; x *= 3', 'Compound assignment.'],
      ['==  !=  <  <=  >  >=', '==  !=  <  <=  >  >=', 'Comparison. Chains like 0 < x < 10 do NOT work (write 0 < x && x < 10).'],
      ['&&   ||   !', 'and   or   not', 'Logical operators (short-circuit, like Python).'],
      ['cond ? a : b', 'a if cond else b', 'Conditional (ternary) expression.'],
      ['&   |   ^   ~   <<   >>', '&   |   ^   ~   <<   >>', 'Bitwise operators (same as Python on non-negative ints).'],
      ['s1 == s2', 's1 == s2', 'Compares std::string contents (fine). Comparing two C-style "literals" with == compares addresses.'],
    ],
    ex: { inc: ['cmath'], cpp: `int a = 7, b = 2;\nstd::cout << a / b << " " << a % b << " " << a / 2.0 << "\\n";\nstd::cout << -a / b << " " << -a % b << "\\n";\nstd::cout << std::pow(a, 2) << " " << (a ^ 2) << "\\n";\nint x = 5;\nx++;\nx *= 2;\nstd::cout << x << " " << (x > 10 && x < 20) << " " << (x % 2 == 0 ? "even" : "odd") << "\\n";`, py: `a, b = 7, 2\nprint(a // b, a % b, a / 2)       # 3 1 3.5\nprint(-a // b, -a % b)             # -4 1   (C++: -3 -1)\nprint(a ** 2, a ^ 2)               # 49 5\nx = 5\nx += 1\nx *= 2\nprint(x, 10 < x < 20, "even" if x % 2 == 0 else "odd")`, out: '3 1 3.5\n-3 -1\n49 5\n12 1 even' },
  },
  {
    id: 'io', title: 'Input & output', intro: '<code>&lt;&lt;</code> sends values to an output stream; <code>&gt;&gt;</code> reads values from an input stream.',
    rows: [
      ['std::cout << x << " " << y << "\\n";', 'print(x, y)', 'Print several values. Spaces and newlines are NOT added for you.'],
      ['std::cout << x << std::endl;', 'print(x, flush=True)', 'endl = newline + flush. Prefer "\\n" (faster).'],
      ['std::cerr << "error\\n";', 'print("error", file=sys.stderr)', 'Print to standard error.'],
      ['std::cin >> n;', 'n = int(input())', 'Read one whitespace-separated value into n (type comes from n).'],
      ['std::cin >> a >> b;', 'a, b = map(int, input().split())', 'Read two values.'],
      ['std::getline(std::cin, line);', 'line = input()', 'Read a whole line (including spaces) into a std::string.'],
      ['while (std::cin >> x) { ... }', 'for x in sys.stdin.read().split(): ...', 'Read until end of input.'],
      ['std::cout << std::fixed << std::setprecision(2) << x;', 'print(f"{x:.2f}")', 'Fixed decimals; needs &lt;iomanip&gt;.'],
      ['std::cout << std::boolalpha << ok;', 'print(ok)', 'Print bools as true/false instead of 1/0.'],
    ],
    ex: { inc: ['iomanip'], cpp: `double price = 3.14159;\nint qty = 3;\nbool paid = false;\nstd::cout << "qty=" << qty << " price=" << price << "\\n";\nstd::cout << std::fixed << std::setprecision(2) << price * qty << "\\n";\nstd::cout << paid << " " << std::boolalpha << paid << "\\n";`, py: `price = 3.14159\nqty = 3\npaid = False\nprint(f"qty={qty} price={price}")\nprint(f"{price * qty:.2f}")\nprint(int(paid), paid)`, out: 'qty=3 price=3.14159\n9.42\n0 false' },
  },
  {
    id: 'if', title: 'Conditionals', intro: 'The condition goes in parentheses; the body goes in braces.',
    rows: [
      ['if (x > 0) { ... }', 'if x > 0:', 'Parentheses around the condition are required.'],
      ['else if (x == 0) { ... }', 'elif x == 0:', 'Two words in C++.'],
      ['else { ... }', 'else:', ''],
      ['if (s.empty()) { ... }', 'if not s:', 'Check for an empty string or vector.'],
      ['if (int r = f(); r > 0) { ... }', 'if (r := f()) > 0:', 'Declare a variable scoped to the if (C++17).'],
      ['switch (n) { case 1: ...; break; default: ...; }', 'match n: case 1: ... case _: ...', 'Jump to a matching integer/char label. Without break, execution falls through to the next case.'],
    ],
    ex: { cpp: `int temp = 17;\nif (temp > 25) {\n    std::cout << "hot\\n";\n} else if (temp > 15) {\n    std::cout << "mild\\n";\n} else {\n    std::cout << "cold\\n";\n}\nchar grade = 'B';\nswitch (grade) {\n    case 'A': std::cout << "great\\n"; break;\n    case 'B':\n    case 'C': std::cout << "ok\\n"; break;\n    default:  std::cout << "?\\n";\n}`, py: `temp = 17\nif temp > 25:\n    print("hot")\nelif temp > 15:\n    print("mild")\nelse:\n    print("cold")\ngrade = 'B'\nmatch grade:\n    case 'A': print("great")\n    case 'B' | 'C': print("ok")\n    case _: print("?")`, out: 'mild\nok' },
  },
  {
    id: 'loops', title: 'Loops', intro: 'The classic for loop has three parts: <code>for (start; keep-going condition; step)</code>.',
    rows: [
      ['for (int i = 0; i < n; i++) { ... }', 'for i in range(n):', 'Counting loop.'],
      ['for (int i = a; i < b; i += 2)', 'for i in range(a, b, 2):', 'Start, stop (exclusive), step.'],
      ['for (int i = n - 1; i >= 0; i--)', 'for i in range(n - 1, -1, -1):', 'Counting down.'],
      ['for (int x : v) { ... }', 'for x in v:', 'Range-based for: each element (x is a copy).'],
      ['for (auto& x : v) x *= 2;', 'v = [x * 2 for x in v]', 'auto& gives a reference, so you can modify the elements.'],
      ['for (const auto& s : words)', 'for s in words:', 'Read-only reference: no copy, no modification (use for strings, objects).'],
      ['for (size_t i = 0; i < v.size(); i++)', 'for i, x in enumerate(v):', 'Index and element (x is v[i]).'],
      ['while (x > 0) { ... }', 'while x > 0:', ''],
      ['do { ... } while (x > 0);', '', 'Body runs at least once, then the condition is checked.'],
      ['break;   continue;', 'break   continue', 'Same meaning as in Python. (No loop-else in C++.)'],
    ],
    ex: { cpp: `std::vector<int> v = {3, 1, 4, 1, 5};\nfor (int i = 0; i < 3; i++) std::cout << i << " ";\nstd::cout << "\\n";\nfor (int x : v) std::cout << x << " ";\nstd::cout << "\\n";\nfor (auto& x : v) x *= 10;\nfor (size_t i = 0; i < v.size(); i++) std::cout << i << ":" << v[i] << " ";\nstd::cout << "\\n";\nint n = 3;\nwhile (n > 0) { std::cout << n-- << " "; }\nstd::cout << "\\n";`, py: `v = [3, 1, 4, 1, 5]\nfor i in range(3): print(i, end=" ")\nprint()\nfor x in v: print(x, end=" ")\nprint()\nv = [x * 10 for x in v]\nfor i, x in enumerate(v): print(f"{i}:{x}", end=" ")\nprint()\nn = 3\nwhile n > 0:\n    print(n, end=" "); n -= 1`, out: '0 1 2\n3 1 4 1 5\n0:30 1:10 2:40 3:10 4:50\n3 2 1' },
  },
  {
    id: 'funcs', title: 'Functions', intro: 'The return type comes first; every parameter has a type. A function must be declared above where it is called.',
    rows: [
      ['int add(int a, int b) { return a + b; }', 'def add(a, b): return a + b', 'Return type, name, typed parameters.'],
      ['void greet() { ... }', 'def greet(): ...', 'void = returns nothing.'],
      ['int add(int a, int b);', '', 'A declaration (prototype): lets you call add before its body appears.'],
      ['double area(double w, double h = 1.0)', 'def area(w, h=1.0):', 'Default argument (must be at the end; no keyword arguments in C++).'],
      ['void bump(int& x) { x++; }', '', 'Pass by reference: changes the caller\'s variable.'],
      ['void show(const std::string& s)', 'def show(s):', 'Pass a big object by const reference: no copy, read-only.'],
      ['int f(int);   double f(double);', '', 'Overloading: same name, different parameter types.'],
      ['std::pair<int, int> minmax(...)', 'return lo, hi', 'Return two values (or return a struct).'],
      ['auto [lo, hi] = minmax(v);', 'lo, hi = minmax(v)', 'Structured binding: unpack a pair/tuple/struct (C++17).'],
      ['auto twice = [](int x) { return 2 * x; };', 'twice = lambda x: 2 * x', 'Lambda (anonymous function). See the Lambdas section.'],
    ],
    ex: { full: true, cpp: `#include <iostream>\n#include <string>\n#include <utility>\n\nint add(int a, int b) { return a + b; }\nvoid bump(int& x) { x++; }\ndouble area(double w, double h = 1.0) { return w * h; }\nstd::pair<int, int> divmod(int a, int b) { return {a / b, a % b}; }\n\nint main() {\n    int n = 5;\n    bump(n);\n    auto [q, r] = divmod(17, 5);\n    std::cout << add(2, 3) << " " << n << " " << area(4) << " " << area(4, 2.5) << "\\n";\n    std::cout << q << " " << r << "\\n";\n}`, py: `def add(a, b): return a + b\ndef area(w, h=1.0): return w * h\n\nn = 5\nn += 1                 # no "bump" for ints in Python\nq, r = divmod(17, 5)\nprint(add(2, 3), n, area(4), area(4, 2.5))\nprint(q, r)`, out: '5 6 4 10\n3 2' },
  },
  {
    id: 'strings', title: 'Strings', intro: '<code>std::string</code> (from &lt;string&gt;) is a mutable sequence of chars.',
    rows: [
      ['s.size()   s.length()', 'len(s)', 'Number of characters.'],
      ['s[i]', 's[i]', 'A char (not a 1-char string). No negative indices, no bounds check.'],
      ['s.back()', 's[-1]', 'Last character.'],
      ['s + t   s += t   s += \'!\'', 's + t   s += t', 'Concatenate. At least one side must be a std::string ("a" + "b" is an error).'],
      ['s.substr(pos, len)', 's[pos:pos+len]', 'Second argument is a LENGTH, not an end index.'],
      ['s.find("ab")', 's.find("ab")', 'Index of the first match, or std::string::npos (not -1) if absent.'],
      ['s.empty()', 'not s', 'True if the string has no characters.'],
      ['std::to_string(42)', 'str(42)', 'Number to string.'],
      ['std::stoi("42")   std::stod("2.5")', 'int("42")   float("2.5")', 'String to number (throws on bad input).'],
      ['std::string(3, \'x\')', "'x' * 3", 'Repeat a character.'],
      ['for (char c : s)', 'for c in s:', 'Loop over characters.'],
      ['std::toupper(c)   std::isdigit(c)', 'c.upper()   c.isdigit()', 'Character functions from &lt;cctype&gt; (work on one char).'],
      ['s.starts_with("ab")   s.ends_with("z")', 's.startswith("ab")', 'C++20.'],
    ],
    ex: { cpp: `std::string s = "hello";\ns[0] = 'H';\ns += " world";\nstd::cout << s << " " << s.size() << "\\n";\nstd::cout << s.substr(6, 3) << " " << s.find("world") << " " << s.back() << "\\n";\nint n = std::stoi("41") + 1;\nstd::string t = "n=" + std::to_string(n);\nstd::cout << t << " " << (s.find("xyz") == std::string::npos) << "\\n";`, py: `s = "hello"\ns = "H" + s[1:]          # Python strings are immutable\ns += " world"\nprint(s, len(s))\nprint(s[6:9], s.find("world"), s[-1])\nn = int("41") + 1\nt = "n=" + str(n)\nprint(t, s.find("xyz") == -1)`, out: 'Hello world 11\nwor 6 d\nn=42 1' },
  },
  {
    id: 'containers', title: 'Containers (list, dict, set)', intro: 'Containers hold one element type, written in angle brackets: <code>std::vector&lt;int&gt;</code>. Each needs its own #include.',
    rows: [
      ['std::vector<int> v = {1, 2, 3};', 'v = [1, 2, 3]', 'Growable array (&lt;vector&gt;): Python\'s list.'],
      ['v.push_back(4);   v.pop_back();', 'v.append(4)   v.pop()', 'pop_back returns nothing; read v.back() first if you need it.'],
      ['v.size()   v.empty()   v.back()', 'len(v)   not v   v[-1]', ''],
      ['v.insert(v.begin() + i, x);', 'v.insert(i, x)', 'Insert at position (positions are iterators).'],
      ['v.erase(v.begin() + i);', 'del v[i]', 'Remove at position.'],
      ['std::vector<int> v(5, 0);', 'v = [0] * 5', 'Five zeros (parentheses!). v{5, 0} would be the two elements 5 and 0.'],
      ['std::vector<std::vector<int>> g(3, std::vector<int>(4));', 'g = [[0] * 4 for _ in range(3)]', '2D grid, 3 rows × 4 columns.'],
      ['std::map<std::string, int> m;', 'm = {}  (kept sorted by key)', 'Ordered dictionary (&lt;map&gt;); iterates in key order.'],
      ['std::unordered_map<std::string, int> m;', 'm = {}', 'Hash dictionary (&lt;unordered_map&gt;): like dict, order unspecified.'],
      ['m["apple"] = 3;   m["apple"]++;', 'm["apple"] = 3', 'Insert or update. Reading m[k] INSERTS k (with 0) if missing!'],
      ['m.contains(k)   m.count(k)', 'k in m', 'Membership test that does not insert (contains is C++20).'],
      ['for (const auto& [k, val] : m)', 'for k, val in m.items():', 'Loop over key/value pairs.'],
      ['m.erase(k);', 'del m[k]', ''],
      ['std::set<int> s = {3, 1};   s.insert(2);', 's = {3, 1}; s.add(2)', 'Sorted set (&lt;set&gt;); std::unordered_set is the hash version.'],
      ['std::pair<int, std::string> p = {1, "a"};   p.first   p.second', 'p = (1, "a"); p[0]; p[1]', 'A pair of two values (&lt;utility&gt;); std::tuple for more.'],
      ['std::array<int, 3> a = {1, 2, 3};', '', 'Fixed-size array that knows its size (&lt;array&gt;).'],
    ],
    ex: { inc: ['map', 'set'], cpp: `std::vector<int> v = {5, 3};\nv.push_back(8);\nv.insert(v.begin(), 1);\nfor (int x : v) std::cout << x << " ";\nstd::cout << "size " << v.size() << "\\n";\nstd::map<std::string, int> count;\nfor (std::string w : {"b", "a", "b"}) count[w]++;\nfor (const auto& [word, c] : count) std::cout << word << "=" << c << " ";\nstd::cout << count.contains("z") << " " << count.size() << "\\n";\nstd::set<int> s = {3, 1, 3, 2};\nfor (int x : s) std::cout << x << " ";\nstd::cout << "\\n";`, py: `v = [5, 3]\nv.append(8)\nv.insert(0, 1)\nprint(*v, "size", len(v))\ncount = {}\nfor w in ["b", "a", "b"]: count[w] = count.get(w, 0) + 1\nfor word, c in sorted(count.items()): print(f"{word}={c}", end=" ")\nprint("z" in count, len(count))\ns = {3, 1, 3, 2}\nprint(*sorted(s))`, out: '1 5 3 8 size 4\na=1 b=2 0 2\n1 2 3' },
  },
  {
    id: 'ptrs', title: 'References & pointers', intro: 'Python names always refer to shared objects. In C++ you ask for sharing explicitly with <code>&amp;</code> (reference) or <code>*</code> (pointer).',
    rows: [
      ['int& r = x;', '', 'r is another name for x (a reference). Must be initialized; can never be re-pointed.'],
      ['int* p = &x;', '', 'p holds the address of x (a pointer). &x means "address of x".'],
      ['*p = 5;', '', 'Dereference: the int p points to.'],
      ['p->name', 'obj.name', 'Member access through a pointer (same as (*p).name). Use . on objects and references.'],
      ['int* p = nullptr;', 'p = None', 'A pointer to nothing. Dereferencing it crashes (undefined behavior).'],
      ['auto b = a;   (vector)', 'b = a.copy()', 'Plain assignment COPIES in C++.'],
      ['auto& b = a;', 'b = a', 'A reference gives Python-like sharing.'],
      ['int* p = new int(5);   delete p;', '', 'Manual heap allocation. Prefer containers and smart pointers.'],
      ['auto p = std::make_unique<int>(5);', '', 'Owning pointer that deletes automatically (&lt;memory&gt;).'],
    ],
    ex: { cpp: `int x = 10;\nint& r = x;      // r is x\nint* p = &x;     // p points to x\nr += 1;\n*p *= 2;\nstd::cout << x << " " << r << " " << *p << " " << (p == &x) << "\\n";\nstd::vector<int> a = {1, 2};\nauto copy = a;\nauto& alias = a;\ncopy.push_back(3);\nalias.push_back(4);\nstd::cout << a.size() << " " << copy.size() << "\\n";`, py: `x = 10\nx += 1\nx *= 2              # no references to ints in Python\nprint(x)\na = [1, 2]\ncopy = a.copy()\nalias = a\ncopy.append(3)\nalias.append(4)\nprint(len(a), len(copy))   # 3 3`, out: '22 22 22 1\n3 3' },
  },
  {
    id: 'classes', title: 'Structs & classes', intro: '<code>struct</code> and <code>class</code> are the same thing except that struct members are public by default. Members are declared with types; there is no <code>self</code> parameter.',
    rows: [
      ['struct Point { int x; int y; };', '@dataclass class Point: x: int; y: int', 'A plain bundle of data. Note the semicolon after the closing brace.'],
      ['Point p{1, 2};   p.x', 'p = Point(1, 2); p.x', 'Create and access members.'],
      ['class Account { ... };', 'class Account: ...', 'Members are private by default in a class.'],
      ['public:   private:', '(convention: _name)', 'Access labels: everything after them has that access.'],
      ['Account(int b) : balance(b) {}', 'def __init__(self, b): self.balance = b', 'Constructor with a member initializer list.'],
      ['void deposit(int amt) { balance += amt; }', 'def deposit(self, amt): self.balance += amt', 'Method. Members are used directly (this-> is optional).'],
      ['int get() const { return balance; }', 'def get(self): return self.balance', 'const method: promises not to modify the object.'],
      ['~Account() { ... }', 'def __del__(self): ...', 'Destructor: runs automatically when the object dies (end of scope).'],
      ['static int count;', 'count = 0  (class attribute)', 'One variable shared by all objects.'],
      ['class Dog : public Animal { ... };', 'class Dog(Animal):', 'Inheritance. Overridable methods must be marked virtual in the base.'],
      ['bool operator<(const Point& o) const', 'def __lt__(self, o):', 'Operator overloading.'],
    ],
    ex: { full: true, cpp: `#include <iostream>\n#include <string>\n\nstruct Point {\n    int x;\n    int y;\n};\n\nclass Account {\npublic:\n    Account(std::string owner, int balance) : owner_(owner), balance_(balance) {}\n    void deposit(int amount) { balance_ += amount; }\n    int balance() const { return balance_; }\n    std::string owner() const { return owner_; }\nprivate:\n    std::string owner_;\n    int balance_;\n};\n\nint main() {\n    Point p{3, 4};\n    Account acc("Ada", 100);\n    acc.deposit(25);\n    std::cout << p.x + p.y << " " << acc.owner() << " " << acc.balance() << "\\n";\n}`, py: `from dataclasses import dataclass\n\n@dataclass\nclass Point:\n    x: int\n    y: int\n\nclass Account:\n    def __init__(self, owner, balance):\n        self._owner = owner\n        self._balance = balance\n    def deposit(self, amount): self._balance += amount\n    def balance(self): return self._balance\n    def owner(self): return self._owner\n\np = Point(3, 4)\nacc = Account("Ada", 100)\nacc.deposit(25)\nprint(p.x + p.y, acc.owner(), acc.balance())`, out: '7 Ada 125' },
  },
  {
    id: 'lambdas', title: 'Lambdas', intro: 'A lambda is an unnamed function you can store or pass. The square brackets say which outside variables it can use (captures).',
    rows: [
      ['[](int x) { return x * x; }', 'lambda x: x * x', 'No captures.'],
      ['[k](int x) { return x * k; }', 'lambda x: x * k', 'Captures k by value (a copy, taken when the lambda is created).'],
      ['[&total](int x) { total += x; }', '', 'Captures total by reference, so it can modify it.'],
      ['[=]   [&]', '', 'Capture everything used, by value / by reference.'],
      ['auto f = [](int a, int b) { return a + b; };   f(2, 3)', 'f = lambda a, b: a + b', 'Store in a variable with auto, call like a function.'],
      ['std::function<int(int)> g = f;', 'g: Callable[[int], int] = f', 'A variable that can hold any callable with that signature (&lt;functional&gt;).'],
    ],
    ex: { inc: ['algorithm'], cpp: `int k = 3;\nauto times_k = [k](int x) { return x * k; };\nint total = 0;\nauto add = [&total](int x) { total += x; };\nstd::vector<int> v = {4, 1, 3};\nfor (int x : v) add(times_k(x));\nstd::sort(v.begin(), v.end(), [](int a, int b) { return a > b; });\nstd::cout << total << " " << v[0] << v[1] << v[2] << "\\n";`, py: `k = 3\ntimes_k = lambda x: x * k\ntotal = 0\nv = [4, 1, 3]\nfor x in v: total += times_k(x)\nv.sort(key=lambda a: -a)\nprint(total, "".join(map(str, v)))`, out: '24 431' },
  },
  {
    id: 'algos', title: 'Common algorithms', intro: 'Most algorithms (in &lt;algorithm&gt; and &lt;numeric&gt;) take a range as two iterators: <code>v.begin(), v.end()</code>. C++20 also offers <code>std::ranges::sort(v)</code>.',
    rows: [
      ['std::sort(v.begin(), v.end());', 'v.sort()', 'Sort ascending, in place.'],
      ['std::sort(v.begin(), v.end(), std::greater<int>());', 'v.sort(reverse=True)', 'Sort descending.'],
      ['std::sort(v.begin(), v.end(), [](auto& a, auto& b) { return a.age < b.age; });', 'v.sort(key=lambda p: p.age)', 'Custom order: give a "less than" comparison (not a key function).'],
      ['std::reverse(v.begin(), v.end());', 'v.reverse()', ''],
      ['*std::max_element(v.begin(), v.end())', 'max(v)', 'Returns an iterator; * gets the value. Don\'t call it on an empty vector.'],
      ['std::max(a, b)   std::min(a, b)', 'max(a, b)   min(a, b)', 'Two values (both must be the same type).'],
      ['std::accumulate(v.begin(), v.end(), 0)', 'sum(v)', 'From &lt;numeric&gt;. The start value sets the type (use 0.0 for doubles).'],
      ['std::count(v.begin(), v.end(), x)', 'v.count(x)', ''],
      ['std::find(v.begin(), v.end(), x) != v.end()', 'x in v', 'find returns end() when not found.'],
      ['std::abs(x)', 'abs(x)', 'Absolute value (&lt;cstdlib&gt; / &lt;cmath&gt;).'],
      ['std::swap(a, b);', 'a, b = b, a', ''],
    ],
    ex: { inc: ['algorithm', 'numeric'], cpp: `std::vector<int> v = {5, 2, 9, 2, 7};\nstd::sort(v.begin(), v.end());\nfor (int x : v) std::cout << x << " ";\nstd::cout << "\\n";\nstd::cout << *std::max_element(v.begin(), v.end()) << " "\n          << std::accumulate(v.begin(), v.end(), 0) << " "\n          << std::count(v.begin(), v.end(), 2) << " "\n          << (std::find(v.begin(), v.end(), 7) != v.end()) << "\\n";`, py: `v = [5, 2, 9, 2, 7]\nv.sort()\nprint(*v)\nprint(max(v), sum(v), v.count(2), 7 in v)`, out: '2 2 5 7 9\n9 25 2 1' },
  },
  {
    id: 'except', title: 'Exceptions', intro: 'Same idea as Python. Catch by const reference; the standard exceptions are in &lt;stdexcept&gt;.',
    rows: [
      ['try { ... }', 'try:', ''],
      ['catch (const std::exception& e) { e.what(); }', 'except Exception as e: str(e)', 'Catch any standard exception; what() is the message.'],
      ['catch (const std::out_of_range& e)', 'except IndexError as e:', 'Catch one specific type (the most specific catch should come first).'],
      ['catch (...)', 'except:', 'Catch anything.'],
      ['throw std::runtime_error("bad");', 'raise RuntimeError("bad")', ''],
      ['throw std::invalid_argument("x < 0");', 'raise ValueError("x < 0")', ''],
      ['throw;', 'raise', 'Re-throw the current exception (inside a catch).'],
      ['(no finally)', 'finally:', 'C++ uses destructors (RAII) to clean up instead of finally.'],
    ],
    ex: { inc: ['stdexcept'], cpp: `std::vector<int> v = {1, 2, 3};\ntry {\n    std::cout << v.at(10) << "\\n";\n} catch (const std::out_of_range& e) {\n    std::cout << "out of range\\n";\n}\ntry {\n    throw std::invalid_argument("negative size");\n} catch (const std::exception& e) {\n    std::cout << "caught: " << e.what() << "\\n";\n}`, py: `v = [1, 2, 3]\ntry:\n    print(v[10])\nexcept IndexError:\n    print("out of range")\ntry:\n    raise ValueError("negative size")\nexcept Exception as e:\n    print("caught:", e)`, out: 'out of range\ncaught: negative size' },
  },
  {
    id: 'conv', title: 'Conversions & casts', intro: 'Many numeric conversions happen automatically (sometimes losing information). Make them explicit with <code>static_cast</code>.',
    rows: [
      ['static_cast<double>(n)', 'float(n)', 'Explicit numeric conversion.'],
      ['static_cast<int>(3.9)', 'int(3.9)', 'Truncates toward zero: 3 (same as Python int()).'],
      ['(int)x', 'int(x)', 'C-style cast: works, but static_cast is clearer and safer.'],
      ['std::lround(x)', 'round(x)', 'Round to nearest (&lt;cmath&gt;). Note: 2.5 → 3 in C++, 2 in Python (banker\'s rounding).'],
      ["char c = 'a' + 2;", "chr(ord('a') + 2)", 'chars are small integers.'],
      ["int d = c - '0';", 'int(c)', 'Digit character to its value.'],
      ['std::stoi(s)   std::to_string(n)', 'int(s)   str(n)', 'String ↔ number.'],
    ],
    ex: { inc: ['cmath'], cpp: `int total = 7, count = 2;\ndouble avg = static_cast<double>(total) / count;\nstd::cout << avg << " " << total / count << " " << static_cast<int>(-3.9) << "\\n";\nstd::cout << std::lround(2.5) << " " << char('a' + 2) << " " << ('7' - '0') + 1 << "\\n";`, py: `total, count = 7, 2\navg = total / count\nprint(avg, total // count, int(-3.9))\nprint(round(2.5), chr(ord('a') + 2), int('7') + 1)   # 2 c 8 (Python rounds half to even)`, out: '3.5 3 -3\n3 c 8' },
  },
  {
    id: 'org', title: 'Headers, namespaces & files', intro: 'Larger programs split into header files (.h, declarations) and source files (.cpp, definitions), compiled separately and linked.',
    rows: [
      ['#include <vector>', 'import ...', 'Standard library header: angle brackets.'],
      ['#include "geometry.h"', 'from geometry import ...', 'Your own header: quotes, searched next to the source file first.'],
      ['#pragma once', '', 'At the top of a header: include it only once per .cpp.'],
      ['std::vector', 'collections.deque', 'The std:: prefix names the namespace a name lives in.'],
      ['using namespace std;', 'from module import *', 'Brings every std name in. Convenient, but avoid in headers (name clashes).'],
      ['using std::cout;', 'from sys import stdout', 'Bring in just one name.'],
      ['namespace geo { double area(...); }', '(module)', 'Group your own names; use as geo::area(...).'],
      ['g++ main.cpp geometry.cpp -o app', '', 'Compile all .cpp files together (headers are never listed).'],
    ],
    ex: { full: true, cpp: `#include <iostream>\n\nnamespace geo {\n    double square(double s) { return s * s; }\n}\n\nusing std::cout;\n\nint main() {\n    cout << geo::square(1.5) << "\\n";\n}`, py: `# geo.py\ndef square(s): return s * s\n\n# main.py\nimport geo\nprint(geo.square(1.5))`, out: '2.25' },
  },
  {
    id: 'templates', title: 'Templates (generic code)', intro: 'A template is a function or class written once for any type. The compiler generates a version for each type you use it with. This is how vector&lt;int&gt; and vector&lt;std::string&gt; both exist.',
    rows: [
      ['template <typename T> T biggest(T a, T b)', 'def biggest(a, b):', 'Python is duck-typed at runtime; C++ checks each use at compile time.'],
      ['biggest(3, 7)   biggest<double>(2, 3.5)', 'biggest(3, 7)', 'T is usually deduced from the arguments; you can also give it.'],
      ['template <typename T> struct Box { T value; };', 'class Box(Generic[T]): value: T', 'Class template.'],
      ['Box<int> b{5};', 'b = Box(5)', 'Choose the type in angle brackets.'],
      ['auto f(auto x) { ... }', 'def f(x): ...', 'C++20 shorthand for a function template.'],
    ],
    ex: { full: true, cpp: `#include <iostream>\n#include <string>\n\ntemplate <typename T>\nT biggest(T a, T b) {\n    return a > b ? a : b;\n}\n\ntemplate <typename T>\nstruct Box {\n    T value;\n};\n\nint main() {\n    Box<std::string> b{"crate"};\n    std::cout << biggest(3, 7) << " " << biggest(2.5, 1.5) << " "\n              << biggest(std::string("pear"), std::string("apple")) << " " << b.value << "\\n";\n}`, py: `def biggest(a, b):\n    return a if a > b else b\n\nclass Box:\n    def __init__(self, value): self.value = value\n\nb = Box("crate")\nprint(biggest(3, 7), biggest(2.5, 1.5), biggest("pear", "apple"), b.value)`, out: '7 2.5 pear crate' },
  },
  {
    id: 'symbols', title: 'Symbol cheat sheet', intro: 'The punctuation that means something different from Python, in one place.',
    rows: [
      [';', '(newline)', 'Ends a statement.'],
      ['{ }', '(indentation)', 'A block; also brace-initialization: int n{3}; v = {1, 2}.'],
      ['::', '.  (module.name)', 'Scope resolution: std::cout, geo::area, Account::deposit.'],
      ['.', '.', 'Member of an object or reference: p.x.'],
      ['->', '.', 'Member through a pointer: ptr->x is (*ptr).x.'],
      ['< >', '[ ]  (type hints)', 'Template arguments: std::vector<int>, std::map<std::string, int>.'],
      ['&  (in a type)', '', 'Reference: int& r = x;'],
      ['&  (before a variable)', 'id(x)  (roughly)', 'Address of: &x.'],
      ['*  (in a type)', '', 'Pointer: int* p;'],
      ['*  (before a pointer)', '', 'Dereference: *p.'],
      ['&&   ||   !', 'and   or   not', 'Logical operators.'],
      ['&&  (in a type)', '', 'Rvalue reference (move semantics, unit 9): std::string&& s.'],
      ["'a'   \"a\"", "'a' == \"a\"", 'Single quotes = one char; double quotes = a string literal. Different types in C++.'],
      ['[ ](...){ }', 'lambda', 'Lambda expression: captures, parameters, body.'],
      ['#', '', 'Preprocessor directive (#include, #define, #pragma).'],
      ['<<   >>', '<<   >>', 'Bit shifts, but also stream output/input with cout/cin.'],
      ['? :', 'x if c else y', 'Conditional expression.'],
      ['...', '*args', 'Variadic templates / catch-all (catch (...)).'],
    ],
  },
];

EXTRA_PAGES.syntax = main => {
  const rowsHTML = rows => `<table class="tbl syn"><tr><th>C++</th><th>Python</th><th>What it means</th></tr>${rows.map(([c, p, d]) => `<tr data-q="${esc((c + ' ' + p + ' ' + d).toLowerCase().replace(/<[^>]+>/g, ''))}"><td><code>${hlLine(c, 'cpp')}</code></td><td>${p ? (/^\(/.test(p) ? `<span class="muted">${esc(p)}</span>` : `<code>${hlLine(p, 'py')}</code>`) : '<span class="muted">(none)</span>'}</td><td>${d}</td></tr>`).join('')}</table>`;
  main.innerHTML = `<h1>C++ syntax reference</h1>
    <p class="unit-sub">Each C++ construct next to its closest Python equivalent, with a one-line description, and a side-by-side example per section. Every C++ example compiles and prints the output shown (checked with g++).</p>
    <div class="controls"><input type="text" class="synq" placeholder="Filter, e.g. vector, lambda, input, %" style="flex:1 1 260px;max-width:420px" aria-label="Filter the syntax reference"><span class="small muted syncount"></span></div>
    <div class="controls toc">${SYNTAX.map(s => `<button class="btn sm" data-go="${s.id}">${s.title}</button>`).join('')}</div>
    ${SYNTAX.map(s => `<section class="card synsec" id="syn-${s.id}"><h2 style="margin-top:0">${s.title}</h2><p>${s.intro}</p>${rowsHTML(s.rows)}${s.ex ? `<details class="synex" open><summary><b>Example</b></summary><div class="sbs">${cpp(s.ex.full ? s.ex.cpp : s.ex.cpp, { label: s.ex.full ? 'C++ (whole program)' : 'C++ (inside main)' })}${py(s.ex.py, { label: 'Python' })}</div>${term('$ ./main\n' + s.ex.out)}</details>` : ''}</section>`).join('')}`;
  $$('[data-go]', main).forEach(b => b.onclick = () => { const q = $('.synq', main); if (q.value) { q.value = ''; filter(); } $('#syn-' + b.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  const filter = () => {
    const q = $('.synq', main).value.trim().toLowerCase(); let shown = 0;
    $$('.synsec', main).forEach(sec => {
      const title = sec.querySelector('h2').textContent.toLowerCase();
      let any = false;
      $$('tr[data-q]', sec).forEach(tr => { const ok = !q || tr.dataset.q.includes(q) || title.includes(q); tr.hidden = !ok; if (ok) { any = true; shown++; } });
      sec.hidden = !any; const ex = sec.querySelector('.synex'); if (ex) ex.hidden = !!q && !title.includes(q);
    });
    $('.syncount', main).textContent = q ? `${shown} matching row${shown === 1 ? '' : 's'}` : '';
  };
  $('.synq', main).oninput = filter;
};
