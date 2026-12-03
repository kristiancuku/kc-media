#!/usr/bin/env node
// Build one video from videos/<id>/video.json
//   node scripts/make.mjs ../videos/<id>            full run: ElevenLabs voice + HeyGen avatar + render
//   node scripts/make.mjs ../videos/<id> --test     no API calls: silent voice, placeholder avatar
//   options: --voice <file.mp3>  use an existing recording (captions are estimated)
//            --no-render         prepare voice/avatar/props only
//            --force             ignore the cache and pay for voice/avatar again
// Env: ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, HEYGEN_API_KEY, HEYGEN_AVATAR_ID, CHROME_PATH (optional)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tts} from './lib/elevenlabs.mjs';
import {makeAvatarClip} from './lib/heygen.mjs';
import {audioSeconds, estimateWords, countWords} from './lib/timing.mjs';
import {checkLanes} from './lib/lanes.mjs';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => (args.indexOf(f) >= 0 ? args[args.indexOf(f) + 1] : null);
const videoDir = path.resolve(args.find((a) => !a.startsWith('--') && a !== opt('--voice')) || '');
const log = (...a) => console.log('›', ...a);

if (!fs.existsSync(path.join(videoDir, 'video.json'))) { console.error('No video.json in', videoDir); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(path.join(videoDir, 'video.json'), 'utf8'));
const env = (v) => (typeof v === 'string' && v.startsWith('ENV:') ? process.env[v.slice(4)] : v);
const id = spec.id || path.basename(videoDir);
const test = flag('--test');
const fps = spec.format?.fps ?? 30;

const runRel = `run/${id}`;                       // under public/
const runDir = path.join(ENGINE, 'public', runRel);
const cacheDir = path.join(videoDir, 'cache');
const outDir = path.join(videoDir, 'out');
for (const d of [runDir, cacheDir, outDir]) fs.mkdirSync(d, {recursive: true});

// ---------- 1. voice ----------
const script = spec.scenes.map((s) => s.say.trim()).join(' ');            // clean text (captions)
const spoken = spec.scenes.map((s) => (s.tone ? `[${s.tone}] ` : '') + s.say.trim()).join(' '); // with audio tags
const voiceId = env(spec.voice?.voice_id);
const voiceKey = crypto.createHash('sha1').update(JSON.stringify([spoken, voiceId, spec.voice?.model, 'tts-v2'])).digest('hex').slice(0, 12);
const meta = fs.existsSync(path.join(cacheDir, 'meta.json')) ? JSON.parse(fs.readFileSync(path.join(cacheDir, 'meta.json'))) : {};
const voiceMp3 = path.join(cacheDir, 'voice.mp3');
let words; let voiceMode;

if (opt('--voice')) {
  fs.copyFileSync(path.resolve(opt('--voice')), voiceMp3);
  words = estimateWords(script, audioSeconds(voiceMp3)); voiceMode = 'own recording, estimated captions';
} else if (test) {
  const secs = Math.max(4, countWords(script) / 2.6 + 0.8);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', secs.toFixed(2), '-q:a', '9', voiceMp3]);
  words = estimateWords(script, secs); voiceMode = 'test: silent, estimated captions';
} else if (!flag('--force') && meta.voiceKey === voiceKey && fs.existsSync(voiceMp3)) {
  words = JSON.parse(fs.readFileSync(path.join(cacheDir, 'words.json'))); voiceMode = 'cached ElevenLabs voice';
} else {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey || !voiceId) throw new Error('Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID (or run with --test / --voice file.mp3)');
  log('ElevenLabs: generating voice…');
  const res = await tts({text: spoken, voiceId, modelId: spec.voice?.model, apiKey, outMp3: voiceMp3, log});
  words = res.words;
  meta.voiceKey = voiceKey; meta.voiceModel = res.model; delete meta.avatarKey; voiceMode = `ElevenLabs ${res.model}`;
}
fs.writeFileSync(path.join(cacheDir, 'words.json'), JSON.stringify(words));
const seconds = audioSeconds(voiceMp3);
fs.copyFileSync(voiceMp3, path.join(runDir, 'voice.mp3'));
log(`voice: ${voiceMode}, ${seconds.toFixed(1)} s, ${words.length} words`);

