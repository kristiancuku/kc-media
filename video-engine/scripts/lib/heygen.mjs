// HeyGen: lip-sync your avatar to the ElevenLabs audio, then download the clip.
// Needs HEYGEN_API_KEY and an avatar_id. Endpoints per HeyGen API v2 docs
// (https://docs.heygen.com) - re-check them when the subscription is active.
import fs from 'node:fs';

const API = 'https://api.heygen.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(url, opts, apiKey) {
  const r = await fetch(url, {...opts, headers: {'X-Api-Key': apiKey, ...(opts.headers || {})}});
  const t = await r.text();
  if (!r.ok) throw new Error(`HeyGen ${r.status} ${url}: ${t}`);
  return JSON.parse(t);
}

export async function makeAvatarClip({apiKey, avatarId, audioPath, outMp4, background = '#0d1822', size = 720, log = console.log}) {
  // 1. upload the voice as an audio asset
  const up = await call('https://upload.heygen.com/v1/asset', {
    method: 'POST', headers: {'Content-Type': 'audio/mpeg'}, body: fs.readFileSync(audioPath),
  }, apiKey);
  const audioAssetId = up.data?.id;
  if (!audioAssetId) throw new Error('HeyGen upload: no asset id ' + JSON.stringify(up));
  log('heygen: audio uploaded', audioAssetId);

  // 2. generate a square clip of the avatar speaking that audio
  const gen = await call(`${API}/v2/video/generate`, {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      video_inputs: [{
        character: {type: 'avatar', avatar_id: avatarId, avatar_style: 'normal'},
        voice: {type: 'audio', audio_asset_id: audioAssetId},
        background: {type: 'color', value: background},
      }],
      dimension: {width: size, height: size},
    }),
  }, apiKey);
  const videoId = gen.data?.video_id;
  if (!videoId) throw new Error('HeyGen generate: no video_id ' + JSON.stringify(gen));
  log('heygen: rendering', videoId);

  // 3. poll until ready (max ~30 min)
  for (let i = 0; i < 180; i++) {
    await sleep(10000);
    const st = await call(`${API}/v1/video_status.get?video_id=${videoId}`, {method: 'GET'}, apiKey);
    const s = st.data?.status;
    if (s === 'completed') {
      const v = await fetch(st.data.video_url);
      fs.writeFileSync(outMp4, Buffer.from(await v.arrayBuffer()));
      log('heygen: downloaded', outMp4);
      return {videoId};
    }
    if (s === 'failed') throw new Error('HeyGen failed: ' + JSON.stringify(st.data?.error || st.data));
    if (i % 6 === 0) log('heygen: status', s);
  }
  throw new Error('HeyGen: timed out waiting for ' + videoId);
}
