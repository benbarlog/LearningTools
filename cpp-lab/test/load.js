// Loads the tool's sources into a Node VM with a minimal DOM stub and returns the unit registry.
// Usage: const { UNITS, ctx } = require('./load')();
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load() {
  const src = path.join(__dirname, '..', 'src');
  const files = ['core.js', 'cpplib.js', ...fs.readdirSync(src).filter(f => /^u\d+.*\.js$/.test(f)).sort(), 'syntax.js'];
  const stubEl = () => ({ content: { firstElementChild: null }, set innerHTML(v) { }, classList: { add() { }, remove() { }, toggle() { } } });
  const ctx = vm.createContext({
    console, Math, JSON, Date, Set, Map, Array, Object, String, Number, Error, parseInt, parseFloat, isFinite, isNaN,
    document: { addEventListener() { }, createElement: stubEl, documentElement: { dataset: {} }, querySelector() { return null; }, querySelectorAll() { return []; }, body: { contains() { return true; } } },
    window: {}, location: { hash: '' }, setTimeout, clearTimeout, setInterval, clearInterval,
  });
  const code = files.map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n;\n') + '\n;({ UNITS, SYNTAX, fmtD, prog, cdiv, cmod })';
  const exp = vm.runInContext(code, ctx, { filename: 'bundle.js' });
  exp.UNITS.sort((a, b) => a.num - b.num);
  return Object.assign({ ctx }, exp);
};
