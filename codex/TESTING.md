# Codex preview checks

Use a disposable install with the bundled sample. The test must never approve a member reel. Keep the raw footage, local reports and generated media out of Git.

## Runtime

Run `bash codex/test-install.sh` for the offline installer guards. In a fresh standard macOS account, install the preview steps individually, rerun them and run `bash tools/doctor.sh`. Check the home folder for unexpected files. Remove the test copy of yt-dlp, confirm the doctor names the repair step, then restore it. A separate HOME on the developer account only exercises part of this test.

## Sample

Source `runtime/env.sh` and run the following from the engine directory. The sample install test creates the configs, validator logs and approved sample output used by later checks.

```bash
python3 scripts/test_audio_tracks.py
python3 scripts/test_cutter.py
python3 ../codex/test_cut.py
bash ../tools/smoke_test.sh
python3 ../codex/test_plan.py
python3 ../codex/readback.py sample
node scripts/test_motion.mjs sample
python3 scripts/test_effect_kinds.py sample
"$AVS_MATTE_PYTHON" ../codex/test_delivery.py
AVS_DISPOSABLE_TEST=1 python3 ../codex/test_frames.py
```

The frame suite registers temporary compositions and restores Root.tsx. Run it alone in an expendable checkout. Inspect the PNGs in qa for caption placement, mask edges, transitions, paid safe zones and the last spoken line. The delivery test checks real size and audio faults and injects visual faults at the decoded-frame boundary.

## Source checks

- WhisperX forwards aligned words without stripping punctuation. The installed speech model defaults to Pyannote VAD. Normalization uses the full alias table in last_take.py.
- Treat a printed gap whose first frame exceeds its last as unavailable. The dynamic caption accent follows the current brand serif unless explicitly overridden.
- The shipped music offset is 14 LU. The mixer's fallback when the field is absent is 16 LU. The standalone repeat checker takes an external beat list. The Codex readback uses its phrase detector directly on the aligned cut.
- The source supports 22 non-transition effect fixtures including older configurations. Keep them all in the validator tests. The six transition styles use their own join timing.

## Editing and approval

After the sample install test, run these checks from engine in a disposable copy.

```bash
python3 ../codex/test_readback.py
python3 ../codex/test_changes.py
python3 ../codex/test_carousel.py
AVS_DISPOSABLE_TEST=1 python3 ../codex/test_pages.py
```

Test a first-take override and a stumble trim with test_cut.py. Compare readback.py with the raw take table before signing off. Check words behind the head, caption placement, effect timing, grade and sound via test_changes.py and the motion and mix checks. Request alternative versions of one storyboard section and select cover B. Confirm the old approval can no longer render. Approve only the bundled sample in automation.

## Slow Zoom

Run in a disposable engine immediately after the sample, with no previous Picker selection. Use the Chrome Headless Shell path inside node_modules/.remotion. Both pages submit genuine loopback requests.

```bash
export AVS_DISPOSABLE_TEST=1
node ../codex/test_switch.mjs node_modules/.remotion/chrome-headless-shell/*/*/chrome-headless-shell
python3 ../codex/test_slow_zoom.py
node scripts/test_motion.mjs sample
```

The browser controls and saved styles use slowPush. Do not apply a second camera plan. The 6% ceiling, short takes, reset at cuts, conflict checks and clipping near screenshot edges are covered by the motion suite.
