#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd -P)
action=$(basename "$0" .sh)
exec "$root/runtime/bin/python3" -I "$root/codex/maintenance.py" "$action" "$@"
