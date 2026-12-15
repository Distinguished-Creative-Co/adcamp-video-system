import React from 'react';
import { OffthreadVideo, Sequence, staticFile } from 'remotion';
import { place, type View } from '../../methodology/layout';
import type { Grade } from '../../methodology/ReelConfig';
import { useGrade } from './Grade';
import { BackTextLayer } from './BackText';

/**
 * The ONLY place the host footage is drawn. A clipped viewport (the full frame, the glass
 * card, or the panel inset) with the source plane placed by `place()`: face-anchored,
 * cover-fit, clamped, so footage edges can never show. Always muted: the reel carries
 * exactly one audio track at the root.
 */
export const AvatarView: React.FC<{
  src: string; view: View; zoom: number; glass: number;
  faceX: number; faceY: number; sW: number; sH: number;
  dx?: number; dy?: number; grade?: Grade | null;
  back?: { text: string; from: number; lf: number; len: number; fg: string; look?: React.ComponentProps<typeof BackTextLayer>['look']; paid?: boolean; y?: number; x?: number; held?: boolean };   // back text + host cutout (+ a style's type; its own place; paid: inside the ad safe zone; held: a cut carries it out)
  lights?: { k: number; depth: number; fg: string; from: number; len: number };   // lights-down: the footage dims by depth * k (0-1), the host's cutout stays at full light
}> = ({ src, view, zoom, glass, faceX, faceY, sW, sH, dx = 0, dy = 0, grade, back, lights }) => {
  const p = place(view, zoom, faceX, faceY, sW, sH);
  const gr = useGrade(grade);
  const on = glass > 0.02;
  // the room goes down: darker, a touch softer and less colorful, never to black (the cutout's edge would show)
  const level = lights?.k ?? 0;
  const dim = lights ? lights.depth * level * level * (3 - 2 * level) : 0;
  const footFilter = dim > 0 ? [gr.filter, `brightness(${(1 - .52 * dim).toFixed(4)}) saturate(${(1 - 0.26 * dim).toFixed(4)}) blur(${(3 * dim).toFixed(2)}px)`].filter(Boolean).join(' ') : gr.filter;
  return (
    <div
      style={{
        position: 'absolute', left: view.x + dx, top: view.y + dy, width: view.w, height: view.h,
        borderRadius: view.r, overflow: 'hidden',
        boxShadow: on ? `0 34px 90px rgba(0,0,0,${(0.55 * glass).toFixed(3)})` : undefined,
        border: on ? `1px solid rgba(255,255,255,${(0.2 * glass).toFixed(3)})` : undefined,
      }}
    >
      <div style={{ position: 'absolute', left: p.left, top: p.top, width: p.width, height: p.height }}>
        <OffthreadVideo muted src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'fill', filter: footFilter }} />
      </div>
      {back ? (
        <>
          <BackTextLayer text={back.text} lf={back.lf} len={back.len} w={view.w} h={view.h} look={back.look} paid={back.paid} y={back.y} x={back.x} held={back.held} />
          <Sequence from={back.from} durationInFrames={back.len} layout="none">
            <div style={{ position: 'absolute', left: p.left, top: p.top, width: p.width, height: p.height }}>
              <OffthreadVideo muted transparent src={staticFile(back.fg)} style={{ width: '100%', height: '100%', objectFit: 'fill', filter: gr.filter }} />
            </div>
          </Sequence>
        </>
      ) : null}
      {dim > 0 ? (
        <div style={{ position: 'absolute', inset: 0, opacity: dim,
          background: `radial-gradient(ellipse 60% 54% at ${p.left + faceX * p.width / sW}px ${p.top + faceY * p.height / sH}px, rgba(255,222,181,.15), rgba(10,16,32,.12) 48%, rgba(5,9,21,.84) 100%)` }} />
      ) : null}
      {lights ? (
        <Sequence from={lights.from} durationInFrames={lights.len} layout="none">
          <div style={{ position: 'absolute', left: p.left, top: p.top, width: p.width, height: p.height }}>
            <OffthreadVideo muted transparent src={staticFile(lights.fg)} style={{ width: '100%', height: '100%', objectFit: 'fill', filter: gr.filter }} />
          </div>
        </Sequence>
      ) : null}
      {gr.defs}
      {gr.vignette}
      {/* The fade belongs to the moving host window, below every caption.
          The approved vertical master fades from y=680 through y=1280. */}
      {grade?.bottomGradient ? (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(to bottom, transparent 53.125%, rgba(0,0,0,0.6) 100%)' }} />
      ) : null}
      {on ? (
        <>
          <div style={{ position: 'absolute', inset: 0, borderRadius: view.r, background: `linear-gradient(135deg, rgba(255,255,255,${(0.16 * glass).toFixed(3)}), rgba(255,255,255,0) 44%)` }} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: view.r, boxShadow: `inset 0 1px 0 rgba(255,255,255,${(0.3 * glass).toFixed(3)})` }} />
        </>
      ) : null}
    </div>
  );
};
