export type Word = {w: string; start: number; end: number};
export type Scene = {
  start: number; end: number;          // seconds, from the voice timings
  image?: string;                      // file under public/ (copied by make.mjs)
  headline?: string; sub?: string;
  motion?: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'none';
  layout?: 'hook' | 'explain' | 'cta';
  title?: {k?: string; i?: string; b?: string};   // kicker / italic / bold accent word
  label?: string;                                    // strip under the media panel
  emph?: string[];                                   // key words: avatar punch-in + caption pop
};
export type Avatar = {
  src?: string;                        // public/ path of the HeyGen clip; empty = placeholder
  backdrop?: string;                   // public/ path of the image/video inside the avatar card
  shape: 'circle' | 'square';
  position: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  size: number;                        // px on a 1080-wide frame
  zoom?: number;                       // crop into the face (1 = none)
  focusY?: number;                     // 0..100, vertical focus of the crop
};
export type Props = {
  width: number; height: number; fps: number; durationInFrames: number;
  audio?: string;
  avatar: Avatar;
  scenes: Scene[];
  words: Word[];
  captions: boolean;
  brand: {accent: string; dark: string; light: string; handle?: string};
  test?: boolean;
  template?: 'studio' | 'classic';
  background?: string;               // 'studio' (default) or a public/ image or video path
};
