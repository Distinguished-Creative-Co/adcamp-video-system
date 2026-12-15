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
python3 ../codex/test_restart_pause.py
python3 ../codex/test_looks.py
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

## Product and regression coverage

The following references are relative to engine/scripts unless they name another directory. The section numbers identify the failure groups in the rebuild checklist. For each group exercise the samples above and inspect the indicated outputs. A code check cannot certify editorial intent, permissions or the origin of an image.

| Group | Guards and manual checks |
| --- | --- |
| A1 | test_audio_tracks.py checks the fallback track. Check normalize and join_clips with rotated, mirrored, HDR, spatial audio and variable-rate clips. Verify 1080×1920, constant 30 fps and a single AAC stream. Test punctuation, alternate takes, reset, word boundaries and retiming with test_cutter.py and codex/test_cut.py. Compare the cut end and raw words using readback.py. Review every seam. approve_reel.py invalidates stale inputs. |
| A2 | test_layout.mjs --self-test on both builds and test_plan.py cover caption overlaps, safe zones, size and negation. Inspect descenders, brand type, list widths and glass contrast in test_frames.py. Check spoken-number provenance by hand. Carousel copy gets one words-first approval. See CREDITS.md before use. |
| A3 | matte_reel.py generates the foreground and checks mask cleanup and reuse. Compare bright and dark edges, color changes, fills, hold to cut and foreground position in the sample, Lights Down and cover C. Do not substitute a still silhouette. |
| A4 | test_motion.mjs checks screenshot motion, pen bounds, arrow clipping, drift, timing, short shots and conflicting moves. test_effect_kinds.py keeps retired kinds readable. test_layout.mjs only plants invalid configurations in explicit self-test mode. Show a short preview before applying an unproven effect. |
| A5 | Inspect color_lut.py with a spaced path, the host, cutout, stills, companion files and a return to natural color. The start page keeps the bottom fade when changing color. |
| A6 | find_music.py restricts search licenses. Confirm a member pick, authorization for supplied music and credit in post_kit.py. make_sounds.py and mix_master.py cover generated cues, disabled roles, bed levels and ducking. verify_reel.py checks integrated level, peak and three audio positions. Inject audio errors using test_delivery.py. |
| A7 | Check cover_options.py after a trim, a look change and another run. Reject an obscured cover. Compare the chosen still with frame zero. Inspect versioned files and companion packs. test_maintenance.py covers captions, original footage isolation and carousel backup. |
| A8 | test_pages.py and test_switch.mjs exercise loopback, old submissions, current choices, notes and refresh. Check the actual screenshot source and the frame after each note. Hosted comments and private page deletion apply only to hosts that implement them. Codex uses local forms and chat. |
| A9 | Compare matched frames in a clean starter configuration, save and rename a mix, and reapply after a retime. Inspect style ownership, fonts, accent, cover, switches and the example study. Never copy a creator's assets, text or music. |
| A10 | test_carousel.py checks refusal before approval, both sizes, a one-slide revision and delivery. The Windows workflow adds a dotted home path. Review slide hierarchy and swipe order. |
| A11 | codex/test-install.sh tests installer refusals. codex/test_maintenance.py checks numeric versions, isolated refresh and a Desktop copy before removal. tools/build_preview.py packages committed files only. The Codex prompt and branch ZIP replace the marketplace. Its git dependency, duplicate registrations and release asset replacement do not apply to this channel. |
| A12 | bootstrap.ps1 and tools/avs*.py cover native paths, memory, architecture, runtime checks, safe argument passing, installation, retries and redacted reports. The Windows instructions share the main playbook. Use the real PowerShell checks and the interrupted sample rerun. Do not infer member hardware or chat behavior from CI. |
| A13 | The workflow runs with minimal PATH in a spaced directory. It tests exit codes, logs, reports, a repeated smoke run and the CLI. Use the install lock files, build gates, version checks, explicit preview push and live archive comparison. No release tag, marketplace publication or stable branch update belongs in this preview. |
| A14 | Read AGENTS.md, INSTALL.md and the Coach guide against member prompts. Check plain language, default look, prefill, failure wording, setup time and the license notice. Confirm that each correction returns to review. No command in the runtime publishes a member's work. |

For release testing, start from a clean account. Test the full inbox request and every change in the guide in the actual chat. Verify media playback, browser opening and app permissions separately from script tests. Run `python3 codex/test_maintenance.py` using Python 3.12 and `bash tools/publish_preview.sh` for the build check. Only pass --push when a preview branch push is authorized.
