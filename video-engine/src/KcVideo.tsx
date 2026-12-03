import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender,
  interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import type {Avatar, Props, Scene, Word} from './types';
import {Studio} from './Studio';

/* ---------- fonts (Outfit for headlines, Inter for captions) ---------- */
const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [
      new FontFace('Outfit', `url(${staticFile('fonts/Outfit.ttf')})`),
      new FontFace('Inter', `url(${staticFile('fonts/Inter.ttf')})`),
    ];
    Promise.all(faces.map((f) => f.load().then((l) => document.fonts.add(l))))
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};

/* ---------- background scene: image with slow motion, or brand gradient ---------- */
const SceneBg: React.FC<{scene: Scene; frames: number; brand: Props['brand']}> = ({scene, frames, brand}) => {
  const f = useCurrentFrame();
  const t = f / Math.max(1, frames);
  const m = scene.motion ?? 'zoom-in';
  const scale = m === 'zoom-in' ? 1.04 + 0.12 * t : m === 'zoom-out' ? 1.16 - 0.12 * t : 1.12;
  const x = m === 'pan-left' ? 3 - 6 * t : m === 'pan-right' ? -3 + 6 * t : 0;
  const fade = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{opacity: fade}}>
      {scene.image ? (
        <Img src={staticFile(scene.image)}
          style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale}) translateX(${x}%)`}} />
      ) : (
        <AbsoluteFill style={{background: `linear-gradient(180deg, ${brand.dark} 0%, #12324f 60%, ${brand.accent} 140%)`}}>
          <AbsoluteFill style={{
            backgroundImage: 'radial-gradient(circle, rgba(0,139,246,.35) 2px, transparent 2.5px)',
            backgroundSize: '64px 64px', transform: `translateY(${-30 * t}px)`,
          }} />
        </AbsoluteFill>
      )}
      {/* legibility gradient */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,.05) 35%, rgba(0,0,0,.15) 55%, rgba(0,0,0,.7) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ---------- headline block (top third, inside Reels safe zone) ---------- */
const Headline: React.FC<{scene: Scene; brand: Props['brand']}> = ({scene, brand}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!scene.headline && !scene.sub) return null;
  const s = spring({frame: f - 4, fps, config: {damping: 200}});
  const s2 = spring({frame: f - 12, fps, config: {damping: 200}});
  return (
    <div style={{position: 'absolute', top: 250, left: 80, right: 140}}>
      <div style={{width: 90 * s, height: 8, background: brand.accent, borderRadius: 4, marginBottom: 28}} />
      {scene.headline && (
        <div style={{
          fontFamily: 'Outfit', fontWeight: 700, fontSize: 92, lineHeight: 1.02, color: '#fff',
          opacity: s, transform: `translateY(${(1 - s) * 40}px)`, textShadow: '0 4px 24px rgba(0,0,0,.35)',
        }}>{scene.headline}</div>
      )}
      {scene.sub && (
        <div style={{
          fontFamily: 'Inter', fontWeight: 500, fontSize: 40, lineHeight: 1.3, color: 'rgba(255,255,255,.9)',
          marginTop: 24, opacity: s2, transform: `translateY(${(1 - s2) * 30}px)`,
        }}>{scene.sub}</div>
      )}
    </div>
  );
};

/* ---------- captions: groups of up to 4 words, current word highlighted ---------- */
const Captions: React.FC<{words: Word[]; accent: string}> = ({words, accent}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  if (!words.length) return null;
  const groups: Word[][] = [];
  let g: Word[] = [];
  for (const w of words) {
    g.push(w);
    if (g.length === 4 || /[.,!?;:]$/.test(w.w)) { groups.push(g); g = []; }
  }
  if (g.length) groups.push(g);
  const cur = groups.find((gr, i) => t >= gr[0].start && t < (groups[i + 1]?.[0].start ?? gr[gr.length - 1].end + 0.4));
  if (!cur) return null;
  return (
    <div style={{position: 'absolute', top: 880, left: 70, right: 140, textAlign: 'center'}}>
      <span style={{
        fontFamily: 'Inter', fontWeight: 800, fontSize: 62, lineHeight: 1.45, color: '#fff',
        background: 'rgba(8,16,24,.72)', padding: '10px 26px', borderRadius: 22,
        boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone',
      }}>
        {cur.map((w, i) => (
          <span key={i} style={{color: t >= w.start && t < w.end + 0.05 ? accent : '#fff'}}>{w.w}{' '}</span>
        ))}
      </span>
    </div>
  );
};

