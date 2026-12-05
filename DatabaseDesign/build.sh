#!/usr/bin/env bash
# Bundles src/ into a single self-contained HTML file: DatabaseDesign-study-lab.html
set -e
cd "$(dirname "$0")/src"
awk '
  /@@CSS@@/ { system("cat style.css"); next }
  /@@JS@@/  { system("cat core.js sqlengine.js dblib.js u*.js zz_boot.js"); next }
  { print }
' shell.html > ../DatabaseDesign-study-lab.html
echo "built $(wc -c < ../DatabaseDesign-study-lab.html) bytes -> DatabaseDesign/DatabaseDesign-study-lab.html"
