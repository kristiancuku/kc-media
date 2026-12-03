// ElevenLabs text-to-speech with character timestamps (your cloned voice).
// Docs: https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
//
// Expressive by default: the same model family as the faceless videos (eleven_v4, then eleven_v3),
// with audio tags such as [warm, confident] in the text. Tags shape the delivery and are never
// shown in the captions. If a model is not available on the account, the next one is tried.
import fs from 'node:fs';

const FALLBACK = ['eleven_v4', 'eleven_v3', 'eleven_multilingual_v2'];

function settingsFor(model) {
  // v3/v4: stability 0.5 = "Natural" (0 = creative, 1 = robust/monotone)
  if (/^eleven_v[34]/.test(model)) return {stability: 0.5, similarity_boost: 0.8, use_speaker_boost: true};
  // v2: lower stability + some style so it does not read flat
  return {stability: 0.35, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true, speed: 1.0};
}

export async function tts({text, voiceId, modelId, apiKey, outMp3, log = console.log}) {
  const models = modelId ? [modelId, ...FALLBACK.filter((m) => m !== modelId)] : FALLBACK;
  let lastErr;
  for (const model of models) {
    // tags only make sense for v3/v4; strip them for older models
    const body = /^eleven_v[34]/.test(model) ? text : text.replace(/\[[^\]]*\]\s*/g, '');
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {'xi-api-key': apiKey, 'Content-Type': 'application/json'},
      body: JSON.stringify({text: body, model_id: model, voice_settings: settingsFor(model)}),
    });
    if (!r.ok) {
      lastErr = `ElevenLabs ${model} ${r.status}: ${(await r.text()).slice(0, 300)}`;
      // 4xx about the model -> try the next one; auth/quota errors -> stop
      if (r.status === 401 || r.status === 402 || r.status === 429) throw new Error(lastErr);
      log(lastErr, '→ trying next model');
      continue;
    }
    const j = await r.json();
    fs.writeFileSync(outMp3, Buffer.from(j.audio_base64, 'base64'));
    log('ElevenLabs model used:', model);
    return {words: charsToWords(j.alignment), model};
  }
  throw new Error(lastErr);
}

// Per-character timings -> per-word timings. Anything inside [ ] is an audio tag: skipped.
export function charsToWords(al) {
  const words = [];
  let cur = null;
  let inTag = false;
  al.characters.forEach((ch, i) => {
    if (ch === '[') { inTag = true; if (cur) { words.push(cur); cur = null; } return; }
    if (inTag) { if (ch === ']') inTag = false; return; }
    if (/\s/.test(ch)) { if (cur) { words.push(cur); cur = null; } return; }
    if (!cur) cur = {w: '', start: al.character_start_times_seconds[i], end: 0};
    cur.w += ch;
    cur.end = al.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return words;
}
