#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p bin
pkg=$(npm pack --ignore-scripts --silent --pack-destination bin)
npm install --global --engine-strict --ignore-scripts --no-audit --no-fund "./bin/$pkg"
echo "Installed. Run dbuilder demo"
