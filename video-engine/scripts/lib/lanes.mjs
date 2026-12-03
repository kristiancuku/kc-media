// Key rule: no element overlaps another, and everything that matters sits inside the
// Instagram + LinkedIn safe zone. The template places every element in a fixed lane
// (src/lanes.json); this check stops the build if any lane breaks the rule.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const LANES = JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/lanes.json'), 'utf8'));

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// the face (head) must be in the safe zone; the card/body may run down behind the platform UI
const face = (av) => ({x: av.cx - av.headR, y: av.faceY - av.headR * 1.3, w: av.headR * 2, h: av.headR * 2.55});
// everything the avatar occupies: the card plus the head popping out above it (+4% for the punch-in zoom)
const whole = (av) => { const f = face(av); const y = Math.min(f.y, av.y) - 0.04 * (av.y + av.h - f.y); return {x: av.x, y, w: av.w, h: av.y + av.h - y}; };

export function checkLanes(props) {
  const {safe, layouts} = LANES;
  const errors = [];
  const inSafe = (b) => b.x >= safe.x0 && b.x + b.w <= safe.x1 && b.y >= safe.y0 && b.y + b.h <= safe.y1;
  for (const name of new Set(props.scenes.map((s) => s.layout))) {
    const L = layouts[name];
    if (!L) { errors.push(`unknown layout "${name}"`); continue; }
    const boxes = Object.entries(L).map(([k, b]) => [k, k === 'avatar' ? whole(b) : b]);
    for (const [k, b] of boxes) if (!inSafe(k === 'avatar' ? face(L.avatar) : b)) errors.push(`${name}.${k} is outside the safe zone`);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++)
      if (hit(boxes[i][1], boxes[j][1])) errors.push(`${name}: ${boxes[i][0]} overlaps ${boxes[j][0]}`);
  }
  for (const s of props.scenes) {
    const t = s.title || {};
    if (s.layout !== 'explain' && !t.b && !s.headline) errors.push(`scene at ${s.start.toFixed(1)}s (${s.layout}) has no title`);
  }
  if (errors.length) { console.error('LAYOUT CHECK FAILED:\n - ' + errors.join('\n - ')); process.exit(2); }
  console.log('› layout check: no overlaps, all inside the IG + LinkedIn safe zone');
}
