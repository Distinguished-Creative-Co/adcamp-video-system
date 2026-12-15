#!/bin/bash
# Branch-only publication. No stable release, marketplace, tag or force push.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 tools/build_preview.py "$tmp"
[ "${1:-}" = --push ] || exit 0
case "$(git remote get-url --push origin)" in
  https://github.com/Distinguished-Creative-Co/adcamp-video-system|https://github.com/Distinguished-Creative-Co/adcamp-video-system.git) ;;
  *) exit 1;;
esac
git push origin HEAD:refs/heads/codex-preview