// ---------- 2. avatar ----------
const avatarMp4 = path.join(cacheDir, 'avatar.mp4');
const avatarId = env(spec.avatar?.avatar_id);
let avatarSrc = '';
let avatarMode = 'placeholder';
if (!test && !opt('--voice') && process.env.HEYGEN_API_KEY && avatarId) {
  const avatarKey = voiceKey + ':' + avatarId;
  if (flag('--force') || meta.avatarKey !== avatarKey || !fs.existsSync(avatarMp4)) {
    await makeAvatarClip({apiKey: process.env.HEYGEN_API_KEY, avatarId, audioPath: voiceMp3, outMp4: avatarMp4,
      background: spec.avatar?.background || '#0d1822', log});
    meta.avatarKey = avatarKey; avatarMode = 'HeyGen';
  } else avatarMode = 'cached HeyGen clip';
  fs.copyFileSync(avatarMp4, path.join(runDir, 'avatar.mp4'));
  avatarSrc = `${runRel}/avatar.mp4`;
} else if (fs.existsSync(path.join(videoDir, 'avatar.mp4'))) {
  fs.copyFileSync(path.join(videoDir, 'avatar.mp4'), path.join(runDir, 'avatar.mp4'));
  avatarSrc = `${runRel}/avatar.mp4`; avatarMode = 'avatar.mp4 from the video folder';
}
fs.writeFileSync(path.join(cacheDir, 'meta.json'), JSON.stringify(meta, null, 1));
log('avatar:', avatarMode);

// ---------- 3. scenes: timings from the words, images into public/ ----------
const scenes = [];
let wi = 0;
for (const [i, s] of spec.scenes.entries()) {
  const start = i === 0 ? 0 : words[Math.min(wi, words.length - 1)].start - 0.15;
  wi += countWords(s.say);
  let image;
  if (s.image) {
    const ext = path.extname(s.image.split('?')[0]) || '.jpg';
    const dest = path.join(runDir, `scene${i + 1}${ext}`);
    if (/^https?:/.test(s.image)) fs.writeFileSync(dest, Buffer.from(await (await fetch(s.image)).arrayBuffer()));
    else fs.copyFileSync(path.resolve(videoDir, s.image), dest);
    image = `${runRel}/scene${i + 1}${ext}`;
  }
  const layout = s.layout || (i === 0 ? 'hook' : i === spec.scenes.length - 1 ? 'cta' : (image ? 'explain' : 'hook'));
  scenes.push({start: Math.max(0, start), end: 0, image, headline: s.headline, sub: s.sub, motion: s.motion,
    layout, title: s.title, label: s.label, emph: s.emph});
}
scenes.forEach((s, i) => (s.end = scenes[i + 1]?.start ?? seconds));

const props = {
  width: spec.format?.width ?? 1080, height: spec.format?.height ?? 1920, fps,
  durationInFrames: Math.ceil((seconds + (spec.tail ?? 0.6)) * fps),
  audio: `${runRel}/voice.mp3`,
  avatar: {
    backdrop: spec.avatar?.backdrop ? (fs.copyFileSync(path.resolve(videoDir, spec.avatar.backdrop), path.join(runDir, 'backdrop' + path.extname(spec.avatar.backdrop))), `${runRel}/backdrop${path.extname(spec.avatar.backdrop)}`) : undefined,
    src: avatarSrc, shape: spec.avatar?.shape ?? 'circle', position: spec.avatar?.position ?? 'bottom-left',
    size: spec.avatar?.size ?? 380, zoom: spec.avatar?.zoom, focusY: spec.avatar?.focusY,
  },
  scenes, words, captions: spec.captions !== false,
  brand: {accent: '#008BF6', dark: '#0d1822', light: '#f7faff', ...(spec.brand || {})},
  test: test || !avatarSrc,
  template: spec.template || 'studio',
  background: spec.background || 'studio',
};
checkLanes(props);
const propsFile = path.join(runDir, 'props.json');
fs.writeFileSync(propsFile, JSON.stringify(props, null, 1));
log('props:', path.relative(process.cwd(), propsFile));
if (flag('--no-render')) process.exit(0);

// ---------- 4. render with Remotion ----------
const outMp4 = path.join(outDir, `${id}.mp4`);
const browser = process.env.CHROME_PATH ? [`--browser-executable=${process.env.CHROME_PATH}`] : [];
const npx = (a) => execFileSync('npx', ['remotion', ...a, `--props=${propsFile}`, ...browser], {cwd: ENGINE, stdio: 'inherit'});
npx(['render', 'src/index.ts', 'KcVideo', outMp4, '--crf=20', '--log=error']);
npx(['still', 'src/index.ts', 'KcVideo', path.join(outDir, `${id}_cover.jpg`), `--frame=${Math.round(fps * 1.2)}`, '--log=error']);
log('done:', path.relative(process.cwd(), outMp4));
