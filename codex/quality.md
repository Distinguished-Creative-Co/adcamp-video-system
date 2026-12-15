# Reviewing a talking-head edit

After cutting and after every recut run `python3 ../codex/readback.py NAME` from engine. Compare the script, the last raw takes and the cut aloud. Review actual audio at each flagged repeat, stumble and join, plus the entire ending. Read dropped_after_last_take first. Check script_differences against the audio before acting. Speech recognition and paraphrases can create false positives. Keep deliberate repetitions and natural breaths. Choose the last complete clean read, check misreads against the script and listen on both sides of each trim. A later take may add a second request or sign-off beyond the script. Preserve it and let the last syllable and natural pause finish. Never invent missing speech. Use the playbook's take and trim controls, then regenerate dependent timings and review again.

For a requested gentle zoom, run `python3 ../codex/treatments.py NAME --slow-push` after applying the look and writing the plan. It eases into longer talking-head points around the face, up to 6%. Keep faces and hands in frame. For less zoom disable with `--no-slow-push` and check existing zoom beats too. Add `--gradient` for a continuous fade reaching the bottom pixel, or `--no-gradient` to remove it. These are optional. Leave starter looks and sound alone. Save the changes to a style only when requested.

To show proof, use the member's real screenshots in engine/public/proof. Pass `--proof PATH` with a JSON list like this, using actual source attribution, a rectangle in original image pixels and cut frame numbers at 30 fps.

    [{"kind":"page-scroll","src":"proof/example.png","source":"Member supplied page","box":[30,80,480,240],"in":90,"out":180}]

Use page-scroll, live-markup or highlighter on the exact spoken point. Check text legibility, privacy and the accuracy of every visible claim. Use `node scripts/review_frames.cjs NAME 90 135 179` with the actual frames. Inspect the draft in motion, including the return to the face and the final CTA. Repeat the storyboard, sound and approval checks after changes. A successful final already produces the matching versioned phone copy and caption.
