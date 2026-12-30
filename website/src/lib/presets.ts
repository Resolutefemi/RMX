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
    title: '3D Keyframe Switch',
    category: 'UI',
    description: 'Studio-lit mechanical macro switch with glowing #3084FF diamond and spring click trigger.',
    tags: ['3D Object', 'Trigger', 'Spring'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'KeyframeSwitch', width: 320, height: 320, defaultStateMachine: 'SwitchSM' },
      nodes: [
        {
          id: 'switch_3d',
          type: 'image',
          src: '/mascots/rmx-keyframe-button.jpg',
          x: 160,
          y: 160,
          width: 224,
          height: 224,
        },
      ],
      animations: {
        Idle: {
          duration: 60,
          fps: 60,
          loop: 'loop',
          tracks: [
            {
              target: 'switch_3d',
              property: 'y',
              keyframes: [{ frame: 0, value: 160 }],
            },
            {
              target: 'switch_3d',
              property: 'scaleX',
              keyframes: [{ frame: 0, value: 1 }],
            },
            {
              target: 'switch_3d',
              property: 'scaleY',
              keyframes: [{ frame: 0, value: 1 }],
            },
          ],
        },
        KeyPress: {
          duration: 18,
          fps: 60,
          loop: 'oneShot',
          tracks: [
            {
              target: 'switch_3d',
              property: 'y',
              keyframes: [
                { frame: 0, value: 160, ease: 'easeOut' },
                { frame: 5, value: 170, ease: 'easeOut' },
                { frame: 18, value: 160, ease: 'easeInOut' },
              ],
            },
            {
              target: 'switch_3d',
              property: 'scaleX',
              keyframes: [
                { frame: 0, value: 1, ease: 'easeOut' },
                { frame: 5, value: 0.965, ease: 'easeOut' },
                { frame: 18, value: 1, ease: 'easeInOut' },
              ],
            },
            {
              target: 'switch_3d',
              property: 'scaleY',
              keyframes: [
                { frame: 0, value: 1, ease: 'easeOut' },
                { frame: 5, value: 0.965, ease: 'easeOut' },
                { frame: 18, value: 1, ease: 'easeInOut' },
              ],
            },
          ],
        },
      },
      stateMachines: {
        SwitchSM: {
          inputs: { onPress: { type: 'trigger' } },
          layers: [
            {
              name: 'Main',
              entry: 'Idle',
              states: {
                Idle: { animation: 'Idle' },
                Pressed: { animation: 'KeyPress' },
              },
              transitions: [
                { from: 'Idle', to: 'Pressed', condition: { input: 'onPress' } },
                { from: 'Pressed', to: 'Idle', exitTime: 100 },
              ],
            },
          ],
          listeners: [{ target: 'switch_3d', event: 'click', action: 'trigger', input: 'onPress' }],
        },
      },
    },
  },
  {
    id: 'eyes',
    title: 'Renance Wave Mascot',
    category: 'Mascot',
    description: 'Real raccoon mascot with breathing idle loop and bouncy spring tap hop.',
    tags: ['Mascot', 'Trigger', 'Spring'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'RenanceWave', width: 320, height: 320, defaultStateMachine: 'MascotSM' },
      nodes: [
        { id: 'shadow', type: 'ellipse', x: 160, y: 266, width: 128, height: 22, fill: '#40000000' },
        { id: 'mascot', type: 'image', src: '/mascots/wave.webp', x: 160, y: 166, width: 196, height: 196 },
      ],
      animations: {
        IdleBreathe: {
          duration: 180,
          fps: 60,
          loop: 'loop',
          tracks: [
            {
              target: 'mascot',
              property: 'scaleY',
              keyframes: [
                { frame: 0, value: 1, ease: 'easeInOut' },
                { frame: 90, value: 1.022, ease: 'easeInOut' },
                { frame: 180, value: 1 },
              ],
            },
          ],
        },
        TapHop: {
          duration: 28,
          fps: 60,
          loop: 'oneShot',
          tracks: [
            {
              target: 'mascot',
              property: 'y',
              keyframes: [
                { frame: 0, value: 166 },
                { frame: 12, value: 132, ease: 'spring' },
                { frame: 28, value: 166 },
              ],
            },
          ],
        },
      },
      stateMachines: {
        MascotSM: {
          inputs: { onTap: { type: 'trigger' } },
          layers: [
            {
              name: 'Main',
              entry: 'Idle',
              states: {
                Idle: { animation: 'IdleBreathe' },
                Hop: { animation: 'TapHop' },
              },
              transitions: [
                { from: 'Idle', to: 'Hop', condition: { input: 'onTap' } },
                { from: 'Hop', to: 'Idle', exitTime: 100 },
              ],
            },
          ],
          listeners: [{ target: 'mascot', event: 'click', action: 'trigger', input: 'onTap' }],
        },
      },
    },
  },
  {
    id: 'mood',
    title: 'BlendState1D Jump',
    category: 'Blend1D',
    description: 'Smoothly blend the excited mascot between Calm breathing and Hype jumping.',
    tags: ['Blend1D', 'Mascot', 'State Machine'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'BlendMascot', width: 320, height: 320, defaultStateMachine: 'MoodSM' },
      nodes: [
        { id: 'shadow', type: 'ellipse', x: 160, y: 266, width: 128, height: 22, fill: '#40000000' },
        { id: 'mascot', type: 'image', src: '/mascots/excited-jump.webp', x: 160, y: 166, width: 196, height: 196 },
      ],
      animations: {
        Calm: {
          duration: 120,
          fps: 60,
          loop: 'loop',
          tracks: [
            { target: 'mascot', property: 'scaleX', keyframes: [{ frame: 0, value: 0.96, ease: 'easeInOut' }, { frame: 60, value: 1.0, ease: 'easeInOut' }, { frame: 120, value: 0.96 }] },
            { target: 'mascot', property: 'scaleY', keyframes: [{ frame: 0, value: 0.96, ease: 'easeInOut' }, { frame: 60, value: 1.0, ease: 'easeInOut' }, { frame: 120, value: 0.96 }] },
          ],
        },
        Excited: {
          duration: 60,
          fps: 60,
          loop: 'loop',
          tracks: [
            { target: 'mascot', property: 'scaleX', keyframes: [{ frame: 0, value: 1.04, ease: 'easeInOut' }, { frame: 30, value: 1.12, ease: 'easeInOut' }, { frame: 60, value: 1.04 }] },
            { target: 'mascot', property: 'scaleY', keyframes: [{ frame: 0, value: 1.08, ease: 'easeInOut' }, { frame: 30, value: 0.98, ease: 'easeInOut' }, { frame: 60, value: 1.08 }] },
            { target: 'mascot', property: 'y', keyframes: [{ frame: 0, value: 166, ease: 'easeInOut' }, { frame: 30, value: 132, ease: 'easeInOut' }, { frame: 60, value: 166 }] },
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
    title: 'Streak Flame Mascot',
    category: 'Mascot',
    description: 'High-energy streak mascot paired with live golden rising ember particles.',
    tags: ['Particles', 'Mascot', 'Loop'],
    scene: {
      rmx: '1.0',
      artboard: { name: 'StreakMascot', width: 320, height: 320, defaultStateMachine: 'FlameSM' },
      nodes: [
        { id: 'sparks', type: 'emitter', x: 160, y: 128, rate: 12, speed: 65, spread: 1.5, gravity: -20, life: 1.2, colors: ['#FFFFD54F', '#FFFF9600', '#FFFF5722'] },
        { id: 'shadow', type: 'ellipse', x: 160, y: 266, width: 126, height: 20, fill: '#40000000' },
        { id: 'mascot', type: 'image', src: '/mascots/flame.webp', x: 160, y: 166, width: 196, height: 196 },
      ],
      animations: {
        Burn: {
          duration: 160,
          fps: 60,
          loop: 'loop',
          tracks: [
            { target: 'mascot', property: 'scaleY', keyframes: [{ frame: 0, value: 1, ease: 'easeInOut' }, { frame: 80, value: 1.025, ease: 'easeInOut' }, { frame: 160, value: 1 }] },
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
