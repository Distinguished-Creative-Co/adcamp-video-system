import React from 'react';
import { Img, staticFile } from 'remotion';
import { Ban, Calendar, Clock, DollarSign, Globe, MapPin, Megaphone, MessageCircle, Phone, Search, Star, ThumbsDown } from 'lucide-react';
import { CREME_DARK, GOLD, glow, ACCENT_ON_FOOTAGE, moneyColor } from '../vc/style';
import { SANS, accentFace, sansEms } from '../vc/fonts';
import { clipBox, drift, easeInOutCubic, easeOutCubic, markReach, pushCam, pushMaxFor, pushWindow, scrollStop, type Rect } from '../../methodology/layout';
import { AD_GIANT_CAPS, giantNumberLayout } from '../../methodology/adsafe';
import type { CaptionLook, Effect, Word } from '../../methodology/ReelConfig';
import { ArrowNote, CommentBox, CoverStory, ListTracker, NoteWall, QuoteCard } from './EffectsMore';

/**
 * EFFECTS: short motion graphics on full-screen shots, each anchored to the frames of the words
 * it illustrates. They live in the TOP BAND (x 160-920, y 130-650) where the face never sits, or
 * over the footage without covering the face, so the person stays on screen. Every colour and
 * font comes from the brand. Kinds:
 *   word-stamp     one spoken word slammed on like a rubber stamp
 *   giant-captions the spoken words, one at a time, huge, in place of the normal captions
 *   icon-strike    an icon with a line struck through it ("no ads", "no calls")
 *   page-scroll    a real screenshot of a long page scrolling in a browser frame; with a focus it scrolls to that part
 *                  and the camera pushes in on it
 *   live-markup    a real screenshot with a circle, underline or arrow drawn onto it, then the camera pushes in on it
 *   keycaps        keyboard keys pressed one after another, spelling a word
 *   receipt        a receipt printing a short list, one line per cue
 *   intertitle     a title card with one line of text
 *   counter        one big number under a loupe ring (it pops whole, never counts up)
 *   pie            a share drawn as a pie, with its label
 *   giant-number   a list number slammed in huge, in front of everything: the one effect that covers the face, briefly
 *   transition     at a picture join: a camera move (whip, zoom, spin), a warm flash, or a shape (iris, bars)
 * The three screenshot effects push in (pushCam, layout.ts) so the part that matters is readable on a phone; push: false
 * turns that off for one. Every other card breathes faintly while it holds (drift, layout.ts), so nothing reads as frozen.
 * Numbers and words on screen pass the same spoken-words guard as every other text. In a paid ad the top band is drawn
 * lower and smaller by VerticalReel, and giant captions and the giant number sit inside Meta's ad safe zone (adsafe.ts).
 */
const BAND = { x: 160, y: 130, w: 760, h: 520 } as const;
const ICONS = { megaphone: Megaphone, ban: Ban, calendar: Calendar, clock: Clock, dollar: DollarSign, globe: Globe, pin: MapPin,
  message: MessageCircle, phone: Phone, search: Search, star: Star, thumbsdown: ThumbsDown } as const;
export type IconName = keyof typeof ICONS;
const PLATE = 'rgba(20,21,26,0.86)';
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** in/out envelope shared by every card: ease in over `enter` frames, fade out over the last 8 */
const env = (lf: number, len: number, enter = 10) => ({ e: easeOutCubic(lf / enter), out: clamp01((len - lf) / 8) });

/** A top-band card. It breathes while it holds (drift). The screenshot cards don't: their zoom is their movement. No
 *  will-change layer here or on any drifting graphic: a layer keeps the raster scale it first met, so the same frame
 *  came out different rendered alone, in order or in parallel (measured 2026-11-10); without it every frame is
 *  pixel-identical however it is rendered. */
const Card: React.FC<{ lf: number; len: number; h?: number; children: React.ReactNode; pad?: number; still?: boolean }> = ({ lf, len, h = BAND.h, children, pad = 28, still = false }) => {
  const { e, out } = env(lf, len);
  const d = still ? { scale: 1, dy: 0 } : drift(lf);
  return (
    <div style={{ position: 'absolute', left: BAND.x, top: BAND.y, width: BAND.w, height: h, borderRadius: 30, background: PLATE,
      border: '1px solid rgba(255,255,255,0.14)', boxShadow: '0 28px 70px rgba(0,0,0,0.5)', overflow: 'hidden', padding: pad, boxSizing: 'border-box',
      opacity: e * out, transform: `translateY(${(1 - e) * -36 + d.dy}px) scale(${(0.96 + 0.04 * e) * d.scale})`, transformOrigin: '50% 0%' }}>
      {children}
    </div>
  );
};

