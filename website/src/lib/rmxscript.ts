import type { RmxAnimation, RmxConstraint, RmxNode, RmxScene, RmxTrack } from '@/lib/presets';

export interface CompileResult {
  ok: boolean;
  scene?: RmxScene;
  errors: string[];
  compileMs: number;
}

export const RMXSCRIPT_SAMPLES: Record<string, { label: string; code: string }> = {
  orbit: {
    label: 'bounce.rmxs',
    code: `// RMXScript v0.2 — real mascot & sprite animation
scene MascotBounce 320x320

shadow = ellipse(160, 266, 128, 22, "#40000000")
sparks = emitter(160, 120, 10, 62, "#FFFFD54F")
mascot = sprite(160, 166, 178, 178, "/mascots/excited-jump.webp")

state idle {
  mascot.y = wave(166, 14, 1)
  mascot.scaleX = wave(1.0, 0.04, 1)
  mascot.scaleY = wave(1.0, -0.04, 1)
  shadow.scaleX = wave(1.0, 0.14, 1)
}

state excited {
  mascot.y = wave(150, 32, 2)
  mascot.scaleX = wave(1.06, 0.12, 2)
  mascot.scaleY = wave(0.96, -0.12, 2)
  shadow.scaleX = wave(0.9, 0.24, 2)
}

on tap -> state excited
`,
  },
  tracker: {
    label: 'switch3d.rmxs',
    code: `// 3D Mechanical Keyframe Switch in RMXScript
scene KeyframeSwitch 320x320

btn = sprite(160, 160, 220, 220, "/mascots/rmx-keyframe-button.jpg")

state idle {
  btn.y = wave(160, 8, 1)
  btn.scaleX = wave(1.0, 0.02, 1)
  btn.scaleY = wave(1.0, 0.02, 1)
}

state pressed {
  btn.y = wave(170, 12, 2)
  btn.scaleX = wave(0.94, 0.06, 2)
  btn.scaleY = wave(0.94, 0.06, 2)
}

on tap -> state pressed
`,
  },
  flame: {
    label: 'streak.rmxs',
    code: `// Streak mascot & rising ember burst
scene StreakMascot 320x320

shadow = ellipse(160, 266, 124, 20, "#40000000")
embers = emitter(160, 140, 14, 72, "#FFFF9600")
mascot = sprite(160, 168, 184, 184, "/mascots/flame.webp")

state burn {
  mascot.y = wave(168, 10, 2)
  mascot.scaleY = wave(1.0, 0.05, 2)
  mascot.scaleX = wave(1.0, -0.04, 2)
}
`,
  },
};

function parseWaveArgs(raw: string): [number, number, number] | null {
  const parts = raw.split(',').map((s) => Number(s.trim()));
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return null;
  return [parts[0], parts[1], parts[2] ?? 1];
}

function buildWaveKeyframes(base: number, amp: number, cycles: number, duration = 120) {
  const c = Math.max(1, Math.min(6, Math.round(cycles)));
  const steps = c * 4;
  const kfs = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const frame = Math.round(t * duration);
    const value = Number((base + Math.sin(t * Math.PI * 2 * c) * amp).toFixed(3));
    kfs.push({ frame, value, ease: 'easeInOut' as const });
  }
  return kfs;
}

