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
type AvBox = Box & {cx: number; faceY: number; headR: number};
type LayoutName = 'hook' | 'explain' | 'cta';
const L = LANES.layouts as unknown as Record<LayoutName, {title?: Box; media?: Box; caption: Box; avatar: AvBox}>;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpAv = (a: AvBox, b: AvBox, t: number): AvBox => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t),
  cx: lerp(a.cx, b.cx, t), faceY: lerp(a.faceY, b.faceY, t), headR: lerp(a.headR, b.headR, t),
});
const layoutOf = (s?: Scene): LayoutName => (s?.layout as LayoutName) || 'hook';
const LIGHT = '#4fb0ff';
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9À-ɏ]/g, '');

/* ---------- background: warm brown "glow glass", slow moving soft lights ---------- */
const Background: React.FC<{bg?: string}> = ({bg}) => {
  const f = useCurrentFrame();
  if (bg && bg !== 'studio') {
    const isVideo = /\.(mp4|mov|webm)$/i.test(bg);
    const style: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(40px) brightness(.55)', transform: 'scale(1.15)'};
    return (
      <AbsoluteFill>
        {isVideo ? <OffthreadVideo muted src={staticFile(bg)} style={style} /> : <Img src={staticFile(bg)} style={style} />}
      </AbsoluteFill>
    );
  }
  const s = (k: number, a: number) => Math.sin(f / k) * a;
  const blob = (x: number, y: number, size: number, rgb: string, a: number) => (
    <div style={{position: 'absolute', left: x - size * 0.8, top: y - size * 0.8, width: size * 1.6, height: size * 1.6,
      background: `radial-gradient(circle, rgba(${rgb},${a}) 0%, rgba(${rgb},${(a * 0.5).toFixed(2)}) 30%, transparent 62%)`}} />
  );
  return (
    <AbsoluteFill style={{background: '#120c08'}}>
      {blob(190 + s(70, 60), 430 + s(90, 50), 620, '214,150,90', 0.45)}
      {blob(930 + s(85, 50), 970 + s(60, 70), 700, '160,100,60', 0.40)}
      {blob(560 + s(100, 80), 1820 + s(75, 40), 760, '230,170,110', 0.35)}
      {blob(630 + s(55, 70), 130 + s(80, 40), 420, '255,210,160', 0.22)}
      <AbsoluteFill style={{background: 'linear-gradient(180deg,rgba(15,10,7,.35),rgba(15,10,7,.15) 50%,rgba(15,10,7,.35))'}} />
    </AbsoluteFill>
  );
};

/* ---------- avatar placeholder: waist-up presenter, both hands visible ---------- */
const Figure: React.FC<{av: AvBox; test?: boolean}> = ({av, test}) => {
  const f = useCurrentFrame();
  const r = av.headR; const cx = av.cx; const sh = av.faceY + r * 1.05;
  const gest = Math.sin(f / 9) * 6;
  return (
    <>
      <div style={{position: 'absolute', left: cx - r * 2.1, width: r * 4.2, top: sh, height: r * 4,
        borderRadius: `${r * 1.3}px ${r * 1.3}px ${r * 0.6}px ${r * 0.6}px`, background: 'linear-gradient(180deg,#ece8e0,#cfc9bf)'}} />
      <div style={{position: 'absolute', left: cx - r * 0.9, width: r * 1.8, top: sh, height: r * 3.2,
        background: 'linear-gradient(180deg,#1d2733,#141b24)', clipPath: 'polygon(0 0,50% 22%,100% 0,100% 100%,0 100%)'}} />
      <div style={{position: 'absolute', left: cx - r * 1.55, width: r * 1.25, top: sh + r * 1.9 + gest, height: r * 0.75,
        borderRadius: r * 0.4, background: '#7a5a46', transform: 'rotate(-18deg)'}} />
      <div style={{position: 'absolute', left: cx + r * 0.35, width: r * 1.25, top: sh + r * 1.75 - gest, height: r * 0.75,
        borderRadius: r * 0.4, background: '#7a5a46', transform: 'rotate(14deg)'}} />
      <div style={{position: 'absolute', left: cx - r * 0.38, width: r * 0.76, top: av.faceY + r * 0.8, height: r * 0.5, background: '#6e5240', borderRadius: r * 0.2}} />
      <div style={{position: 'absolute', left: cx - r, top: av.faceY - r * 1.22, width: r * 2, height: r * 2.44,
        borderRadius: '50%', background: 'radial-gradient(circle at 50% 30%, #8a6a52 0%, #3d2c21 100%)'}} />
      <div style={{position: 'absolute', left: cx - r * 1.02, top: av.faceY - r * 1.3, width: r * 2.04, height: r * 0.9,
        borderRadius: `${r}px ${r}px ${r * 0.3}px ${r * 0.3}px`, background: '#2b211a'}} />
      {test && <div style={{position: 'absolute', left: cx - 120, width: 240, top: av.faceY - 12, textAlign: 'center',
        fontFamily: 'Inter', fontSize: 20, letterSpacing: 3, color: 'rgba(255,255,255,.75)'}}>AVATARI</div>}
    </>
  );
};