const WordStamp: React.FC<{ fx: Extract<Effect, { kind: 'word-stamp' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const p = clamp01(lf / 7);
  const slam = p < 1 ? 1.7 - 0.7 * easeOutCubic(p) : 1 + 0.03 * Math.exp(-(lf - 7) / 4) * Math.sin((lf - 7) * 1.4);
  const out = clamp01((len - lf) / 8);
  const size = Math.min(170, 720 / (0.66 * Math.max(fx.word.length, 4)));
  return (
    <div style={{ position: 'absolute', left: BAND.x, top: BAND.y + 40, width: BAND.w, display: 'flex', justifyContent: 'center', opacity: clamp01(lf / 2) * out }}>
      <div style={{ transform: `rotate(${fx.tilt ?? -6}deg) scale(${slam})`, border: `10px solid ${ACCENT_ON_FOOTAGE}`, borderRadius: 18, padding: '6px 34px 2px',
        color: ACCENT_ON_FOOTAGE, fontFamily: SANS, fontWeight: 900, fontSize: size, letterSpacing: '0.02em', textTransform: 'uppercase',
        background: 'rgba(15,15,18,0.35)', boxShadow: `0 0 40px ${glow(0.35)}`, whiteSpace: 'nowrap' }}>{fx.word}</div>
    </div>
  );
};

/** the word being spoken now, huge; key words in the accent serif */
export const GiantCaptions: React.FC<{ words: Word[]; now: number; lf: number; len: number; look?: CaptionLook; paid?: boolean }> = ({ words, now, lf, len, look, paid = false }) => {
  const live = words.filter((w) => w.t && w.s <= now + 0.04);
  const w = live[live.length - 1];
  if (!w) return null;
  const pop = easeOutCubic(clamp01((now - w.s) * 30 / 4));
  const face = accentFace();
  const accent = !!(w.key ?? w.big);
  const text = w.t.replace(/[.,!?]+$/, '');
  const size = Math.min(paid ? 220 : accent ? 260 : 210, 820 / ((accent ? face.width : 0.62) * Math.max(text.length, 3)));
  return (
    <div style={{ position: 'absolute', left: 120, width: 840, top: paid ? AD_GIANT_CAPS.top : 1080, height: paid ? AD_GIANT_CAPS.h : 420, display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: clamp01((len - lf) / 6) }}>
      <span style={{ fontFamily: accent ? face.family : SANS, fontStyle: accent ? 'italic' : 'normal', fontWeight: accent ? face.weight : 900,
        fontSize: size, lineHeight: 1, color: moneyColor(text, look) ?? (accent ? ACCENT_ON_FOOTAGE : '#fff'), textTransform: accent ? 'none' : 'uppercase',
        transform: `scale(${0.7 + 0.3 * pop})`, textShadow: '0 6px 0 rgba(0,0,0,0.35), 0 12px 40px rgba(0,0,0,0.6)', whiteSpace: 'nowrap' }}>{text}</span>
    </div>
  );
};

const IconStrike: React.FC<{ fx: Extract<Effect, { kind: 'icon-strike' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const Icon = ICONS[fx.icon] ?? Ban;
  const strike = easeOutCubic(clamp01((lf - (fx.strikeAt ?? 10)) / 8));
  return (
    <Card lf={lf} len={len} h={420}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, paddingTop: 10 }}>
        <div style={{ position: 'relative', width: 230, height: 230 }}>
          <Icon size={230} color={CREME_DARK.ink} strokeWidth={1.6} />
          <svg width={230} height={230} viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0 }}>
            <line x1={10} y1={90} x2={10 + 80 * strike} y2={90 - 80 * strike} stroke={ACCENT_ON_FOOTAGE} strokeWidth={9} strokeLinecap="round" />
          </svg>
        </div>
        {fx.label ? <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, color: CREME_DARK.ink, textAlign: 'center' }}>{fx.label}</div> : null}
      </div>
    </Card>
  );
};

