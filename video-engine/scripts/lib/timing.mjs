import {execFileSync} from 'node:child_process';

export function audioSeconds(file) {
  return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
}

// When there are no real timestamps (test mode / own recording), spread words over the duration by length.
export function estimateWords(text, seconds, lead = 0.3) {
  const ws = text.split(/\s+/).filter(Boolean);
  const weight = ws.map((w) => w.length + 2);
  const total = weight.reduce((a, b) => a + b, 0);
  const span = seconds - lead - 0.2;
  let t = lead;
  return ws.map((w, i) => { const d = (weight[i] / total) * span; const o = {w, start: t, end: t + d * 0.9}; t += d; return o; });
}

export const countWords = (s) => s.split(/\s+/).filter(Boolean).length;
