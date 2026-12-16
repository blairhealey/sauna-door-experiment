#!/bin/bash
set -eo pipefail
clang++ -O3 -std=c++17 pack.cpp -o pack
options='{}'
if [ -n "$2" ]; then options="$2"; fi
node render.js "$options" | ./pack "$1"