/* ---------- avatar picture-in-picture ---------- */
const AvatarPip: React.FC<{avatar: Avatar; brand: Props['brand']; test?: boolean}> = ({avatar, brand, test}) => {
  const f = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const s = spring({frame: f - 6, fps, config: {damping: 14, mass: 0.7}});
  const size = avatar.size;
  const margin = 70;
  const bottomSafe = 430; // keeps clear of the Reels caption / buttons area
  const left = avatar.position.endsWith('left') ? margin : width - size - margin - 60;
  const top = avatar.position.startsWith('top') ? 220 : height - size - bottomSafe;
  const radius = avatar.shape === 'circle' ? '50%' : 36;
  const pulse = 1 + 0.025 * Math.sin(f / 5);
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size, transform: `scale(${s})`}}>
      <div style={{
        position: 'absolute', inset: -14, borderRadius: avatar.shape === 'circle' ? '50%' : 46,
        border: `6px solid ${brand.accent}`, opacity: 0.55, transform: `scale(${pulse})`,
      }} />
      <div style={{
        position: 'relative', width: '100%', height: '100%', borderRadius: radius, overflow: 'hidden',
        border: '6px solid #fff', boxShadow: '0 18px 50px rgba(0,0,0,.45)', background: brand.dark,
      }}>
        {avatar.src ? (
          <OffthreadVideo muted src={staticFile(avatar.src)} style={{
            width: '100%', height: '100%', objectFit: 'cover',
            objectPosition: `50% ${avatar.focusY ?? 30}%`, transform: `scale(${avatar.zoom ?? 1})`,
          }} />
        ) : (
          <AbsoluteFill style={{
            background: `radial-gradient(circle at 50% 35%, #2b5a85 0%, ${brand.dark} 75%)`,
            alignItems: 'center', justifyContent: 'center', flexDirection: 'column',
          }}>
            <div style={{fontFamily: 'Outfit', fontWeight: 700, fontSize: size * 0.3, color: '#fff', letterSpacing: 4}}>KC</div>
            {test && <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 22, color: brand.accent, letterSpacing: 4}}>AVATAR · TEST</div>}
          </AbsoluteFill>
        )}
      </div>
    </div>
  );
};

/* ---------- composition ---------- */
export const KcVideo: React.FC<Props> = (p) => {
  useFonts();
  if (p.template !== 'classic') return <Studio {...p} />;
  return <Classic {...p} />;
};

const Classic: React.FC<Props> = (p) => {
  const {fps, durationInFrames} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: p.brand.dark}}>
      {p.scenes.map((sc, i) => {
        const from = Math.round(sc.start * fps);
        const to = i === p.scenes.length - 1 ? durationInFrames : Math.round(p.scenes[i + 1].start * fps) + 10;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>
            <SceneBg scene={sc} frames={to - from} brand={p.brand} />
            <Headline scene={sc} brand={p.brand} />
          </Sequence>
        );
      })}
      {p.captions && <Captions words={p.words} accent={p.brand.accent} />}
      <AvatarPip avatar={p.avatar} brand={p.brand} test={p.test} />
      {p.brand.handle && (
        <div style={{position: 'absolute', top: 150, left: 80, fontFamily: 'Inter', fontWeight: 700, fontSize: 28,
          letterSpacing: 3, color: 'rgba(255,255,255,.85)'}}>{p.brand.handle}</div>
      )}
      {p.test && (
        <div style={{position: 'absolute', top: 150, right: 140, fontFamily: 'Inter', fontWeight: 800, fontSize: 24,
          letterSpacing: 3, color: '#111', background: '#ffd34d', padding: '6px 14px', borderRadius: 8}}>TEST RENDER</div>
      )}
      {p.audio && <Audio src={staticFile(p.audio)} />}
    </AbsoluteFill>
  );
};
