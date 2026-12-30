export interface RmxKeyframe {
  frame: number;
  value: number;
  ease?: 'linear' | 'hold' | 'easeIn' | 'easeOut' | 'easeInOut' | 'spring';
}

export interface RmxTrack {
  target: string;
  property: 'x' | 'y' | 'rotation' | 'scaleX' | 'scaleY' | 'opacity';
  keyframes: RmxKeyframe[];
}

export interface RmxAnimation {
  duration: number;
  fps?: number;
  loop?: 'loop' | 'oneShot';
  tracks: RmxTrack[];
}

export interface RmxNode {
  id: string;
  type: 'group' | 'rect' | 'ellipse' | 'path' | 'image' | 'text' | 'emitter';
  x?: number;
  y?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
  width?: number;
  height?: number;
  cornerRadius?: number;
  d?: string;
  trimStart?: number;
  trimEnd?: number;
  text?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  align?: CanvasTextAlign;
  rate?: number;
  speed?: number;
  spread?: number;
  gravity?: number;
  life?: number;
  colors?: string[];
  fill?: string | { type: 'linear' | 'radial'; x1?: number; y1?: number; x2?: number; y2?: number; r?: number; stops: [number, string][] };
  stroke?: { paint: string; width?: number; cap?: CanvasLineCap };
  asset?: string;
  src?: string;
  children?: RmxNode[];
}

export interface RmxConstraint {
  id: string;
  type: 'pointerFollow' | 'ik2' | 'springBone';
  target: string;
  anchorX: number;
  anchorY: number;
  maxDistance: number;
  stiffness?: number;
  damping?: number;
  lowerId?: string;
  len1?: number;
  len2?: number;
}

export interface RmxStateDef {
  animation?: string;
  type?: 'blend1d';
  input?: string;
  stops?: Array<{ value: number; animation: string }>;
}

export interface RmxScene {
  rmx: string;
  artboard: { name?: string; width: number; height: number; defaultStateMachine?: string };
  assets?: Record<string, { type: 'image'; file: string }>;
  nodes: RmxNode[];
  constraints?: RmxConstraint[];
  animations: Record<string, RmxAnimation>;
  stateMachines?: Record<
    string,
    {
      inputs?: Record<string, { type: 'number' | 'bool' | 'trigger'; default?: number | boolean }>;
      layers?: Array<{
        name: string;
        entry: string;
        states: Record<string, RmxStateDef>;
        transitions?: Array<{
          from: string;
          to: string;
          exitTime?: number;
          condition?: { input: string; op?: 'eq' | 'neq' | 'gt' | 'lt'; value?: number | boolean };
        }>;
      }>;
      listeners?: Array<{ target: string; event: 'click'; action: 'trigger'; input: string }>;
    }
  >;
}

export interface PresetMeta {
  id: string;
  title: string;
  category: 'Interactive' | 'Mascot' | 'Blend1D' | 'UI';
  description: string;
  tags: string[];
  scene: RmxScene;
}