/** where a push stands at frame lf: the eased progress through its window, or none */
const NO_PUSH = { k: 1, tx: 0, ty: 0 };
type Cam = { k: number; tx: number; ty: number };
const pushAt = (lf: number, win: { a: number; b: number } | null, vw: number, vh: number, pic: Rect, box: Rect | null, kMax: number): Cam =>
  win && box ? pushCam(vw, vh, pic, box, easeInOutCubic((lf - win.a) / (win.b - win.a)), kMax) : NO_PUSH;
const camStyle = (P: Cam): React.CSSProperties =>
  ({ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, transform: `translate(${P.tx}px, ${P.ty}px) scale(${P.k})`, transformOrigin: '0 0' });
const SOURCE: React.CSSProperties = { fontFamily: SANS, fontSize: 18, lineHeight: '22px', height: 22, color: CREME_DARK.inkDim, marginTop: 8, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' };
/** A screenshot in the top band, shown whole at rest: as wide as the card allows, never taller than SHOT_H. The card
 *  is cut to the picture's height (a wide screenshot leaves no empty band), and a tall one stands in the middle of the
 *  card. The camera works on the whole card width, so a push into a tall phone screenshot fills the card. */
const SHOT_W = BAND.w - 40, SHOT_H = BAND.h - 70;
const shotFrame = (w: number, h: number) => {
  const s = Math.min(SHOT_W / w, SHOT_H / h);
  const dw = w * s, dh = h * s;
  return { s, dh, pic: { x: (SHOT_W - dw) / 2, y: 0, w: dw, h: dh } as Rect, kMax: pushMaxFor(w, dw) };
};

const PageScroll: React.FC<{ fx: Extract<Effect, { kind: 'page-scroll' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const viewW = BAND.w - 40;
  const sc = viewW / fx.w;
  const imgH = fx.h * sc;
  // the browser bar (46) and the source line (30) share the card with the page; a page shorter than that shows whole
  const viewH = Math.min(BAND.h - 116, imgH);
  const travel = Math.max(0, imgH - viewH);
  const f = fx.focus;
  // with a focus the page scrolls to it (its centre mid-view, as far as the page allows) in the first 40%, then the
  // camera pushes in on it and holds; without one it scrolls the whole page, as it always has
  const endY = f ? scrollStop(f.y, f.h, sc, viewH, travel) : -travel;
  const scrollEnd = f ? Math.max(20, Math.round(8 + (len - 22) * 0.4)) : len - 14;
  const t = clamp01((lf - 8) / Math.max(1, scrollEnd - 8));
  // to a focus: a softer landing (cubic), and the push starts as the scroll settles, so the two read as one move
  const y = endY * (f ? easeInOutCubic(t) : t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const view: Rect = { x: 0, y: 0, w: viewW, h: viewH };
  const box = f ? clipBox({ x: f.x * sc, y: f.y * sc + y, w: f.w * sc, h: f.h * sc }, view) : null;   // null until it scrolls into view
  const P = pushAt(lf, f && fx.push !== false ? pushWindow(scrollEnd - 3, len) : null, viewW, viewH, view, box, pushMaxFor(fx.w, viewW));
  return (
    <Card lf={lf} len={len} pad={20} h={viewH + 116} still>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 36, marginBottom: 10 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 13, height: 13, borderRadius: 7, background: 'rgba(255,255,255,0.28)' }} />)}
        <span style={{ flex: 1, marginLeft: 10, height: 30, borderRadius: 15, background: 'rgba(255,255,255,0.08)', color: CREME_DARK.inkDim,
          fontFamily: SANS, fontSize: 20, display: 'flex', alignItems: 'center', paddingLeft: 14, overflow: 'hidden', whiteSpace: 'nowrap' }}>{fx.url ?? ''}</span>
      </div>
      <div style={{ position: 'relative', width: viewW, height: viewH, overflow: 'hidden', borderRadius: 14, background: '#fff' }}>
        <div style={camStyle(P)}>
          <Img src={staticFile(fx.src)} style={{ position: 'absolute', left: 0, top: y, width: viewW, height: imgH }} />
        </div>
      </div>
      <div style={SOURCE}>{fx.source}</div>
    </Card>
  );
};

