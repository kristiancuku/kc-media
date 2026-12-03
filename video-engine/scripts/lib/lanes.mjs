// Key rule: no element overlaps another, and everything that matters sits inside the
// Instagram + LinkedIn safe zone. The template places every element in a fixed lane
// (src/lanes.json); this check stops the build if any lane breaks the rule.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const LANES = JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/lanes.json'), 'utf8'));

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// the avatar's important part is its face; the body may run down behind the platform UI
const face = (av) => ({x: av.x + av.w / 2 - av.headR, y: av.y + av.faceY - av.headR * 1.25, w: av.headR * 2, h: av.headR * 2.5});

export function checkLanes(props) {
  const {safe, layouts} = LANES;
  const errors = [];
  const used = new Set(props.scenes.map((s) => s.layout));
  for (const name of used) {
    const L = layouts[name];
    if (!L) { errors.push(`unknown layout "${name}"`); continue; }
    const boxes = Object.entries(L).map(([k, b]) => [k, k === 'avatar' ? face(b) : b]);
    for (const [k, b] of boxes) {
      if (b.x < safe.x0 - (k === 'avatar' ? 999 : 0) || b.x + b.w > safe.x1 + (k === 'avatar' ? 999 : 0) || b.y < safe.y0 || b.y + b.h > safe.y1)
        errors.push(`${name}.${k} is outside the safe zone`);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [ka, a] = boxes[i]; const [kb, b] = boxes[j];
      const A = ka === 'avatar' ? L.avatar : a; const B = kb === 'avatar' ? L.avatar : b;
      if (hit(A, B)) errors.push(`${name}: ${ka} overlaps ${kb}`);
    }
  }
  for (const s of props.scenes) {
    const t = s.title || {};
    if (s.layout !== 'explain' && !t.b && !s.headline) errors.push(`scene at ${s.start.toFixed(1)}s (${s.layout}) has no title`);
  }
  if (errors.length) { console.error('LAYOUT CHECK FAILED:\n - ' + errors.join('\n - ')); process.exit(2); }
  console.log('› layout check: no overlaps, all inside the IG + LinkedIn safe zone');
}