export function compileRmxScript(source: string): CompileResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const errors: string[] = [];
  let artName = 'RmxScriptScene';
  let artW = 320;
  let artH = 320;
  const nodes: RmxNode[] = [];
  const nodeIds = new Set<string>();
  const constraints: RmxConstraint[] = [];
  const animations: Record<string, RmxAnimation> = {};
  const transitions: Array<{ from: string; to: string; condition?: { input: string } }> = [];
  let currentState: string | null = null;
  let currentTracks: RmxTrack[] = [];

  const flushState = () => {
    if (currentState) {
      animations[currentState] = {
        duration: 120,
        fps: 60,
        loop: 'loop',
        tracks: currentTracks,
      };
      currentState = null;
      currentTracks = [];
    }
  };

  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const line = lines[i].trim();
    if (!line || line.startsWith('//') || line.startsWith('#')) continue;

    // scene Name 320x320
    const sceneMatch = line.match(/^scene\s+(\w+)\s+(\d+)x(\d+)$/);
    if (sceneMatch) {
      artName = sceneMatch[1];
      artW = Number(sceneMatch[2]);
      artH = Number(sceneMatch[3]);
      continue;
    }

    // Close state block
    if (line === '}') {
      if (!currentState) {
        errors.push(`Line ${lineNo}: Unexpected '}' outside state block.`);
      } else {
        flushState();
      }
      continue;
    }

    // state name {
    const stateMatch = line.match(/^(?:state|expr)\s+(\w+)\s*\{$/);
    if (stateMatch) {
      flushState();
      currentState = stateMatch[1];
      continue;
    }

    // inside state block: target.prop = wave(base, amp, cycles) | number
    if (currentState) {
      const propMatch = line.match(/^(\w+)\.(x|y|rotation|scaleX|scaleY|opacity)\s*=\s*(.+)$/);
      if (!propMatch) {
        errors.push(`Line ${lineNo}: Invalid statement inside state '${currentState}': ${line}`);
        continue;
      }
      const [, target, prop, expr] = propMatch;
      if (!nodeIds.has(target)) {
        errors.push(`Line ${lineNo}: Unknown node '${target}'.`);
        continue;
      }
      const waveMatch = expr.match(/^wave\(([^)]+)\)$/);
      if (waveMatch) {
        const args = parseWaveArgs(waveMatch[1]);
        if (!args) {
          errors.push(`Line ${lineNo}: wave(base, amp, cycles) requires numeric args.`);
          continue;
        }
        currentTracks.push({
          target,
          property: prop as RmxTrack['property'],
          keyframes: buildWaveKeyframes(args[0], args[1], args[2]),
        });
        continue;
      }
      const numVal = Number(expr);
      if (!Number.isNaN(numVal)) {
        currentTracks.push({
          target,
          property: prop as RmxTrack['property'],
          keyframes: [{ frame: 0, value: numVal }],
        });
        continue;
      }
      errors.push(`Line ${lineNo}: Unsupported expression '${expr}'. Try wave(base, amp, cycles) or a number.`);
      continue;
    }

    // node = sprite(x, y, w, h, "/path/to/img.webp")
    const spriteMatch = line.match(/^(\w+)\s*=\s*sprite\(([^)]+)\)$/);
    if (spriteMatch) {
      const [, id, rawArgs] = spriteMatch;
      const parts = rawArgs.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 5) {
        errors.push(`Line ${lineNo}: sprite(x, y, w, h, "/src") expects 5 arguments.`);
        continue;
      }
      nodeIds.add(id);
      nodes.push({
        id,
        type: 'image',
        x: Number(parts[0]) || 160,
        y: Number(parts[1]) || 160,
        width: Number(parts[2]) || 160,
        height: Number(parts[3]) || 160,
        src: parts[4],
      });
      continue;
    }

    // node = rect|ellipse(x, y, w, h, "#HEX")
    const shapeMatch = line.match(/^(\w+)\s*=\s*(rect|ellipse)\(([^)]+)\)$/);
    if (shapeMatch) {
      const [, id, type, rawArgs] = shapeMatch;
      const parts = rawArgs.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 5) {
        errors.push(`Line ${lineNo}: ${type}(x, y, w, h, "#HEX") expects 5 arguments.`);
        continue;
      }
      nodeIds.add(id);
      nodes.push({
        id,
        type: type as 'rect' | 'ellipse',
        x: Number(parts[0]) || 0,
        y: Number(parts[1]) || 0,
        width: Number(parts[2]) || 60,
        height: Number(parts[3]) || 60,
        cornerRadius: type === 'rect' ? 16 : undefined,
        fill: parts[4],
      });
      continue;
    }

    // node = emitter(x, y, rate, speed, "#HEX")
    const emMatch = line.match(/^(\w+)\s*=\s*emitter\(([^)]+)\)$/);
    if (emMatch) {
      const [, id, rawArgs] = emMatch;
      const parts = rawArgs.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
      nodeIds.add(id);
      nodes.push({
        id,
        type: 'emitter',
        x: Number(parts[0]) || 160,
        y: Number(parts[1]) || 160,
        rate: Number(parts[2]) || 8,
        speed: Number(parts[3]) || 60,
        spread: 1.4,
        gravity: -20,
        life: 1.2,
        colors: [parts[4] || '#FFFFD54F', '#FFFF9600'],
      });
      continue;
    }

    // follow node anchor(x, y) max(d)
    const followMatch = line.match(/^follow\s+(\w+)\s+anchor\(([^,]+),\s*([^)]+)\)\s+max\(([^)]+)\)$/);
    if (followMatch) {
      const [, target, ax, ay, maxD] = followMatch;
      if (!nodeIds.has(target)) {
        errors.push(`Line ${lineNo}: follow target '${target}' not defined.`);
        continue;
      }
      constraints.push({
        id: `follow_${target}`,
        type: 'pointerFollow',
        target,
        anchorX: Number(ax) || 0,
        anchorY: Number(ay) || 0,
        maxDistance: Number(maxD) || 12,
      });
      continue;
    }

    // on tap -> state name
    const onMatch = line.match(/^on\s+tap\s*->\s*state\s+(\w+)$/);
    if (onMatch) {
      transitions.push({ from: '*', to: onMatch[1], condition: { input: 'onTap' } });
      continue;
    }

    errors.push(`Line ${lineNo}: Unrecognized syntax: ${line}`);
  }

  if (currentState) {
    errors.push(`Unclosed state block '${currentState}'. Add a closing '}'.`);
  }

  const animKeys = Object.keys(animations);
  if (animKeys.length === 0) {
    animations.idle = { duration: 120, fps: 60, loop: 'loop', tracks: [] };
  }
  const states: Record<string, { animation: string }> = {};
  for (const k of Object.keys(animations)) {
    states[k] = { animation: k };
  }
  const entry = Object.keys(states)[0];

  const scene: RmxScene = {
    rmx: '1.0',
    artboard: { name: artName, width: artW, height: artH, defaultStateMachine: 'ScriptSM' },
    nodes,
    constraints,
    animations,
    stateMachines: {
      ScriptSM: {
        inputs: transitions.length ? { onTap: { type: 'trigger' } } : {},
        layers: [{ name: 'Main', entry, states, transitions }],
        listeners:
          transitions.length && nodes[0]
            ? [{ target: nodes[0].id, event: 'click', action: 'trigger', input: 'onTap' }]
            : [],
      },
    },
  };

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    ok: errors.length === 0,
    scene: errors.length === 0 ? scene : undefined,
    errors,
    compileMs: Number((t1 - t0).toFixed(2)),
  };
}

