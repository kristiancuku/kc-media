# Video engine — sfond + avatar në rreth/katror

Një video = një dosje `videos/<id>/` me `video.json` (+ `assets/` për imazhet).

```
video.json ──► ElevenLabs (zëri yt i klonuar + kohët e fjalëve)
           ──► HeyGen (avatari flet me atë audio, klip katror)
           ──► Remotion (sfondi: imazhe, lëvizje, tituj, titra + avatari PiP)
           ──► videos/<id>/out/<id>.mp4 + <id>_cover.jpg  (1080×1920, 30 fps)
```

## Si ta nisësh
- **GitHub (pa kompjuter):** Actions → *Video render* → Run workflow → shkruaj emrin e dosjes.
  `test` nuk thërret asnjë API (zë i heshtur, avatar provë). `full` përdor ElevenLabs + HeyGen.
  Videoja del te *Artifacts* i atij run-i (nuk futet në git).
- **Lokalisht:** `cd video-engine && npm ci && node scripts/make.mjs ../videos/<id> --test`
  - `--voice file.mp3` përdor një regjistrim ekzistues (titrat vlerësohen)
  - `--no-render` përgatit vetëm zërin/avatarin/props
  - `--force` paguan sërish zërin/avatarin edhe nëse janë në cache
  - `npm run studio` hap Remotion Studio për të parë/ndryshuar dizajnin

## Secrets (GitHub → Settings → Secrets and variables → Actions)
| Emri | Ku e gjen |
|---|---|
| `ELEVENLABS_API_KEY` | ElevenLabs → Profile → API keys |
| `ELEVENLABS_VOICE_ID` | ElevenLabs → Voices → zëri yt i klonuar → ID |
| `HEYGEN_API_KEY` | HeyGen → Settings → API (kur të kesh abonimin) |
| `HEYGEN_AVATAR_ID` | ID e avatarit tënd në HeyGen |

Pa `HEYGEN_*` videoja del me avatar provë ("KC · AVATAR TEST"). Mund të vendosësh edhe një
`avatar.mp4` në dosjen e videos dhe përdoret ai.

## video.json
```json
{
  "id": "2026-12-08_who-pays",
  "voice":  {"voice_id": "ENV:ELEVENLABS_VOICE_ID", "model": "eleven_multilingual_v2"},
  "avatar": {"avatar_id": "ENV:HEYGEN_AVATAR_ID", "shape": "circle", "position": "bottom-left", "size": 380},
  "brand":  {"accent": "#008BF6", "handle": "@kristiancuku"},
  "captions": true,
  "scenes": [
    {"say": "Teksti që thua në këtë skenë.", "image": "assets/foto.jpg", "headline": "Titulli", "sub": "Nëntitull", "motion": "zoom-in"}
  ]
}
```
- `say` i të gjitha skenave bashkohet në një skenar; çdo skenë fillon kur thuhet fjala e saj e parë.
- `image` (opsionale): skedar në dosjen e videos ose URL. Pa imazh → sfond gradient i brand-it.
- `motion`: `zoom-in`, `zoom-out`, `pan-left`, `pan-right`, `none`.
- `shape`: `circle` ose `square`; `position`: `bottom-left`, `bottom-right`, `top-left`, `top-right`.
- `zoom` / `focusY` (avatar): sa të afrohet fytyra brenda kornizës dhe ku të përqendrohet vertikalisht.
- Pozicionet respektojnë zonat e sigurta të Reels (poshtë ~430 px dhe djathtas lihen të lira).

## Kostot
Zëri dhe avatari ruhen në `videos/<id>/cache/` (dhe në cache të Actions). Nëse ndryshon vetëm
dizajnin, titujt ose imazhet, rirenderimi nuk paguan ElevenLabs/HeyGen. Ndryshimi i `say` ose i zërit
krijon audio dhe avatar të ri.

## HeyGen
`scripts/lib/heygen.mjs` ngarkon audion e ElevenLabs si asset, kërkon klipin katror të avatarit që flet atë
audio (sfond ngjyrë e thjeshtë, sepse rrethi e pret) dhe e shkarkon kur të jetë gati. Endpoint-et janë sipas
dokumentacionit API v2 të HeyGen; verifikoji me testin e parë pasi të aktivizohet abonimi, sidomos nëse
"Avatar IV/6" kërkon endpoint tjetër.