const LiveMarkup: React.FC<{ fx: Extract<Effect, { kind: 'live-markup' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const { s, dh, pic, kMax } = shotFrame(fx.w, fx.h);
  const draw = easeOutCubic(clamp01((lf - (fx.markAt ?? 14)) / 12));
  const m = fx.mark;
  const X = pic.x + m.x * s, Y = m.y * s, MW = m.w * s, MH = m.h * s;
  // once the mark is drawn the camera pushes in on it and everything its pen draws (markReach)
  const P = pushAt(lf, fx.push !== false ? pushWindow((fx.markAt ?? 14) + 10, len) : null, SHOT_W, dh, pic, clipBox(markReach(m.shape, X, Y, MW, MH), pic), kMax);
  const sw = (w: number) => w * Math.pow(P.k, -0.7);   // the pen grows a little with the push, never to a fat band
  return (
    <Card lf={lf} len={len} pad={20} h={dh + 70} still>
      <div style={{ position: 'relative', width: SHOT_W, height: dh, borderRadius: 12, overflow: 'hidden' }}>
        <div style={camStyle(P)}>
         <div style={{ position: 'absolute', left: pic.x, top: 0, width: pic.w, height: pic.h, borderRadius: 12, overflow: 'hidden' }}>{/* the pen stays on the picture */}
          <Img src={staticFile(fx.src)} style={{ position: 'absolute', left: 0, top: 0, width: pic.w, height: pic.h }} />
          <svg width={SHOT_W} height={dh} style={{ position: 'absolute', left: -pic.x, top: 0 }}>
            {m.shape === 'circle' ? (
              <ellipse cx={X + MW / 2} cy={Y + MH / 2} rx={MW / 2 + 14} ry={MH / 2 + 12} fill="none" stroke={ACCENT_ON_FOOTAGE} strokeWidth={sw(7)}
                pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} strokeLinecap="round" transform={`rotate(-4 ${X + MW / 2} ${Y + MH / 2})`} />
            ) : m.shape === 'underline' ? (
              <path d={`M ${X - 6} ${Y + MH + 10} Q ${X + MW / 2} ${Y + MH + 22} ${X + MW + 6} ${Y + MH + 8}`} fill="none" stroke={ACCENT_ON_FOOTAGE} strokeWidth={sw(8)}
                pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} strokeLinecap="round" />
            ) : (
              <g>
                <path d={`M ${X + MW + 90} ${Y - 70} Q ${X + MW + 70} ${Y + MH / 2} ${X + MW + 10} ${Y + MH / 2}`} fill="none" stroke={ACCENT_ON_FOOTAGE} strokeWidth={sw(8)}
                  pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} strokeLinecap="round" />
                <path d={`M ${X + MW + 30} ${Y + MH / 2 - 18} L ${X + MW + 8} ${Y + MH / 2} L ${X + MW + 30} ${Y + MH / 2 + 18}`} fill="none" stroke={ACCENT_ON_FOOTAGE}
                  strokeWidth={sw(8)} strokeLinecap="round" strokeLinejoin="round" opacity={draw > 0.95 ? 1 : 0} />
              </g>
            )}
          </svg>
         </div>
        </div>
      </div>
      <div style={SOURCE}>{fx.source}</div>
    </Card>
  );
};

/** A real screenshot with a highlighter swept across one line (same frame as live-markup). */
const Highlighter: React.FC<{ fx: Extract<Effect, { kind: 'highlighter' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const { s, dh, pic, kMax } = shotFrame(fx.w, fx.h);
  const sweep = easeOutCubic(clamp01((lf - (fx.markAt ?? 14)) / 10));
  const m = fx.mark;
  const X = pic.x + m.x * s, Y = m.y * s;
  // once the sweep lands the camera pushes in on the line
  const P = pushAt(lf, fx.push !== false ? pushWindow((fx.markAt ?? 14) + 8, len) : null, SHOT_W, dh, pic,
    clipBox({ x: X - 8, y: Y - 6, w: m.w * s + 16, h: m.h * s + 12 }, pic), kMax);
  return (
    <Card lf={lf} len={len} pad={20} h={dh + 70} still>
      <div style={{ position: 'relative', width: SHOT_W, height: dh, borderRadius: 12, overflow: 'hidden' }}>
        <div style={camStyle(P)}>
         <div style={{ position: 'absolute', left: pic.x, top: 0, width: pic.w, height: pic.h, borderRadius: 12, overflow: 'hidden' }}>
          <Img src={staticFile(fx.src)} style={{ position: 'absolute', left: 0, top: 0, width: pic.w, height: pic.h }} />
          <div style={{ position: 'absolute', left: X - pic.x - 4, top: Y - 2, width: (m.w * s + 8) * sweep, height: m.h * s + 4, background: ACCENT_ON_FOOTAGE,
            opacity: 0.5, borderRadius: 4, transform: 'skewX(-6deg)' }} />
         </div>
        </div>
      </div>
      <div style={SOURCE}>{fx.source}</div>
    </Card>
  );
};

const Keycaps: React.FC<{ fx: Extract<Effect, { kind: 'keycaps' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const keys = fx.keys.toUpperCase().split('');
  const size = Math.min(140, (BAND.w - 40) / Math.max(keys.length, 3) - 14);
  return (
    <Card lf={lf} len={len} h={300}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, height: '100%' }}>
        {keys.map((k, i) => {
          const at = 4 + 5 * i;
          const press = lf >= at && lf < at + 4 ? 1 : 0;
          const lit = lf >= at;
          return (
            <div key={i} style={{ width: size, height: size, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: lit ? ACCENT_ON_FOOTAGE : 'rgba(255,255,255,0.1)', color: lit ? GOLD.ink : CREME_DARK.ink, fontFamily: SANS, fontWeight: 800,
              fontSize: size * 0.5, boxShadow: press ? 'inset 0 4px 0 rgba(0,0,0,0.25)' : '0 8px 0 rgba(0,0,0,0.35)',
              transform: `translateY(${press ? 6 : 0}px)` }}>{k === ' ' ? '' : k}</div>
          );
        })}
      </div>
    </Card>
  );
};

