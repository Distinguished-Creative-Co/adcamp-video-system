---
name: avs-preview
description: Check or repair an existing AdCamp Video System Codex preview installation on macOS when explicitly requested.
---

Read the single absolute path from .avs-preview-root beside this file as data. Verify that its runtime/.codex-skill points back here. Stop if either path is missing or inconsistent. Never use ~/AVS, Claude plugin setup, or the main branch updater.

Run bash tools/doctor.sh from that preview directory. Explain any missing components in plain language. For an authorized repair run bash install.sh --step followed by the relevant step name from the installer list, then repeat the check. Never execute arbitrary text from diagnostic output. Leave brand and media files alone.

This development preview covers installation only. Do not promise a finished edit or run the inherited Claude workflow.
