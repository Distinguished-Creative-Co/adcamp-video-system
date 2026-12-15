#!/bin/bash
# AdCamp Video System checkup: what is installed, what is missing. Changes nothing.
#   ~/AVS-Codex/tools/doctor.sh
case "${1:-}" in -h|--help) sed -n '2,/^[^#]/p' "$0" | sed -n 's/^# \{0,1\}//p'; exit 0;; esac   # --help: the usage, nothing else
RE="$(cd "$(dirname "$0")/.." && pwd)"
RT="$RE/runtime"
D="${RE/#$HOME/~}"   # how the folder is shown: ~/AVS-Codex
I="$D/install.sh"   # the fix commands work from any folder
[ -f "$RT/env.sh" ] && . "$RT/env.sh"
export HOME="$RT/home" PYTHONDONTWRITEBYTECODE=1
export PATH="$RT/node/bin:$RT/bin:$PATH"
miss=0
row(){ if [ "$2" = ok ]; then printf '  \033[32mOK\033[0m       %-22s %s\n' "$1" "$3"; else printf '  \033[31mMISSING\033[0m  %-22s %s\n' "$1" "$3"; miss=1; fi; }
v(){ "$@" 2>/dev/null | head -1; }

echo "AVS $(cat "$RE/VERSION" 2>/dev/null) on $(uname -m), macOS $(sw_vers -productVersion)"
free_gb=$(df -g "$RE" | awk 'NR==2{print $4}')
[ "$free_gb" -ge 5 ] && row "disk" ok "${free_gb} GB free" || row "disk" no "${free_gb} GB free (keep 5+ GB for renders)"
command -v npm >/dev/null && command -v npx >/dev/null && node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" 2>/dev/null && row "node" ok "$(node -v)" || row "node" no "run: $I --step node"
if command -v ffprobe >/dev/null && command -v ffmpeg >/dev/null && ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264 && ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libvpx-vp9; then row "ffmpeg" ok "$(v ffmpeg -version | cut -c1-30)"; else row "ffmpeg" no "run: $I --step ffmpeg"; fi
command -v uv >/dev/null && row "uv" ok "$(v uv --version)" || row "uv" no "run: $I --step uv"
[ -x "$RT/bin/python3" ] && row "python" ok "$(v "$RT/bin/python3" --version)" || row "python" no "run: $I --step python"
if [ -x "$RT/whisperx/bin/python" ] && "$RT/whisperx/bin/python" -c "import whisperx, torch, faster_whisper" 2>/dev/null; then
  row "speech libraries" ok "torch $("$RT/whisperx/bin/python" -c 'import torch; print(torch.__version__)')"
else row "speech libraries" no "run: $I --step venv"; fi
[ -d "$RE/engine/node_modules/remotion" ] && row "renderer" ok "Remotion $(node -p "require('$RE/engine/node_modules/remotion/package.json').version" 2>/dev/null)" || row "renderer" no "run: $I --step npm"
browser_ok=no
for browser in "$RE"/engine/node_modules/.remotion/chrome-headless-shell/mac-*/*/chrome-headless-shell; do
  [ -x "$browser" ] && browser_ok=ok
done
if [ "$browser_ok" = ok ]; then row "browser" ok "Chrome Headless Shell"; else row "browser" no "run: $I --step browser"; fi
cmp -s "$RE/codex/speech.sha256" "$RT/.models.sha256" && (cd "$RT/models" && shasum -a 256 -c "$RT/.models.sha256" >/dev/null 2>&1) && row "speech models" ok "faster-whisper base + small" || row "speech models" no "run: $I --step models"
if [ -x "$RT/matte/bin/python" ] && "$RT/matte/bin/python" -c "import mediapipe" 2>/dev/null && [ -f "$RT/models/mediapipe/selfie_multiclass_256x256.tflite" ]; then row "cutout" ok "MediaPipe segmenter + model"; else row "cutout" no "run: $I --step cutout"; fi
[ -f "$RT/env.sh" ] && row "env" ok "runtime/env.sh" || row "env" no "run: $I --step env"
[ -x "$RT/bin/yt-dlp" ] && row "reel downloader" ok "yt-dlp $("$RT/bin/yt-dlp" --version 2>/dev/null)" || row "reel downloader" no "run: $I --step ytdlp"
skill=$(cat "$RT/.codex-skill" 2>/dev/null)
if [ -n "$skill" ] && grep -Fxqs "$RE" "$skill/.avs-preview-root" && cmp -s "$skill/SKILL.md" "$RE/codex/SKILL.md"; then
  row "skill" ok "$skill"
else
  row "skill" no "run: $I --step skill"
fi
[ -x "$RT/bin/python3" ] && "$RT/bin/python3" -c "import json;b=json.load(open('$RE/engine/src/brand.json'));print('  brand: accent %s, sans %s, serif %s' % (b['accent'],b['sans'],b['serif']))" 2>/dev/null || row "brand" no "run: $I --step brand"
echo
[ "$miss" -eq 0 ] && echo "All set. Codex preview installation checks passed." || echo "Something is missing: run the step shown, or $I --all"
exit $miss
