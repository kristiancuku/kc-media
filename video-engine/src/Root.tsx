import {Composition} from 'remotion';
import {KcVideo} from './KcVideo';
import type {Props} from './types';

const demo: Props = {
  width: 1080, height: 1920, fps: 30, durationInFrames: 150, captions: true, test: true,
  avatar: {shape: 'circle', position: 'bottom-left', size: 380},
  scenes: [{start: 0, end: 5, headline: 'Studio preview', sub: 'Run make.mjs to fill real props'}],
  words: [], brand: {accent: '#008BF6', dark: '#0d1822', light: '#f7faff', handle: '@kristiancuku'},
};

export const Root = () => (
  <Composition
    id="KcVideo"
    component={KcVideo as any}
    defaultProps={demo}
    width={1080} height={1920} fps={30} durationInFrames={150}
    calculateMetadata={({props}: {props: Props}) => ({
      durationInFrames: props.durationInFrames, width: props.width, height: props.height, fps: props.fps,
    })}
  />
);
