#!/usr/bin/env bash
# Bundles src/ into a single self-contained HTML file: cs332-study-lab.html
set -e
cd "$(dirname "$0")/src"
awk '
  /@@CSS@@/ { system("cat style.css"); next }
  /@@JS@@/  { system("cat core.js graphlib.js u*.js zz_boot.js"); next }
  { print }
' shell.html > ../cs332-study-lab.html
echo "built $(wc -c < ../cs332-study-lab.html) bytes -> study-tool/cs332-study-lab.html"
