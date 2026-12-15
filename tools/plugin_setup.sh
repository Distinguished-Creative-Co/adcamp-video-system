#!/bin/bash
set -euo pipefail
src=$(cd "$(dirname "$0")/.." && pwd -P)
dest="$HOME/AVS-Codex"
[ -f "$src/codex/SKILL.md" ] && [ ! -e "$dest" ] && [ ! -L "$dest" ] && [ ! -e "$src/runtime" ] || exit 1
mkdir "$dest"
rsync -a --exclude .git --exclude .claude-plugin --exclude node_modules "$src/" "$dest/"
