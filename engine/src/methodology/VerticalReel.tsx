import {direct} from '../motionLab/direct';
import {MotionBand} from '../motionLab/MotionBand';
import {windowAt} from '../motionLab/Motion';
import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ACCENT_RGB } from '../components/vc/style';
import { SANS } from '../components/vc/fonts';
import { CharcoalBg } from '../components/vc/CremeStage';
import { AvatarView } from '../components/vertical/AvatarView';
import { CaptionLines } from '../components/vertical/Captions';
import { DynamicCaptions } from '../components/vertical/DynamicCaptions';
import { GlassPanel } from '../components/vertical/GlassPanel';
import { Cover } from '../components/vertical/Cover';
import { PaperBg } from '../components/vertical/PaperBg';
import { CAP_FULL, CAP_STAGE, CARD_HOST, lerpView } from './layout';
import { buildLines, stateAt, visibleLines, type Ease } from './timeline';
import { backFgSrc, framingAt, graphicWords, lightsFgSrc, LIGHTS_DEPTH, validateReel, slowPushAt, zoomAt, type ReelConfig } from './ReelConfig';
import { FollowCard } from '../components/vertical/FollowCard';
import { EffectLayer, GiantNumber, ShapeTransition, cameraMove } from '../components/vertical/Effects';
import { ClipCard } from '../components/vertical/ClipCard';
import { BackTextLayer } from '../components/vertical/BackText';
import { Slide } from '../components/slides/Slide';
import { CAPTION_MODES, StyledCaptions, type CaptionMode } from '../components/vertical/CaptionStyles';
import { PinnedLine, lightsDownAt, snapZoomAt } from '../components/vertical/EffectsMore';
import { TOP_BAND_FX } from './ReelConfig';
import { AD_CARD_TOP, adBandStyle } from './adsafe';

/**
 * THE VERTICAL ENGINE. Written once, never edited per video: it renders whatever
 * ReelConfig it is handed. A new short is a new reels/<name>.config.ts plus one line in
 * Root.tsx. If a short seems to need an edit here, the engine is missing a capability:
 * add it for every reel, never fork it for one.
 *
 * Laws (carried over from Chris's own landscape engine): the spoken script is the timeline; the
 * avatar is always on screen (one brief, capped exception: a giant-number effect); nothing is ever a frozen still; captions show the writer's
 * words on whisperX timing; one audio track. A paid reel (placement "paid") keeps every word inside Meta's ad safe zone
 * (adsafe.ts): the top band draws lower and smaller, captions clamp inside it, and the rest take their paid positions.
 */
