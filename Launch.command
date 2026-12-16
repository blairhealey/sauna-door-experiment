#!/bin/bash
set -eu
cd "$(dirname "$0")"
echo "Building the solver. Keep Terminal open and press Control-C to quit."
"${CXX:-c++}" -std=c++17 -O3 flow.cpp -o flow
python3 presets.py
python3 server.py
