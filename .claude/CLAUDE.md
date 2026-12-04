# LearningTools

Interactive, intuition-first study tools for courses.

## Read the guidelines before building a project

Before planning or writing any code for a new project or study tool, read:

1. `toolBuildingGuidelines/tool_template.txt`, the whole file. It sets the
   process, structure, quality rules and verification steps to follow.
2. The reference implementation in `toolBuildingGuidelines/study-tool/`.
   Start with `src/core.js` (practice engine, timed exam, router) and one
   unit such as `src/u09_dfs.js`, then copy their patterns.

The template's process has points where you stop for the user: confirm the
topic list before building (Part 1, step 2).

## About the reference implementation

- `study-tool/build.sh` bundles `src/` into `study-tool/cs332-study-lab.html`.
  Edit the sources, never the built file.

## Publishing (GitHub Pages)

The repo is public, and every push to `master` deploys the site with
`.github/workflows/pages.yml` to https://benbarlog.github.io/LearningTools/.
`site/build-site.mjs` finds every folder with a `build.sh`, runs it, and links
the single `*.html` file it produces from the landing page, served at
`/<html-name>/`. For a new tool to show up:

- Give it its own folder with a `build.sh` that writes exactly one `.html`
  file next to it (not `index.html`), and use a unique file name.
- Put a `<title>` and a `<meta name="description" content="...">` in its
  `shell.html`; the landing card uses both.
- Don't add a link back to the landing page yourself: the site build injects
  an "All learning tools" link at the top of the tool's `#nav` sidebar (or a
  top bar if there is no `#nav`) into the published copy only.
- Everything committed is public: keep course handouts, exam copies and
  personal details out of the repo.

Preview locally with `node site/build-site.mjs --build`, then open `_site/index.html`.
