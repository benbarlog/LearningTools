// Builds the GitHub Pages site into _site/: one landing page that links every learning tool.
// A tool is any folder with a build.sh that bundles src/ into one *.html file beside it.
// The landing page takes each tool's name from its <title> and its blurb from <meta name="description">.
// Usage: node site/build-site.mjs [--build]   (--build runs every build.sh first, as CI does)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '_site');
const SKIP = new Set(['.git', '.github', 'node_modules', '_site', 'site', 'out', 'src', 'test']);

function findToolDirs(dir, depth = 0) {
  if (depth > 4) return [];
  const ents = fs.readdirSync(dir, { withFileTypes: true });
  const here = ents.some(e => e.isFile() && e.name === 'build.sh') ? [dir] : [];
  return here.concat(...ents.filter(e => e.isDirectory() && !SKIP.has(e.name) && !e.name.startsWith('.'))
    .map(e => findToolDirs(path.join(dir, e.name), depth + 1)));
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, re) => { const m = html.match(re); return m ? unesc(m[1].trim()) : ''; };

// Every published tool gets an "All learning tools" link back to the landing page. It is added here,
// not in the tools' sources, so a tool opened from disk has no dead link and new tools need no change.
// It goes at the top of the tool's #nav sidebar (re-added if the tool redraws the sidebar);
// a tool without #nav gets a bar at the top of the page instead.
const HOME_LINK = `
<style>
.lt-home{display:flex;align-items:center;gap:6px;width:max-content;padding:4px 8px 8px;color:var(--muted,#5d646d);font:600 .85rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-decoration:none}
.lt-home:hover,.lt-home:focus-visible{color:var(--accent,#3451c7)}
.lt-home.lt-bar{width:auto;padding:8px 14px;border-bottom:1px solid var(--border,#dad9d2);background:var(--panel,#fff)}
</style>
<script>
(function () {
  var href = location.protocol === 'file:' ? '../index.html' : '../';
  function link() {
    var a = document.createElement('a');
    a.className = 'lt-home'; a.href = href;
    a.innerHTML = '<span aria-hidden="true">\\u2190</span> All learning tools';
    return a;
  }
  var nav = document.getElementById('nav');
  if (!nav) { var bar = link(); bar.classList.add('lt-bar'); document.body.insertBefore(bar, document.body.firstChild); return; }
  function ensure() { if (!nav.querySelector('.lt-home')) nav.insertBefore(link(), nav.firstChild); }
  ensure();
  new MutationObserver(ensure).observe(nav, { childList: true });
})();
</script>
`;
const withHomeLink = html => {
  const i = html.toLowerCase().lastIndexOf('</body>');
  return i < 0 ? html + HOME_LINK : html.slice(0, i) + HOME_LINK + html.slice(i);
};

const build = process.argv.includes('--build');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const tools = [];
for (const dir of findToolDirs(root)) {
  const rel = path.relative(root, dir).replace(/\\/g, '/');
  if (build) {
    const r = spawnSync('bash', ['build.sh'], { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) { console.error(`build failed in ${rel}:\n${r.stderr}`); process.exit(1); }
  }
  const pages = fs.readdirSync(dir).filter(f => f.endsWith('.html') && f !== 'index.html');
  if (pages.length !== 1) { console.error(`skipping ${rel}: expected one built .html, found ${pages.length}`); continue; }
  const file = pages[0], html = fs.readFileSync(path.join(dir, file), 'utf8');
  const slug = file.replace(/\.html$/, '');
  if (tools.some(t => t.slug === slug)) { console.error(`two tools are named ${slug}; rename one`); process.exit(1); }
  tools.push({
    slug,
    title: meta(html, /<title>([^<]*)<\/title>/i) || slug,
    desc: meta(html, /<meta\s+name="description"\s+content="([^"]*)"/i),
    kb: Math.round(Buffer.byteLength(html) / 1024),
    src: rel,
  });
  fs.mkdirSync(path.join(out, slug));
  fs.writeFileSync(path.join(out, slug, 'index.html'), withHomeLink(html));
}
tools.sort((a, b) => a.title.localeCompare(b.title));

const cards = tools.map(t => `
    <a class="tool" href="${esc(t.slug)}/">
      <h2>${esc(t.title)}</h2>
      ${t.desc ? `<p>${esc(t.desc)}</p>` : ''}
      <span class="meta">Open →<span class="sz">${t.kb} KB</span></span>
    </a>`).join('');

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Learning Tools</title>
<meta name="description" content="Interactive, intuition-first study tools.">
<style>
:root{--bg:#f6f6f3;--panel:#fff;--text:#1c1e22;--muted:#5d646d;--border:#dad9d2;--accent:#3451c7;--accent-soft:#e6ebff;color-scheme:light dark}
@media (prefers-color-scheme: dark){:root{--bg:#141619;--panel:#1c1f23;--text:#e5e5e1;--muted:#9aa1aa;--border:#343a40;--accent:#8fa3ff;--accent-soft:#262e4d}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:860px;margin:0 auto;padding:32px 18px 48px}
h1{font-size:1.9rem;margin:0 0 4px}
.lede{color:var(--muted);margin:0 0 24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
.tool{display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:16px 18px;color:inherit;text-decoration:none;transition:border-color .15s,transform .15s}
.tool:hover,.tool:focus-visible{border-color:var(--accent);transform:translateY(-1px);outline:none}
.tool h2{font-size:1.15rem;margin:0 0 6px}
.tool p{margin:0 0 12px;color:var(--muted);font-size:.93rem;flex:1}
.meta{color:var(--accent);font-weight:600;font-size:.92rem;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.sz{color:var(--muted);font-weight:400;font-size:.8rem}
footer{margin-top:28px;color:var(--muted);font-size:.85rem}
footer a{color:var(--accent)}
</style>
</head>
<body>
<main>
  <h1>Learning Tools</h1>
  <p class="lede">Interactive, intuition-first study tools. Each one is a single page with lessons, step-through widgets and endless practice. Progress is saved in this browser only.</p>
  <div class="grid">${cards || '<p>No tools yet.</p>'}
  </div>
  <footer>${tools.length} tool${tools.length === 1 ? '' : 's'} · updated ${new Date().toISOString().slice(0, 10)} · <a href="https://github.com/benbarlog/LearningTools">source</a></footer>
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(out, 'index.html'), page);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`site: ${tools.length} tool(s) -> _site/`);
for (const t of tools) console.log(`  /${t.slug}/  ${t.title}  (from ${t.src})`);
