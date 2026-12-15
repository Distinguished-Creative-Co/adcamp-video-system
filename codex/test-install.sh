#!/bin/bash
# Offline safety checks. Only a temporary preview is ever modified.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export HOME="$tmp/home" PATH="$tmp/bin:/usr/bin:/bin:/usr/sbin:/sbin"
mkdir -p "$HOME/AVS-Codex/tools" "$tmp/bin" "$HOME/AVS"
cd "$HOME/AVS-Codex"
cp "$root/install.sh" .
cp "$root/tools/doctor.sh" tools/
cp install.sh "$HOME/AVS/"
expect(){
  local got=0 want=$1
  shift
  "$@" > "$tmp/log" 2>&1 || got=$?
  [ "$got" = "$want" ] || { cat "$tmp/log"; exit 1; }
}
expect 1 bash "$HOME/AVS/install.sh" --all
[ ! -e "$HOME/AVS/runtime" ]
expect 2 bash install.sh --unknown
expect 1 bash install.sh --step unknown
expect 0 bash install.sh --list
grep -q 'browser' "$tmp/log"
printf '%s\n' '#!/bin/bash' 'echo "$OS"' > "$tmp/bin/sw_vers"
printf '%s\n' '#!/bin/bash' 'echo header; echo disk 0 0 "$FREE"' > "$tmp/bin/df"
printf '%s\n' '#!/bin/bash' 'while [ "$1" != -o ]; do shift; done; echo corrupted > "$2"' > "$tmp/bin/curl"
chmod +x "$tmp/bin/"*
export OS=11 FREE=12
expect 1 bash install.sh --step check
grep -q 'macOS 12' "$tmp/log"
export OS=12 FREE=11
expect 1 bash install.sh --step check
grep -q 'only 11 GB' "$tmp/log"
mkdir runtime/python
export FREE=6
expect 0 bash install.sh --step check
export FREE=5
expect 1 bash install.sh --step check
expect 1 bash install.sh --step ffmpeg
grep -q checksum "$tmp/log"
[ ! -e runtime/dl/ffmpeg.zip ]
expect 1 bash tools/doctor.sh
grep -Fq 'run: ~/AVS-Codex/install.sh --step ytdlp' "$tmp/log"
mkdir -p codex "$HOME/.agents/skills/avs-preview"
cp "$root/codex/SKILL.md" codex/
ln -s /usr/bin/true runtime/bin/python3
ln -s /usr/bin/true runtime/bin/yt-dlp
skill="$HOME/.agents/skills/avs-preview"
echo foreign > "$skill/.avs-preview-root"
expect 1 bash install.sh --step skill
grep -qx foreign "$skill/.avs-preview-root"
echo "$PWD" > "$skill/.avs-preview-root"
echo protected > "$HOME/AVS/original"
ln -s "$HOME/AVS/original" "$skill/SKILL.md"
expect 1 bash install.sh --step skill
grep -qx protected "$HOME/AVS/original"
unlink "$skill/SKILL.md"
expect 0 bash install.sh --step skill
cmp codex/SKILL.md "$skill/SKILL.md"
echo 'Offline installer checks passed.'
