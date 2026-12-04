#!/usr/bin/env bash
# Bundles src/ into a single self-contained HTML file: cpp-study-lab.html
set -e
cd "$(dirname "$0")/src"
awk '
  /@@CSS@@/ { system("cat style.css"); next }
  /@@JS@@/  { system("cat core.js cpplib.js u*.js syntax.js zz_boot.js"); next }
  { print }
' shell.html > ../cpp-study-lab.html
echo "built $(wc -c < ../cpp-study-lab.html) bytes -> cpp-lab/cpp-study-lab.html"