const Receipt: React.FC<{ fx: Extract<Effect, { kind: 'receipt' }>; lf: number; len: number; from: number }> = ({ fx, lf, len, from }) => {
  const shown = fx.lines.filter((l) => from + lf >= l.at);
  const paperH = 140 + shown.length * 74;
  return (
    <div style={{ position: 'absolute', left: BAND.x + 80, top: BAND.y, width: BAND.w - 160, height: BAND.h, overflow: 'hidden', opacity: clamp01((len - lf) / 8) }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: -BAND.h + Math.min(BAND.h, paperH * easeOutCubic(clamp01(lf / 8)) + 40),
        height: BAND.h, background: '#FBF8F1', borderRadius: '0 0 6px 6px', boxShadow: '0 20px 50px rgba(0,0,0,0.45)', padding: '0 34px',
        boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 30, fontFamily: '"Courier New", monospace', color: '#222' }}>
        {fx.title ? <div style={{ fontSize: 38, fontWeight: 700, textAlign: 'center', borderBottom: '2px dashed #999', paddingBottom: 12, marginBottom: 10 }}>{fx.title}</div> : null}
        {shown.map((l, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 40, lineHeight: '74px', gap: 12 }}>
            <span>{l.t}</span>{l.value ? <span style={{ fontWeight: 700 }}>{l.value}</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
};

const Intertitle: React.FC<{ fx: Extract<Effect, { kind: 'intertitle' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const words = fx.text.trim().split(/\s+/);
  const last = words.pop() || '';
  const lines = words.join(' ');
  const size = Math.min(94, 603 / Math.max(sansEms(last), 1));
  const topSize = Math.min(51, 610 / Math.max(sansEms(lines), 1));
  const reveal = easeOutCubic(clamp01(lf / 9));
  const sweep = easeOutCubic(clamp01((lf - 5) / 11));
  const fade = clamp01((len - lf) / 7);
  return (
    <div style={{ position: 'absolute', top: BAND.y + 32, left: BAND.x, width: BAND.w,
      display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#fff',
      opacity: reveal * fade, transform: `translateY(${(1 - reveal) * 25}px)`, fontFamily: SANS }}>
      <div style={{ background: 'linear-gradient(115deg,#101729f5,#121621df)', padding: '24px 42px 35px',
        borderRadius: 24, textAlign: 'center', boxShadow: '0 16px 40px #0005', lineHeight: 1.07 }}>
        {lines && <div style={{ fontSize: topSize, fontWeight: 600, marginBottom: 6 }}>{lines}</div>}
        <div style={{ position: 'relative', display: 'inline-block', fontWeight: 900, fontSize: size,
          transform: `translateY(${(1 - reveal) * 14}px)` }}>
          {last}
          <div style={{ position: 'absolute', height: 8, left: 0, bottom: -11, width: '100%',
            transformOrigin: 'left', transform: `scaleX(${sweep}) rotate(-1deg)`, borderRadius: 5, background: ACCENT_ON_FOOTAGE }} />
        </div>
      </div>
    </div>
  );
};

const Counter: React.FC<{ fx: Extract<Effect, { kind: 'counter' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const ring = easeOutCubic(clamp01((lf - 4) / 12));
  const pop = easeOutCubic(clamp01((lf - 10) / 6));
  const size = Math.min(150, 560 / (0.6 * Math.max(fx.value.length, 2)));
  const tw = 0.6 * size * fx.value.length;
  const rx = tw / 2 + 50, ry = size * 0.78;                      // the loupe ring wraps the value, whatever its length
  return (
    <Card lf={lf} len={len}>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
        <div style={{ position: 'relative', width: rx * 2 + 40, height: ry * 2 + 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={rx * 2 + 40} height={ry * 2 + 40} style={{ position: 'absolute', inset: 0 }}>
            <ellipse cx={rx + 20} cy={ry + 20} rx={rx} ry={ry} fill="none" stroke={ACCENT_ON_FOOTAGE} strokeWidth={6} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ring} />
          </svg>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 1, color: ACCENT_ON_FOOTAGE, whiteSpace: 'nowrap', transform: `scale(${0.6 + 0.4 * pop})`,
            opacity: pop, textShadow: `0 0 40px ${glow(0.35)}` }}>{fx.value}</div>
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: CREME_DARK.ink, textAlign: 'center', maxWidth: 640, lineHeight: 1.15 }}>{fx.label}</div>
      </div>
    </Card>
  );
};

/** A list number ("1", "2") slammed in huge over everything for 12-45 frames. It covers the host on purpose, so it
 *  stays brief: overshoots in over 5 frames, settles with a small shake while a ring bursts out behind it and the
 *  footage dims, then punches out over the last 4. Brand sans, brand accent, inside the safe area. */
export const GiantNumber: React.FC<{ fx: Extract<Effect, { kind: 'giant-number' }>; lf: number; len: number; paid?: boolean }> = ({ fx, lf, len, paid = false }) => {
  const IN = 5;
  const backOut = (p: number) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const pop = lf < IN ? 0.25 + 0.75 * backOut(clamp01(lf / IN))
    : 1 + 0.045 * Math.exp(-(lf - IN) / 3) * Math.sin((lf - IN) * 1.9) + 0.03 * (lf - IN) / Math.max(1, len - IN);
  const outP = easeOutCubic(clamp01((lf - (len - 4)) / 4));
  const op = Math.min(1, (lf + 1) / 2) * (1 - outP);   // half there on its first frame, so the hand-off from the caption is never empty
  const ring = easeOutCubic(clamp01(lf / 10));
  // a single digit stands about 60% of the frame tall, a little left of center: clear of the right-edge buttons and the bottom 320px
  // (a paid ad: smaller and higher, inside Meta's ad safe zone)
  const { size, cx, cy } = giantNumberLayout(fx.value, paid);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(8,8,10,0.32)', opacity: op }} />
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: (1 - ring) * clamp01(lf / 2) }}>
        <circle cx={cx} cy={cy} r={220 + 640 * ring} fill="none" stroke={ACCENT_ON_FOOTAGE} strokeWidth={34 * (1 - ring) + 4} />
      </svg>
      <div style={{ position: 'absolute', left: cx - 540, top: cy - size / 2, width: 1080, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: op, transform: `scale(${pop * (1 + 0.35 * outP)})`, transformOrigin: '50% 50%' }}>
        <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 1, color: ACCENT_ON_FOOTAGE, letterSpacing: '-0.04em',
          WebkitTextStroke: '16px rgba(12,10,6,0.9)', paintOrder: 'stroke fill', whiteSpace: 'nowrap',
          textShadow: '0 22px 0 rgba(0,0,0,0.35), 0 40px 110px rgba(0,0,0,0.65)' } as React.CSSProperties}>{fx.value}</span>
      </div>
    </div>
  );
};

