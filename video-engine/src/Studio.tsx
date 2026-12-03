// Template 1 "studio": large avatar at the start, split screen while explaining
// (media on top, captions at the seam, avatar panel at the bottom), large again for the CTA.
// Every element lives in a fixed lane from lanes.json (checked before render), so nothing
// ever overlaps and everything stays inside the Instagram + LinkedIn safe zone.
import React from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import LANES from './lanes.json';
import type {Props, Scene, Word} from './types';

type Box = {x: number; y: number; w: number; h: number};
type AvBox = Box & {faceY: number; headR: number; panel: boolean};
type LayoutName = 'hook' | 'explain' | 'cta';
const L = LANES.layouts as unknown as Record<LayoutName, {title?: Box; media?: Box; caption: Box; avatar: AvBox}>;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpAv = (a: AvBox, b: AvBox, t: number): AvBox => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t),
  faceY: lerp(a.faceY, b.faceY, t), headR: lerp(a.headR, b.headR, t), panel: t > 0.5 ? b.panel : a.panel,
});
const layoutOf = (s?: Scene): LayoutName => (s?.layout as LayoutName) || 'hook';
const LIGHT = '#4fb0ff';

/* ---------- background ---------- */
const Background: React.FC<{bg?: string}> = ({bg}) => {
  const f = useCurrentFrame();
  if (bg && bg !== 'studio') {
    const isVideo = /\.(mp4|mov|webm)$/i.test(bg);
    return (
      <AbsoluteFill>
        {isVideo ? <OffthreadVideo muted src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          : <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
        <AbsoluteFill style={{background: 'rgba(8,6,4,.45)'}} />
      </AbsoluteFill>
    );
  }
  const drift = Math.sin(f / 90) * 4;
  return (
    <AbsoluteFill style={{background: `radial-gradient(120% 70% at ${50 + drift}% 75%, #3a2a1e 0%, #17110d 55%, #0b0907 100%)`}}>
      <AbsoluteFill style={{background: 'radial-gradient(60% 30% at 50% 0%, rgba(255,214,170,.10) 0%, transparent 70%)'}} />
    </AbsoluteFill>
  );
};

/* ---------- avatar (placeholder figure until the HeyGen clip exists) ---------- */
const Figure: React.FC<{av: AvBox; test?: boolean}> = ({av, test}) => {
  const f = useCurrentFrame();
  const r = av.headR;
  const cx = av.w / 2;
  const breathe = 1 + 0.008 * Math.sin(f / 12);
  return (
    <div style={{position: 'absolute', inset: 0, transform: `scale(${breathe})`, transformOrigin: `${cx}px ${av.faceY}px`}}>
      {/* shoulders */}
      <div style={{position: 'absolute', left: cx - r * 2.3, width: r * 4.6, top: av.faceY + r * 1.05, bottom: -40,
        borderRadius: `${r * 1.6}px ${r * 1.6}px 0 0`, background: 'linear-gradient(180deg,#ece8e0,#cfc9bf)'}} />
      {/* neck */}
      <div style={{position: 'absolute', left: cx - r * 0.38, width: r * 0.76, top: av.faceY + r * 0.8, height: r * 0.5,
        background: '#6e5240', borderRadius: r * 0.2}} />
      {/* head */}
      <div style={{position: 'absolute', left: cx - r, top: av.faceY - r * 1.22, width: r * 2, height: r * 2.44,
        borderRadius: '50%', background: 'radial-gradient(circle at 50% 30%, #8a6a52 0%, #3d2c21 100%)'}} />
      {/* hair */}
      <div style={{position: 'absolute', left: cx - r * 1.02, top: av.faceY - r * 1.3, width: r * 2.04, height: r * 0.9,
        borderRadius: `${r}px ${r}px ${r * 0.3}px ${r * 0.3}px`, background: '#2b211a'}} />
      {test && <div style={{position: 'absolute', left: 0, right: 0, top: av.faceY - 14, textAlign: 'center',
        fontFamily: 'Inter', fontSize: Math.max(18, r * 0.2), letterSpacing: 3, color: 'rgba(255,255,255,.75)'}}>AVATARI</div>}
    </div>
  );
};

const AvatarLayer: React.FC<{av: AvBox; src?: string; focusY?: number; test?: boolean; enter: number}> = ({av, src, focusY, test, enter}) => (
  <div style={{position: 'absolute', left: av.x, top: av.y + (1 - enter) * 500, width: av.w, height: av.h, opacity: enter,
    overflow: 'hidden', borderRadius: av.panel ? '28px 28px 0 0' : 0,
    borderTop: av.panel ? '3px solid rgba(0,139,246,.7)' : '3px solid transparent',
    background: av.panel ? 'linear-gradient(180deg, rgba(20,14,10,.55), rgba(10,7,5,.85))' : 'transparent'}}>
    {src ? (
      <OffthreadVideo muted src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover',
        objectPosition: `50% ${focusY ?? 20}%`}} />
    ) : <Figure av={av} test={test} />}
  </div>
);

/* ---------- title: kicker / italic / bold accent word ---------- */
const fit = (text: string, max: number, perChar: number, width = 820) =>
  Math.min(max, Math.floor(width / Math.max(1, text.length * perChar)));