export function generateRmxScriptFromPrompt(prompt: string): string {
  const p = prompt.toLowerCase();
  const isRed = p.includes('red') || p.includes('angry') || p.includes('fire');
  const isGreen = p.includes('green') || p.includes('mint') || p.includes('success');
  const isGold = p.includes('gold') || p.includes('yellow') || p.includes('trophy') || p.includes('star');
  const isSquare = p.includes('square') || p.includes('rect') || p.includes('button') || p.includes('card') || p.includes('badge');
  const hasSparks = p.includes('spark') || p.includes('particle') || p.includes('confetti') || p.includes('fire') || p.includes('celebrat');
  const hasEyes = p.includes('eye') || p.includes('face') || p.includes('track') || p.includes('mascot') || p.includes('look');
  const isFast = p.includes('fast') || p.includes('excited') || p.includes('energy') || p.includes('jump') || p.includes('hop');
  const isCalm = p.includes('calm') || p.includes('slow') || p.includes('sleep') || p.includes('breath');

  const mainColor = isRed ? '#FFFF483C' : isGreen ? '#FF22C55E' : isGold ? '#FFFACC15' : '#FF3084FF';
  const sparkColor = isGold ? '#FFFFF59D' : isRed ? '#FFFF9600' : '#FF71FF19';
  const shape = isSquare ? 'rect' : 'ellipse';
  const freq = isFast ? 2 : isCalm ? 1 : 1;
  const amp = isFast ? 28 : isCalm ? 8 : 16;

  const lines: string[] = [
    `// Generated from prompt: "${prompt.trim()}"`,
    `scene PromptScene 320x320`,
    '',
    `shadow = ellipse(160, 266, 128, 22, "#33000000")`,
    `hero = ${shape}(160, 164, 152, 152, "${mainColor}")`,
  ];

  if (hasEyes) {
    lines.push(
      `eye_l = ellipse(130, 150, 38, 38, "#FFFFFFFF")`,
      `eye_r = ellipse(190, 150, 38, 38, "#FFFFFFFF")`,
      `pupil_l = ellipse(130, 150, 16, 16, "#FF0F172A")`,
      `pupil_r = ellipse(190, 150, 16, 16, "#FF0F172A")`,
    );
  } else {
    lines.push(`core = ${shape}(160, 152, 72, 72, "#55FFFFFF")`);
  }

  if (hasSparks) {
    lines.push(`sparks = emitter(160, 118, 12, 68, "${sparkColor}")`);
  }

  lines.push('');
  if (hasEyes) {
    lines.push(
      `follow pupil_l anchor(130, 150) max(9)`,
      `follow pupil_r anchor(190, 150) max(9)`,
      '',
    );
  }

  lines.push(
    `state idle {`,
    `  hero.y = wave(164, ${amp}, ${freq})`,
    `  hero.scaleX = wave(1.0, ${isFast ? 0.1 : 0.05}, ${freq})`,
    `  hero.scaleY = wave(1.0, ${isFast ? -0.1 : -0.05}, ${freq})`,
    `  shadow.scaleX = wave(1.0, 0.15, ${freq})`,
    `}`,
    '',
    `state tap {`,
    `  hero.y = wave(144, 34, 2)`,
    `  hero.scaleX = wave(1.08, 0.14, 2)`,
    `  hero.scaleY = wave(0.95, -0.14, 2)`,
    `}`,
    '',
    `on tap -> state tap`,
  );

  return lines.join('\n') + '\n';
}