export const RMX_PRESETS: PresetMeta[] = [
  {
    id: 'keycap',
    title: '3D Tactile Keycap',
    category: 'UI',
    description: 'Spring-loaded click trigger with floating idle loop and layered depth.',
    tags: ['Trigger', 'Spring', 'Listener'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'RenanceKeycap', width: 320, height: 320, defaultStateMachine: 'KeycapSM' },
      nodes: [
        {
          id: 'keycap_root',
          type: 'group',
          x: 160,
          y: 164,
          children: [
            { id: 'shadow', type: 'ellipse', x: 0, y: 96, width: 186, height: 30, fill: '#40000000' },
            { id: 'ledge', type: 'rect', x: 0, y: 12, width: 176, height: 176, cornerRadius: 44, fill: '#FF114EA8' },
            {
              id: 'key_face',
              type: 'group',
              x: 0,
              y: -8,
              children: [
                { id: 'face_base', type: 'rect', x: 0, y: 0, width: 176, height: 176, cornerRadius: 44, fill: '#FF2563EB', stroke: { paint: '#55FFFFFF', width: 5 } },
                { id: 'gloss', type: 'rect', x: 0, y: -66, width: 112, height: 14, cornerRadius: 7, fill: '#38FFFFFF' },
                { id: 'r_stem', type: 'rect', x: -24, y: 2, width: 24, height: 92, cornerRadius: 12, fill: '#FFFFFFFF' },
                { id: 'r_bowl', type: 'rect', x: 6, y: -18, width: 64, height: 52, cornerRadius: 24, stroke: { paint: '#FFFFFFFF', width: 20 } },
                { id: 'r_leg', type: 'rect', x: 18, y: 24, rotation: -0.52, width: 24, height: 54, cornerRadius: 12, fill: '#FFFFFFFF' },
              ],
            },
          ],
        },
      ],
      animations: {
        IdleFloat: {
          duration: 120,
          fps: 60,
          loop: 'loop',
          tracks: [
            {
              target: 'keycap_root',
              property: 'y',
              keyframes: [
                { frame: 0, value: 164, ease: 'easeInOut' },
                { frame: 60, value: 155, ease: 'easeInOut' },
                { frame: 120, value: 164 },
              ],
            },
          ],
        },
        KeyPress: {
          duration: 24,
          fps: 60,
          loop: 'oneShot',
          tracks: [
            {
              target: 'key_face',
              property: 'y',
              keyframes: [
                { frame: 0, value: -8 },
                { frame: 8, value: 8, ease: 'spring' },
                { frame: 24, value: -8 },
              ],
            },
          ],
        },
      },
      stateMachines: {
        KeycapSM: {
          inputs: { onPress: { type: 'trigger' } },
          layers: [
            {
              name: 'Main',
              entry: 'Idle',
              states: {
                Idle: { animation: 'IdleFloat' },
                Pressed: { animation: 'KeyPress' },
              },
              transitions: [
                { from: 'Idle', to: 'Pressed', condition: { input: 'onPress' } },
                { from: 'Pressed', to: 'Idle', exitTime: 100 },
              ],
            },
          ],
          listeners: [{ target: 'face_base', event: 'click', action: 'trigger', input: 'onPress' }],
        },
      },
    },
  },
  {
    id: 'eyes',
    title: 'Pointer Eye Tracker',
    category: 'Interactive',
    description: 'Real-time pointerFollow constraints with natural blinking state loop.',
    tags: ['pointerFollow', 'Blink', 'Constraints'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'EyeTracker', width: 320, height: 320, defaultStateMachine: 'TrackSM' },
      nodes: [
        { id: 'face', type: 'ellipse', x: 160, y: 160, width: 220, height: 220, fill: '#FF2563EB' },
        { id: 'eye_l', type: 'ellipse', x: 116, y: 144, width: 54, height: 54, fill: '#FFFFFFFF' },
        { id: 'eye_r', type: 'ellipse', x: 204, y: 144, width: 54, height: 54, fill: '#FFFFFFFF' },
        { id: 'pupil_l', type: 'ellipse', x: 116, y: 144, width: 24, height: 24, fill: '#FF0F172A' },
        { id: 'pupil_r', type: 'ellipse', x: 204, y: 144, width: 24, height: 24, fill: '#FF0F172A' },
        { id: 'smile', type: 'rect', x: 160, y: 210, width: 48, height: 10, cornerRadius: 5, fill: '#88FFFFFF' },
      ],
      constraints: [
        { id: 'look_l', type: 'pointerFollow', target: 'pupil_l', anchorX: 116, anchorY: 144, maxDistance: 12 },
        { id: 'look_r', type: 'pointerFollow', target: 'pupil_r', anchorX: 204, anchorY: 144, maxDistance: 12 },
      ],
      animations: {
        Blink: {
          duration: 180,
          fps: 60,
          loop: 'loop',
          tracks: [
            {
              target: 'eye_l',
              property: 'scaleY',
              keyframes: [
                { frame: 0, value: 1, ease: 'hold' },
                { frame: 166, value: 1, ease: 'easeInOut' },
                { frame: 173, value: 0.08, ease: 'easeInOut' },
                { frame: 180, value: 1 },
              ],
            },
            {
              target: 'eye_r',
              property: 'scaleY',
              keyframes: [
                { frame: 0, value: 1, ease: 'hold' },
                { frame: 166, value: 1, ease: 'easeInOut' },
                { frame: 173, value: 0.08, ease: 'easeInOut' },
                { frame: 180, value: 1 },
              ],
            },
          ],
        },
      },
      stateMachines: {
        TrackSM: {
          layers: [{ name: 'Blink', entry: 'Idle', states: { Idle: { animation: 'Blink' } }, transitions: [] }],
        },
      },
    },
  },
  {
    id: 'mood',
    title: 'BlendState1D Mood Orb',
    category: 'Blend1D',
    description: 'Smoothly interpolate between Calm and Excited animations from a single float input.',
    tags: ['Blend1D', 'Data Binding', 'State Machine'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'BlendMood', width: 320, height: 320, defaultStateMachine: 'MoodSM' },
      nodes: [
        { id: 'halo', type: 'ellipse', x: 160, y: 160, width: 210, height: 210, fill: '#223B82F6' },
        { id: 'orb', type: 'ellipse', x: 160, y: 160, width: 152, height: 152, fill: '#FF2563EB' },
        { id: 'core', type: 'ellipse', x: 160, y: 152, width: 84, height: 84, fill: '#5593C5FD' },
      ],
      animations: {
        Calm: {
          duration: 120,
          fps: 60,
          loop: 'loop',
          tracks: [
            { target: 'orb', property: 'scaleX', keyframes: [{ frame: 0, value: 0.88, ease: 'easeInOut' }, { frame: 60, value: 0.94, ease: 'easeInOut' }, { frame: 120, value: 0.88 }] },
            { target: 'orb', property: 'scaleY', keyframes: [{ frame: 0, value: 0.88, ease: 'easeInOut' }, { frame: 60, value: 0.94, ease: 'easeInOut' }, { frame: 120, value: 0.88 }] },
          ],
        },
        Excited: {
          duration: 60,
          fps: 60,
          loop: 'loop',
          tracks: [
            { target: 'orb', property: 'scaleX', keyframes: [{ frame: 0, value: 1.12, ease: 'easeInOut' }, { frame: 30, value: 1.24, ease: 'easeInOut' }, { frame: 60, value: 1.12 }] },
            { target: 'orb', property: 'scaleY', keyframes: [{ frame: 0, value: 1.18, ease: 'easeInOut' }, { frame: 30, value: 1.02, ease: 'easeInOut' }, { frame: 60, value: 1.18 }] },
            { target: 'orb', property: 'y', keyframes: [{ frame: 0, value: 160, ease: 'easeInOut' }, { frame: 30, value: 132, ease: 'easeInOut' }, { frame: 60, value: 160 }] },
          ],
        },
      },
      stateMachines: {
        MoodSM: {
          inputs: { mood: { type: 'number', default: 0.5 } },
          layers: [
            {
              name: 'MoodBlend',
              entry: 'Blend',
              states: {
                Blend: {
                  type: 'blend1d',
                  input: 'mood',
                  stops: [
                    { value: 0, animation: 'Calm' },
                    { value: 1, animation: 'Excited' },
                  ],
                },
              },
              transitions: [],
            },
          ],
        },
      },
    },
  },
  {
    id: 'flame',
    title: 'Streak Flame + Sparks',
    category: 'Mascot',
    description: 'Layered Bézier vector flame with built-in zero-dep particle emitter.',
    tags: ['Particles', 'Path', 'Loop'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'StreakFlame', width: 320, height: 320, defaultStateMachine: 'FlameSM' },
      nodes: [
        { id: 'sparks', type: 'emitter', x: 160, y: 120, rate: 10, speed: 60, spread: 1.5, gravity: -20, life: 1.2, colors: ['#FFFFD54F', '#FFFF9600', '#FFFF5722'] },
        { id: 'outer_flame', type: 'path', x: 160, y: 244, d: 'M 0 -176 C 28 -132 72 -96 72 -56 C 72 -12 38 0 0 0 C -38 0 -72 -12 -72 -56 C -72 -96 -28 -132 0 -176 Z', fill: '#FFFF9600' },
        { id: 'inner_tongue', type: 'path', x: 160, y: 234, d: 'M 0 -102 C 16 -74 38 -56 38 -32 C 38 -8 20 0 0 0 C -20 0 -38 -8 -38 -32 C -38 -56 -16 -74 0 -102 Z', fill: '#FFFFF9C4' },
      ],
      animations: {
        Burn: {
          duration: 90,
          fps: 60,
          loop: 'loop',
          tracks: [
            { target: 'outer_flame', property: 'scaleY', keyframes: [{ frame: 0, value: 1, ease: 'easeInOut' }, { frame: 45, value: 1.08, ease: 'easeInOut' }, { frame: 90, value: 1 }] },
            { target: 'inner_tongue', property: 'scaleX', keyframes: [{ frame: 0, value: 1, ease: 'easeInOut' }, { frame: 45, value: 0.92, ease: 'easeInOut' }, { frame: 90, value: 1 }] },
          ],
        },
      },
      stateMachines: {
        FlameSM: {
          layers: [{ name: 'Burn', entry: 'Burning', states: { Burning: { animation: 'Burn' } }, transitions: [] }],
        },
      },
    },
  },
];

export function getPreset(id?: string | null): PresetMeta {
  return RMX_PRESETS.find((p) => p.id === id) ?? RMX_PRESETS[0];
}
