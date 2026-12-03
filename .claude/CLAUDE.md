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
