# Motion Lab

New organic full-frame looks with cards, list tracking or pinned lines can use automatic cues. make_style.py stores permission in motionLab. The start page honors captions only and gates typed replies on Pinned Line. Existing reels without the field stay unchanged. Paid placements are excluded. No additional runtime, remote service or audio layer is required.

direct.ts reads English timed words, prioritizes visit sequences and explicit reply requests, then checks ratings, practice dates, named streets, patient stories and topics. It skips occupied intervals, repeats and crowded beats. This is a bounded pattern matcher. Review the speech, any qualifier and each placement. Images, quotations and page captures require separately approved material. Override with motionLab.skip (an array of cue kinds), or motionLab.off for the reel. Run node scripts/validate_reel.mjs NAME --motion after styling for the same JSON plan used by the renderer and storyboard.

Use a 720 × 1280 composition at 30 fps, rendered at 1.5× for 1080 × 1920. Pass local frame numbers to the components. Sequence each visual at its spoken cue. Keep the speaker on one continuous timeline across graphic changes. Presenter is muted, so use the existing edited audio exactly once.

## Three directions

- **Editorial**. Reveal a short hook with Rise, then animate one detail with Drop and Ripple or introduce a location with Pin. Reserve Message for a short, actual reply the speaker requests. Show it just before typing starts and leave the check visible after frame 36.
- **Human**. Place a Photo above the docked presenter. Set its crop with position and its duration with length. Pair one date or a verbatim approved quote with Marker or SignatureLine. Check faces at both ends of the crop.
- **Clinical**. Scroll an approved screenshot with ProofWindow. Its from and to offsets are in scaled design pixels. Choose a duration longer than 21 frames. Use Progress with increasing frame marks starting at zero and DrawPath inside an SVG for each step. The four visitPaths depict a checklist, scan, X-ray and completion. Select only steps the speaker mentions and keep their qualifiers.

## Example

Place this inside a vertical composition with an edited voice track. The speaker shifts down as the graphic opens and returns when it closes.

```tsx
import {useCurrentFrame} from 'remotion';
import {Presenter, DrawPath, visitPaths, Progress, windowAt, smooth} from './motionLab/Motion';

export function Visit({src, color}: {src: string; color: string}) {
  const f = useCurrentFrame();
  const dock = windowAt(f, 0, 150);
  const marks = [0, 60];
  const step = f < 72 ? 0 : 1;
  return <>
    <div style={{position: 'absolute', top: 145, left: 70, opacity: dock}}>
      <svg width={136} height={151} viewBox="0 0 134 143">
        <DrawPath d={visitPaths[step ? 3 : 0]} color={color} f={f-12-marks[step]}/>
      </svg>
      <div><Progress f={f-12} marks={marks} track="#b6ced8" color={color}/></div>
    </div>
    <Presenter src={src} dock={dock} push={smooth(f/150)}/>
  </>;
}
```

Presenter accepts a source offset in frames and normalized dock, shade and push values. A full push is 6%. Check the speaker's framing before enabling it. Keep captions clear of gestures and the mouth. Preview the entry, hold and exit on a phone before approval.

Run `node scripts/test_motion_lab.mjs` from the installed engine directory for component checks.