/* ---------- avatar card: own backdrop, head pops out above it, body cut at the card bottom ---------- */
const AvatarCard: React.FC<{av: AvBox; src?: string; backdrop?: string; test?: boolean; enter: number; punch: number}> =
({av, src, backdrop, test, enter, punch}) => {
  const bottom = av.y + av.h;
  const headTop = av.faceY - av.headR * 1.35;
  const scale = 0.94 + 0.06 * punch;
  return (
    <AbsoluteFill style={{opacity: enter, transform: `translateY(${(1 - enter) * 260}px) scale(${scale})`,
      transformOrigin: `${av.cx}px ${bottom}px`}}>
      <div style={{position: 'absolute', left: av.x, top: av.y, width: av.w, height: av.h, borderRadius: 34, overflow: 'hidden',
        border: '2px solid rgba(0,139,246,.55)', boxShadow: '0 20px 60px rgba(0,0,0,.55)',
        background: 'radial-gradient(40% 35% at 18% 30%,rgba(255,196,120,.55),transparent 70%),radial-gradient(50% 60% at 85% 20%,rgba(120,170,230,.35),transparent 70%),linear-gradient(180deg,#2c3440,#151a21)'}}>
        {backdrop && (/\.(mp4|mov|webm)$/i.test(backdrop)
          ? <OffthreadVideo muted src={staticFile(backdrop)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          : <Img src={staticFile(backdrop)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />)}
      </div>
      {/* person layer: clipped only at the card's bottom, free above it (pop-out) */}
      <div style={{position: 'absolute', left: av.x, width: av.w, top: 0, height: bottom - 2, overflow: 'hidden',
        borderRadius: '0 0 32px 32px'}}>
        <div style={{position: 'absolute', left: -av.x, top: 0, width: 1080, height: 1920}}>
          {src ? (
            <OffthreadVideo muted transparent src={staticFile(src)} style={{position: 'absolute', left: av.cx - av.headR * 3.2,
              width: av.headR * 6.4, top: headTop, height: bottom - headTop, objectFit: 'cover', objectPosition: '50% 0%'}} />
          ) : <Figure av={av} test={test} />}
        </div>
      </div>
    </AbsoluteFill>
  );
};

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
const Media: React.FC<{scene: Scene; box: Box; accent: string; op: number; prog: number; slide: number}> = ({scene, box, accent, op, prog, slide}) => {
  const label = scene.label || scene.headline;
  const strip = label ? 76 : 0;
  const m = scene.motion ?? 'zoom-in';
  const scale = m === 'zoom-in' ? 1.03 + 0.08 * prog : m === 'zoom-out' ? 1.11 - 0.08 * prog : 1.08;
  const x = m === 'pan-left' ? 2 - 4 * prog : m === 'pan-right' ? -2 + 4 * prog : 0;
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, opacity: op,
      transform: `translateX(${(1 - slide) * 140}px)`, borderRadius: 26, overflow: 'hidden', background: '#0f1d2c', border: '2px solid rgba(0,139,246,.5)', boxSizing: 'border-box'}}>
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

const Captions: React.FC<{groups: Word[][]; y: number; box: Box; emph: Set<string>}> = ({groups, y, box, emph}) => {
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
          <React.Fragment key={i}><span style={{color: t >= w.start && t < w.end + 0.05 ? LIGHT : '#fff', display: 'inline-block',
            ...(emph.has(clean(w.w)) && t >= w.start && t < w.end + 0.15 ? {transform: 'scale(1.12)', margin: '0 .12em'} : {}), transformOrigin: '50% 60%'}}>{w.w}</span>{i < cur.length - 1 ? ' ' : ''}</React.Fragment>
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
  const emph = React.useMemo(() => new Set(p.scenes.flatMap((x) => [...(x.emph || []), ...((x.title?.b || '').split(/\s+/))]).map(clean).filter((w) => w.length > 2)), [p.scenes]);
  // motion 1: card punch-in at every scene change; motion 2: small zoom on key words
  const punch = spring({frame: local, fps, config: {damping: 12, mass: 0.6}});
  let pulse = 0;
  for (const w of p.words) {
    if (!emph.has(clean(w.w))) continue;
    const d = t - w.start; const len = w.end - w.start;
    if (d > -0.2 && d < len + 0.6) pulse = Math.max(pulse, interpolate(d, [-0.05, 0.12, len + 0.1, len + 0.5], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  }
  // motion 3: media slides in from the right
  const slide = spring({frame: local - 4, fps, config: {damping: 200}, durationInFrames: 16});

  return (
    <AbsoluteFill>
      <Background bg={p.background} />
      <AvatarCard av={av} src={p.avatar.src} backdrop={p.avatar.backdrop} test={p.test} enter={enter} punch={Math.min(1, punch) + 0.6 * pulse} />
      {cur === 'explain'
        ? <Media scene={sc} box={L.explain.media!} accent={p.brand.accent} op={op} prog={local / Math.max(1, endF - startF)} slide={slide} />
        : <Title scene={sc} box={L[cur].title!} accent={p.brand.accent} op={op} rise={rise} />}
      {p.captions && <Captions groups={groups} y={capY} box={L[cur].caption} emph={emph} />}
      {p.audio && <Audio src={staticFile(p.audio)} />}
    </AbsoluteFill>
  );
};