const Pie: React.FC<{ fx: Extract<Effect, { kind: 'pie' }>; lf: number; len: number }> = ({ fx, lf, len }) => {
  const sweep = easeOutCubic(clamp01((lf - 6) / 16)) * clamp01(fx.pct / 100);
  const a = sweep * 2 * Math.PI;
  const x = 50 + 40 * Math.sin(a), y = 50 - 40 * Math.cos(a);
  const path = sweep >= 0.999 ? 'M50 10 A40 40 0 1 1 49.99 10 Z' : `M50 50 L50 10 A40 40 0 ${sweep > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
  return (
    <Card lf={lf} len={len}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 34, height: '100%' }}>
        <svg width={300} height={300} viewBox="0 0 100 100" style={{ flex: 'none' }}>
          <circle cx={50} cy={50} r={40} fill="rgba(255,255,255,0.1)" />
          {sweep > 0 ? <path d={path} fill={ACCENT_ON_FOOTAGE} /> : null}
        </svg>
        <div>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: Math.min(110, 380 / (0.6 * Math.max((fx.value ?? `${fx.pct}%`).length, 3))), lineHeight: 1.05, whiteSpace: 'nowrap', color: ACCENT_ON_FOOTAGE, opacity: clamp01((lf - 14) / 6) }}>{fx.value ?? `${fx.pct}%`}</div>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 38, color: CREME_DARK.ink, lineHeight: 1.15 }}>{fx.label}</div>
        </div>
      </div>
    </Card>
  );
};

/** One top-band or over-footage effect at this frame (transitions are handled in TransitionLayer). */
export const EffectLayer: React.FC<{ fx: Effect; frame: number; words: Word[]; now: number; look?: CaptionLook; paid?: boolean }> = ({ fx, frame, words, now, look, paid = false }) => {
  if (fx.kind === 'transition') return null;
  const lf = frame - fx.in, len = fx.out - fx.in;
  switch (fx.kind) {
    case 'word-stamp': return <WordStamp fx={fx} lf={lf} len={len} />;
    case 'giant-captions': return <GiantCaptions words={words} now={now} lf={lf} len={len} look={look} paid={paid} />;
    case 'icon-strike': return <IconStrike fx={fx} lf={lf} len={len} />;
    case 'page-scroll': return <PageScroll fx={fx} lf={lf} len={len} />;
    case 'live-markup': return <LiveMarkup fx={fx} lf={lf} len={len} />;
    case 'keycaps': return <Keycaps fx={fx} lf={lf} len={len} />;
    case 'receipt': return <Receipt fx={fx} lf={lf} len={len} from={fx.in} />;
    case 'intertitle': return <Intertitle fx={fx} lf={lf} len={len} />;
    case 'counter': return <Counter fx={fx} lf={lf} len={len} />;
    case 'pie': return <Pie fx={fx} lf={lf} len={len} />;
    case 'highlighter': return <Highlighter fx={fx} lf={lf} len={len} />;
    case 'list-tracker': return <ListTracker fx={fx} lf={lf} len={len} />;
    case 'quote-card': return <QuoteCard fx={fx} lf={lf} len={len} />;
    case 'cover-story': return <CoverStory fx={fx} lf={lf} len={len} />;
    case 'note-wall': return <NoteWall fx={fx} lf={lf} len={len} paid={paid} />;
    case 'arrow-note': return <ArrowNote fx={fx} lf={lf} len={len} paid={paid} />;
    case 'comment-box': return <CommentBox fx={fx} lf={lf} len={len} />;
    default: return null;
  }
};

/**
 * The smallest scale that keeps footage under every corner of the 1080x1920 frame through a camera move about
 * (ox, oy): each corner, pushed out by the blur's reach, mapped back into the footage, must land inside it.
 * `left`/`right` are the footage's horizontal extent (a whip's edge streak widens it).
 */
const coverScale = (tx: number, deg: number, ox: number, oy: number, reach: number, left = 0, right = 1080): number => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  let need = 1;
  for (const [px, py] of [[-reach, -reach], [1080 + reach, -reach], [-reach, 1920 + reach], [1080 + reach, 1920 + reach]]) {
    const dx = px - ox - tx, dy = py - oy;
    const vx = dx * c + dy * s, vy = -dx * s + dy * c;            // the corner in the footage's own frame, before scale
    need = Math.max(need, vx < 0 ? vx / (left - ox) : vx / (right - ox), vy < 0 ? vy / -oy : vy / (1920 - oy));
  }
  return need;
};

const SPIN_MAX_SCALE = 1.25;   // a spin twists less for a face near an edge rather than push in further than this

/**
 * Camera transitions move the footage around a picture join, pivoting on the face (faceX, faceY) kept out of the
 * frame's outer quarter: returns a CSS transform, its origin and blur, plus the side a whip smears its edge onto (and
 * that streak's own extra blur). Every move scales just enough that the frame never shows.
 */
export const cameraMove = (fx: Extract<Effect, { kind: 'transition' }>, frame: number, faceX: number, faceY: number):
  { transform: string; origin: string; filter: string; streak?: 'left' | 'right'; streakBlur?: number } | null => {
  const ox = Math.min(810, Math.max(270, faceX)), oy = Math.min(1440, Math.max(480, faceY)), origin = `${ox}px ${oy}px`;
  if (fx.style === 'flash') {
    // a warm bright flash on the join, about 0.2 s, nothing moves
    const d = frame - fx.at;
    if (d < -2 || d > 4) return null;
    const k = d < 0 ? (d + 3) / 3 : 1 - d / 5;
    return { transform: '', origin, filter: `brightness(${(1 + 1.3 * k).toFixed(3)}) sepia(${(0.22 * k).toFixed(3)})` };
  }
  if (fx.style !== 'whip' && fx.style !== 'zoom' && fx.style !== 'spin') return null;
  const half = 6, d = frame - fx.at;
  if (d < -half || d > half) return null;
  const u = d < 0 ? (d + half) / half : 1 - d / half;          // 0 -> 1 into the join, 1 -> 0 out of it
  const k = u * u;
  const blur = 'blur(' + (14 * k).toFixed(1) + 'px)', reach = 3 * 14 * k;   // a blur fades the footage edge over about 3x its radius
  if (fx.style === 'whip') {
    // the footage slides 380 px and its outer edge streaks across the open side, the smear a real whip pan leaves. The
    // streak is never softer than 14*sqrt(k) px in all, so its stretched rows don't read as crisp stripes while the move's blur is light
    const soft = 14 * Math.sqrt(k), streakBlur = Math.sqrt(Math.max(0, soft * soft - (14 * k) ** 2));
    const tx = (d < 0 ? -1 : 1) * 380 * k, sc = coverScale(tx, 0, ox, oy, 3 * soft, tx > 0 ? -1080 : 0, tx > 0 ? 1080 : 2160);
    return { transform: `translateX(${tx.toFixed(1)}px) scale(${sc.toFixed(4)})`, origin, filter: blur, streak: tx > 0 ? 'left' : 'right', streakBlur };
  }
  if (fx.style === 'zoom') return { transform: `scale(${Math.max(1 + 0.35 * k, coverScale(0, 0, ox, oy, reach)).toFixed(4)})`, origin, filter: blur };
  // spin: up to 9 degrees, less when covering the corners at the peak would take a push past SPIN_MAX_SCALE
  const sign = d < 0 ? -1 : 1;
  let lo = 0, hi = 9;
  if (coverScale(0, sign * hi, ox, oy, 42) <= SPIN_MAX_SCALE) lo = hi;
  else for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (coverScale(0, sign * m, ox, oy, 42) <= SPIN_MAX_SCALE) lo = m; else hi = m; }
  const deg = sign * lo * k;
  return { transform: `rotate(${deg.toFixed(2)}deg) scale(${Math.max(1 + 0.18 * k, coverScale(0, deg, ox, oy, reach)).toFixed(4)})`, origin, filter: blur };
};

/** Shape transitions draw over the footage around a join, never over the face. */
export const ShapeTransition: React.FC<{ fx: Extract<Effect, { kind: 'transition' }>; frame: number; faceX: number; faceY: number }> = ({ fx, frame, faceX, faceY }) => {
  if (fx.style !== 'iris' && fx.style !== 'bars') return null;
  const half = 8, d = frame - fx.at;
  if (d < -half || d > half) return null;
  const u = d < 0 ? (d + half) / half : 1 - d / half;
  if (fx.style === 'iris') {
    const r = 1300 - 900 * easeOutCubic(u);                       // closes to a ring around the face, then opens
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs><mask id={`iris-${fx.at}`}><rect width={1080} height={1920} fill="white" /><circle cx={faceX} cy={faceY - 60} r={r} fill="black" /></mask></defs>
        <rect width={1080} height={1920} fill="#121317" mask={`url(#iris-${fx.at})`} />
        <circle cx={faceX} cy={faceY - 60} r={r} fill="none" stroke={ACCENT_ON_FOOTAGE} strokeWidth={10} />
      </svg>
    );
  }
  const bars = [80, 260, 440, 1440, 1620, 1800];                 // top and bottom bands, the face band stays clear
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {bars.map((y, i) => {
        const w = 1080 * easeOutCubic(clamp01(u * 1.6 - i * 0.08));
        return <div key={i} style={{ position: 'absolute', top: y - 80, height: 170, left: i % 2 ? 1080 - w : 0, width: w, background: i % 2 ? ACCENT_ON_FOOTAGE : '#121317' }} />;
      })}
    </div>
  );
};