export const VerticalReel: React.FC<{ cfg: ReelConfig | null }> = ({ cfg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = useMemo(() => (cfg ? buildLines(cfg.words, cfg.captionStyle === 'punch' || cfg.captionStyle === 'word' ? cfg.captionStyle : 'lines') : []), [cfg]);
  useMemo(() => cfg && validateReel(cfg), [cfg]);
  const plan = useMemo(() => cfg ? direct(cfg) : [], [cfg]);
  if (!cfg) return null;
  const cue = plan.find(q => frame >= q.start && frame < q.end);
  const floating = cue?.kind==='reply' && cfg.captionStyle==='word' && (cfg.look?.captions?.y ?? cfg.fullCaptionY ?? 1360)>=1330;
  const dock = cue && !floating ? windowAt(frame,cue.start,cue.end,12) : 0;

  // the one motion curve (AvatarGlide's spring grammar), snapped home once settled
  const ease: Ease = (lf, d) => (lf <= 0 ? 0 : lf >= d + 2 ? 1 : spring({ frame: lf, fps, config: { damping: 200, stiffness: 120, mass: 0.9 }, durationInFrames: d }));
  const st = stateAt(cfg, frame, ease);
  const now = frame / fps;
  const shown = visibleLines(lines, now, st.capRegion);
  const drift = Math.sin((frame / fps) * (Math.PI * 2) / 12) * 8;
  const cardGone = !!st.swap && st.swap.ps >= 0.999;
  const word = cfg.captionStyle === 'word';
  const punch = cfg.captionStyle === 'punch' || word;   // one word at a time draws like punch: no plate, outlined
  const capLook = cfg.look?.captions;
  const paid = cfg.placement === 'paid';
  // a paid ad: the top band (effect cards, follow and clip cards) drops below Meta's top bar at 85%
  const inBand = (n: React.ReactNode) => (paid ? <div style={{ position: 'absolute', inset: 0, ...adBandStyle }}>{n}</div> : n);
  const banded = (e: { kind: string }) => paid && e.kind !== 'arrow-note' && (TOP_BAND_FX as readonly string[]).includes(e.kind);
  const styledMode = (CAPTION_MODES as string[]).includes(cfg.captionStyle ?? '') ? (cfg.captionStyle as CaptionMode) : null;
  const dynamic = cfg.captionStyle === 'dynamic';
  const snaps = (cfg.effects ?? []).filter((e): e is Extract<typeof e, { kind: 'snap-zoom' }> => e.kind === 'snap-zoom');
  const zm = st.capRegion === 'full' ? slowPushAt(cfg, frame) * zoomAt(cfg, frame) * framingAt(cfg, frame) * snaps.reduce((k, e) => k * snapZoomAt(e, frame), 1) : 1;
  const bt = st.capRegion === 'full' ? (cfg.backText ?? []).find((b) => frame >= b.in && frame < b.out) : undefined;
  const over = !!cfg.look?.backText?.over;   // in front of the host: no cutout needed
  // a cut on the words' last frame carries them out (they ride the camera's move): no fade before it
  const held = !!bt && (cfg.effects ?? []).some((e) => e.kind === 'transition' && Math.abs(e.at - bt.out) <= 1);
  const back = bt && !over ? { text: bt.text, from: bt.in, lf: frame - bt.in, len: bt.out - bt.in, fg: backFgSrc(cfg.src, bt), look: bt.glass ? { ...cfg.look?.backText, glass: true } : cfg.look?.backText, paid, y: bt.y, x: bt.x, held } : undefined;
  const ins = st.capRegion === 'full' ? (cfg.inserts ?? []).find((b) => frame >= b.in && frame < b.out) : undefined;
  const fxs = st.capRegion === 'full' ? (cfg.effects ?? []).filter((e) => e.kind !== 'transition' && e.kind !== 'card' && e.kind !== 'snap-zoom' && e.kind !== 'pinned-line' && e.kind !== 'giant-number' && e.kind !== 'lights-down' && frame >= e.in && frame < e.out) : [];
  // lights down: the room dims behind the host's cutout for one line (drawn inside the host view, so it rides the camera)
  const ld = st.capRegion === 'full' ? (cfg.effects ?? []).find((e): e is Extract<typeof e, { kind: 'lights-down' }> => e.kind === 'lights-down' && frame >= e.in && frame < e.out) : undefined;
  const lights = ld ? { k: lightsDownAt(ld, frame), depth: ld.depth ?? LIGHTS_DEPTH, fg: lightsFgSrc(cfg.src, ld), from: ld.in, len: ld.out - ld.in } : undefined;
  // a giant list number: drawn over everything, captions included, so the caption steps aside while it shows
  const bigNum = st.capRegion === 'full' ? (cfg.effects ?? []).find((e): e is Extract<typeof e, { kind: 'giant-number' }> => e.kind === 'giant-number' && frame >= e.in && frame < e.out) : undefined;
  // a pinned line steps aside while anything else is in the top band
  const pinned = st.capRegion === 'full' ? (cfg.effects ?? []).find((e): e is Extract<typeof e, { kind: 'pinned-line' }> => e.kind === 'pinned-line' && frame >= e.in && frame < e.out) : undefined;
  const bandBusy = (f: number) => (cfg.effects ?? []).some((e) => e.kind !== 'transition' && (TOP_BAND_FX as readonly string[]).includes(e.kind) && f >= e.in - 4 && f < e.out + 4)
    || (cfg.backText ?? []).some((b) => f >= b.in - 4 && f < b.out + 4) || (cfg.inserts ?? []).some((b) => f >= b.in - 4 && f < b.out + 4)
    || (paid && (cfg.effects ?? []).some((e) => e.kind === 'card' && f >= e.in - 4 && f < e.out + 4));   // a paid ad: a full-frame card's words start where the line sits
  const away = pinned ? [0, 1, 2, 3, 4, 5].filter((d) => bandBusy(frame - d)).length / 6 : 0;
  // a full-frame card: the slide fills the frame and the host glides into a corner window, then back
  const card = st.capRegion === 'full' ? (cfg.effects ?? []).find((e): e is Extract<typeof e, { kind: 'card' }> => e.kind === 'card' && frame >= e.in && frame < e.out) : undefined;
  const ck = card ? Math.min(ease(frame - card.in, 10), 1 - ease(frame - (card.out - 10), 10)) : 0;
  // Let the speaker settle below the proof before the screenshot appears.
  // Use the existing paid-placement layout for ads.
  const proofMove = (cfg.look?.proofDock || cfg.meta.look === 'walkthrough') && !paid && st.capRegion === 'full'
    ? (cfg.effects ?? []).reduce((amount, e) => {
      if (e.kind !== 'page-scroll' && e.kind !== 'live-markup' && e.kind !== 'highlighter') return amount;
      return Math.max(amount, Math.min(ease(frame - e.in + 14, 12), 1 - ease(frame - e.out, 12)));
    }, 0) : 0;
  const proofView = { x: 155, y: 680, w: 770, h: 1110, r: 38, ax: 0.5, ay: 0.36 };
  const bandView = { x: 0, y: 638, w: 1080, h: 1282, r: 0, ax: .5, ay: .50 };
  const hostView = dock ? lerpView(st.view,bandView,dock) : card ? lerpView(st.view, CARD_HOST, ck) : lerpView(st.view, proofView, proofMove);
  const captionY = capLook?.y ?? cfg.fullCaptionY;
  const dockY = (base:number) => base + dock*Math.max(0,1510-base);
  const giant = fxs.some((e) => e.kind === 'giant-captions');
  const avoid = st.capRegion === 'full' ? graphicWords(cfg, frame) : [];   // words a graphic shows now: the captions never lift them too
  const trans = (cfg.effects ?? []).filter((e): e is Extract<typeof e, { kind: 'transition' }> => e.kind === 'transition');
  const cam = trans.map((t) => cameraMove(t, frame, cfg.faceX, cfg.faceY)).find((m) => m);
  const host = (b?: typeof back, l?: typeof lights) => (
    <AvatarView src={cfg.srcHi ?? cfg.src} view={hostView} zoom={card ? st.zoom * (zm + (1 - zm) * ck) : (st.zoom * zm)*(1-dock)+dock} glass={Math.max(st.glass, ck)} faceX={cfg.faceX} faceY={cfg.faceY} sW={cfg.source.w} sH={cfg.source.h} dx={st.cardDx} dy={st.floatY} grade={cfg.grade} back={b} lights={l} />
  );

  return (
    <AbsoluteFill style={{ fontFamily: SANS, backgroundColor: '#131419', ['--accent-rgb' as string]: ACCENT_RGB } as React.CSSProperties}>
      <AbsoluteFill style={{ transform: `scale(1.06) translate(${drift}px, ${drift * 0.6}px)` }}>
        {st.tone === 'light' ? <PaperBg /> : <CharcoalBg />}
      </AbsoluteFill>

      {st.capRegion === 'stage' ? (
        <CaptionLines lines={shown} x={CAP_STAGE.x} w={CAP_STAGE.w} top={CAP_STAGE.top} bottom={CAP_STAGE.bottom} base={punch ? 116 : CAP_STAGE.size} min={CAP_STAGE.min} opacity={st.capOpacity} tone={st.tone} punch={punch} look={capLook} />
      ) : null}

      {card ? (
        <div style={{ position: 'absolute', inset: 0, opacity: ck }}>
          <Slide data={{ ...card, items: card.items?.map((it) => ({ t: it.t, at: it.at === undefined ? undefined : it.at - card.in })) }}
            look={{ theme: card.theme ?? 'paper', font: cfg.look?.captions?.font, accent: cfg.look?.captions?.keyColor === 'accent' ? undefined : cfg.look?.captions?.keyColor }} w={1080} h={1920} t={frame - card.in} safeBottom={1060} safeTop={paid ? AD_CARD_TOP : undefined} />
        </div>
      ) : null}

      {!cardGone ? (
        <div style={cam ? { position: 'absolute', inset: 0, transform: cam.transform, filter: cam.filter, transformOrigin: cam.origin } : { position: 'absolute', inset: 0 }}>
        {/* a whip's open side: the footage's outermost few px, flipped and stretched into a streak, inside the move so the
            blur runs across the seam, and tucked 40 px under the footage so neither its own blur nor the two antialiased
            edges ever let the frame through */}
        {cam?.streak ? (
          <div style={{ position: 'absolute', top: 0, left: cam.streak === 'left' ? -1080 : 1040, width: 1120, height: 1920, overflow: 'hidden', filter: `blur(${(cam.streakBlur ?? 0).toFixed(1)}px)` }}>
            <div style={{ position: 'absolute', top: 0, left: cam.streak === 'left' ? 1120 : -1080, width: 1080, height: 1920, transform: 'scaleX(-80)', transformOrigin: cam.streak === 'left' ? '0 0' : '100% 0' }}>
              {host()}
            </div>
          </div>
        ) : null}
        {host(back, lights)}
        </div>
      ) : null}

      {cue && <MotionBand floating={floating} cue={cue} frame={frame} />}
      {bt && over ? <BackTextLayer text={bt.text} lf={frame - bt.in} len={bt.out - bt.in} w={1080} h={1920} look={cfg.look?.backText} paid={paid} y={bt.y} x={bt.x} /> : null}

      {trans.map((t) => <ShapeTransition key={t.at} fx={t} frame={frame} faceX={cfg.faceX} faceY={cfg.faceY} />)}
      {paid ? inBand(fxs.filter(banded).map((e, i) => <EffectLayer key={e.kind + i} fx={e} frame={frame} words={cfg.words} now={now} look={capLook} paid />)) : null}
      {fxs.filter((e) => !banded(e)).map((e, i) => <EffectLayer key={e.kind + i} fx={e} frame={frame} words={cfg.words} now={now} look={capLook} paid={paid} />)}

      {pinned ? <PinnedLine fx={pinned} lf={frame - pinned.in} len={pinned.out - pinned.in} away={away} paid={paid} /> : null}
      {ins?.kind === 'follow' ? inBand(<FollowCard insert={ins} lf={frame - ins.in} len={ins.out - ins.in} />) : null}
      {ins?.kind === 'clip' ? inBand(<ClipCard insert={ins} lf={frame - ins.in} len={ins.out - ins.in} />) : null}

      {giant || card || (bigNum && frame > bigNum.in && frame < bigNum.out - 1) ? null : st.capRegion === 'full' && styledMode ? (
        <StyledCaptions mode={styledMode} line={shown[0]} now={now} fps={fps} opacity={st.capOpacity} look={capLook} serif={cfg.captionAccent} cy={dockY(captionY ?? 1290)} paid={paid} avoid={avoid} />
      ) : st.capRegion === 'full' && dynamic ? (
        <DynamicCaptions line={shown[0]} now={now} fps={fps} accent={cfg.captionAccent} opacity={st.capOpacity} plain={!!bt} money={capLook?.money} paid={paid} cy={dock ? dockY(captionY ?? 1290) : captionY} avoid={avoid} />
      ) : st.capRegion === 'full' ? (
        <CaptionLines lines={shown} x={CAP_FULL.x} w={CAP_FULL.w} cy={dockY(captionY ?? CAP_FULL.cy)} base={capLook?.size ?? (word ? 150 : punch ? 128 : CAP_FULL.size)} min={punch ? 76 : CAP_FULL.min} opacity={st.capOpacity} scrim={capLook?.plate ? capLook.plate === 'dark' : !punch} punch={punch} look={capLook} paid={paid} avoid={avoid} />
      ) : null}

      {st.swap ? (
        <GlassPanel cfg={cfg} swap={st.swap.data} x={st.swap.panelX} zoom={st.zoom} lines={st.capRegion === 'panel' ? shown : []} capOpacity={st.capOpacity} tone={st.tone} />
      ) : null}

      {bigNum ? <GiantNumber fx={bigNum} lf={frame - bigNum.in} len={bigNum.out - bigNum.in} paid={paid} /> : null}

      {frame === 0 && cfg.cover ? <Cover cfg={cfg} cover={cfg.cover} /> : null}

      {/* Studio preview audio. The delivered file is rendered muted and its sound is mixed and
          mastered from the cut by scripts/mix_master.py (one audio path, no browser decode drift). */}
      <Audio src={staticFile(cfg.src)} />
    </AbsoluteFill>
  );
};