const Title: React.FC<{scene: Scene; box: Box; accent: string; op: number; rise: number}> = ({scene, box, accent, op, rise}) => {
  const t = scene.title || {b: scene.headline};
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, textAlign: 'center',
      opacity: op, transform: `translateY(${rise}px)`, overflow: 'hidden'}}>
      {t.k && <div style={{fontFamily: 'Inter', fontSize: fit(t.k, 30, 1.05), letterSpacing: '.42em', textTransform: 'uppercase',
        color: 'rgba(255,255,255,.85)', lineHeight: 1.2}}>{t.k}</div>}
      {t.i && <div style={{fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic', fontSize: fit(t.i, 74, 0.45),
        color: '#e9eef3', lineHeight: 1, marginTop: 22}}>{t.i}</div>}
      {t.b && <div style={{fontFamily: 'Outfit', fontWeight: 800, fontSize: fit(t.b, 150, 0.62), lineHeight: 0.95,
        color: accent, marginTop: 8, letterSpacing: '-.01em', whiteSpace: 'nowrap'}}>{t.b}</div>}
    </div>
  );
};

/* ---------- media panel (explain) ---------- */
const Media: React.FC<{scene: Scene; box: Box; accent: string; op: number; prog: number}> = ({scene, box, accent, op, prog}) => {
  const label = scene.label || scene.headline;
  const strip = label ? 76 : 0;
  const m = scene.motion ?? 'zoom-in';
  const scale = m === 'zoom-in' ? 1.03 + 0.08 * prog : m === 'zoom-out' ? 1.11 - 0.08 * prog : 1.08;
  const x = m === 'pan-left' ? 2 - 4 * prog : m === 'pan-right' ? -2 + 4 * prog : 0;
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, opacity: op,
      borderRadius: 26, overflow: 'hidden', background: '#0f1d2c', border: '2px solid rgba(0,139,246,.5)', boxSizing: 'border-box'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: strip, overflow: 'hidden'}}>
        {scene.image && <Img src={staticFile(scene.image)} style={{width: '100%', height: '100%', objectFit: 'cover',
          transform: `scale(${scale}) translateX(${x}%)`}} />}
      </div>
      {label && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: strip, display: 'flex',
        alignItems: 'center', justifyContent: 'center', background: '#0f1d2c', borderTop: `2px solid ${accent}`,
        fontFamily: 'Outfit', fontWeight: 700, fontSize: fit(label, 40, 0.52, 760), color: LIGHT, whiteSpace: 'nowrap'}}>{label}</div>}
    </div>
  );
};

/* ---------- captions: one line, ≤ captionMaxChars, current word lit ---------- */
const groupWords = (words: Word[], max: number) => {
  const groups: Word[][] = [];
  let g: Word[] = []; let len = 0;
  for (const w of words) {
    if (g.length && len + 1 + w.w.length > max) { groups.push(g); g = []; len = 0; }
    g.push(w); len += (len ? 1 : 0) + w.w.length;
    if (/[.!?]$/.test(w.w)) { groups.push(g); g = []; len = 0; }
  }
  if (g.length) groups.push(g);
  return groups;
};

const Captions: React.FC<{groups: Word[][]; y: number; box: Box}> = ({groups, y, box}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const cur = groups.find((gr, i) => t >= gr[0].start - 0.05 && t < (groups[i + 1]?.[0].start ?? gr[gr.length - 1].end + 0.5) - 0.05);
  if (!cur) return null;
  return (
    <div style={{position: 'absolute', left: box.x, width: box.w, top: y, height: box.h, display: 'flex',
      alignItems: 'center', justifyContent: 'center'}}>
      <span style={{fontFamily: 'Outfit', fontWeight: 700, fontSize: 56, color: '#fff', whiteSpace: 'nowrap',
        background: 'rgba(0,0,0,.55)', padding: '8px 18px', borderRadius: 12}}>
        {cur.map((w, i) => (
          <span key={i} style={{color: t >= w.start && t < w.end + 0.05 ? LIGHT : '#fff'}}>{w.w}{i < cur.length - 1 ? ' ' : ''}</span>
        ))}
      </span>
    </div>
  );
};

/* ---------- composition ---------- */
export const Studio: React.FC<Props> = (p) => {
  const f = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = f / fps;
  const idx = Math.max(0, p.scenes.findIndex((s, i) => t >= s.start && t < (p.scenes[i + 1]?.start ?? 1e9)));
  const sc = p.scenes[idx];
  const cur = layoutOf(sc);
  const prev = idx > 0 ? layoutOf(p.scenes[idx - 1]) : cur;
  const startF = Math.round(sc.start * fps);
  const endF = idx < p.scenes.length - 1 ? Math.round(p.scenes[idx + 1].start * fps) : durationInFrames;
  const local = f - startF;
  const tr = prev === cur ? 1 : spring({frame: local, fps, config: {damping: 200}, durationInFrames: 14});

  const av = lerpAv(L[prev].avatar, L[cur].avatar, tr);
  const capY = lerp(L[prev].caption.y, L[cur].caption.y, tr);
  const enter = spring({frame: f, fps, config: {damping: 18, mass: 0.8}});

  // content in the top lane: out for 6 frames before the next scene, in after 6 frames of this one
  const inOp = interpolate(local, [6, 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const outOp = idx < p.scenes.length - 1 ? interpolate(f, [endF - 6, endF], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const op = Math.min(inOp, outOp);
  const rise = (1 - inOp) * 24;
  const groups = React.useMemo(() => groupWords(p.words, LANES.captionMaxChars), [p.words]);

  return (
    <AbsoluteFill>
      <Background bg={p.background} />
      <AvatarLayer av={av} src={p.avatar.src} focusY={p.avatar.focusY} test={p.test} enter={enter} />
      {cur === 'explain'
        ? <Media scene={sc} box={L.explain.media!} accent={p.brand.accent} op={op} prog={local / Math.max(1, endF - startF)} />
        : <Title scene={sc} box={L[cur].title!} accent={p.brand.accent} op={op} rise={rise} />}
      {p.captions && <Captions groups={groups} y={capY} box={L[cur].caption} />}
      {p.audio && <Audio src={staticFile(p.audio)} />}
    </AbsoluteFill>
  );
};
