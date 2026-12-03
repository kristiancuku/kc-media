// ElevenLabs text-to-speech with character timestamps (your cloned voice).
// Docs: https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
import fs from 'node:fs';

export async function tts({text, voiceId, modelId, apiKey, outMp3}) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {'xi-api-key': apiKey, 'Content-Type': 'application/json'},
    body: JSON.stringify({text, model_id: modelId || 'eleven_multilingual_v2'}),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${await r.text()}`);
  const j = await r.json();
  fs.writeFileSync(outMp3, Buffer.from(j.audio_base64, 'base64'));
  return charsToWords(j.alignment);
}

// Turn per-character timings into per-word timings.
export function charsToWords(al) {
  const words = [];
  let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) { words.push(cur); cur = null; } return; }
    if (!cur) cur = {w: '', start: al.character_start_times_seconds[i], end: 0};
    cur.w += ch;
    cur.end = al.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return words;
}
