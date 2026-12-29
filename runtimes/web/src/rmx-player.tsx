'use client';

import { useEffect, useRef } from 'react';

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
  children?: RmxNode[];
}

export interface RmxConstraint {
  id: string;
  type: 'pointerFollow' | 'ik2';
  target: string;
  anchorX: number;
  anchorY: number;
  maxDistance: number;
  lowerId?: string;
  len1?: number;
  len2?: number;
}

export interface RmxScene {
  rmx: string;
  artboard: { width: number; height: number; defaultStateMachine?: string };
  assets?: Record<string, { type: 'image'; file: string }>;
  nodes: RmxNode[];
  constraints?: RmxConstraint[];
  animations: Record<string, RmxAnimation>;
  stateMachines?: Record<string, {
    inputs?: Record<string, { type: 'number' | 'bool' | 'trigger'; default?: number | boolean }>;
    layers?: Array<{
      name: string;
      entry: string;
      states: Record<string, {
        animation?: string;
        type?: 'blend1d';
        input?: string;
        stops?: Array<{ value: number; animation: string }>;
      }>;
      transitions?: Array<{
        from: string;
        to: string;
        exitTime?: number;
        condition?: { input: string; op?: 'eq' | 'neq' | 'gt' | 'lt'; value?: number | boolean };
      }>;
    }>;
    listeners?: Array<{ target: string; event: 'click'; action: 'trigger'; input: string }>;
  }>;
}

export async function loadRmxb(buffer: ArrayBuffer): Promise<{ scene: RmxScene; assetUrls: Record<string, string> }> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'RMXB') {
    throw new Error('Invalid RMXB magic header');
  }
  const manifestLen = view.getUint32(6, true);
  const compressed = bytes.slice(10, 10 + manifestLen);
  const ds = new DecompressionStream('deflate');
  const writer = ds.writable.getWriter();
  void writer.write(compressed);
  void writer.close();
  const manifestText = await new Response(ds.readable).text();
  const scene = JSON.parse(manifestText) as RmxScene;

  let offset = 10 + manifestLen;
  const assetCount = view.getUint16(offset, true);
  offset += 2;
  const assetUrls: Record<string, string> = {};
  const dec = new TextDecoder();
  for (let i = 0; i < assetCount; i++) {
    const nameLen = view.getUint16(offset, true);
    offset += 2;
    const name = dec.decode(bytes.slice(offset, offset + nameLen));
    offset += nameLen;
    const dataLen = view.getUint32(offset, true);
    offset += 4;
    const blob = new Blob([bytes.slice(offset, offset + dataLen)], { type: 'image/webp' });
    offset += dataLen;
    assetUrls[name] = URL.createObjectURL(blob);
  }
  return { scene, assetUrls };
}

export interface RmxPlayerProps {
  scene: RmxScene;
  assetBaseUrl?: string;
  assetOverrides?: Record<string, string>;
  inputs?: Record<string, number | boolean>;
  triggers?: Record<string, number>;
  data?: Record<string, string | number>;
  width?: number;
  height?: number;
  className?: string;
  onEvent?: (name: string) => void;
}

function evalEase(t: number, ease?: string): number {
  const c = Math.max(0, Math.min(1, t));
  if (ease === 'hold') return c < 1 ? 0 : 1;
  if (ease === 'easeIn') return c * c * c;
  if (ease === 'easeOut') return 1 - (1 - c) ** 3;
  if (ease === 'easeInOut') return c < 0.5 ? 4 * c * c * c : 1 - ((-2 * c + 2) ** 3) / 2;
  if (ease === 'spring') return 1 - Math.exp(-6 * c) * Math.cos(10 * c);
  return c;
}

function evalTrack(kfs: RmxKeyframe[], frame: number): number {
  if (kfs.length === 1 || frame <= kfs[0].frame) return kfs[0].value;
  if (frame >= kfs[kfs.length - 1].frame) return kfs[kfs.length - 1].value;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = b.frame - a.frame;
      const t = span <= 0 ? 0 : (frame - a.frame) / span;
      return a.value + (b.value - a.value) * evalEase(t, a.ease);
    }
  }
  return kfs[kfs.length - 1].value;
}

function toCssColor(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length === 8) {
    const a = parseInt(h.slice(0, 2), 16) / 255;
    const r = parseInt(h.slice(2, 4), 16);
    const g = parseInt(h.slice(4, 6), 16);
    const b = parseInt(h.slice(6, 8), 16);
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }
  return `#${h}`;
}

export function RmxPlayer({
  scene,
  assetBaseUrl = '',
  assetOverrides,
  inputs = {},
  triggers = {},
  data = {},
  width,
  height,
  className = '',
  onEvent,
}: RmxPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputsRef = useRef(inputs);
  const dataRef = useRef(data);
  const pendingTriggersRef = useRef<Set<string>>(new Set());
  const prevTriggersRef = useRef<Record<string, number>>({});
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  inputsRef.current = inputs;
  dataRef.current = data;

  useEffect(() => {
    for (const [k, count] of Object.entries(triggers)) {
      if ((prevTriggersRef.current[k] ?? 0) !== count) {
        prevTriggersRef.current[k] = count;
        pendingTriggersRef.current.add(k);
      }
    }
  }, [triggers]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadedImages = new Map<string, HTMLImageElement>();
    for (const [k, meta] of Object.entries(scene.assets ?? {})) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = assetOverrides?.[k] ?? (assetBaseUrl ? `${assetBaseUrl.replace(/\/$/, '')}/${meta.file}` : meta.file);
      loadedImages.set(k, img);
    }

    const smName = scene.artboard.defaultStateMachine;
    const sm = smName ? scene.stateMachines?.[smName] : undefined;
    const layerStates = (sm?.layers ?? []).map((layer) => ({
      layer,
      currentState: layer.entry,
      frame: 0,
    }));

    const boundsMap = new Map<string, { x: number; y: number; w: number; h: number }>();
    const particles = new Map<string, Array<{ x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string }>>();
    const spawnAcc = new Map<string, number>();
    let lastTs = performance.now();
    let raf = 0;

    const resolveText = (tpl: string) =>
      tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => String(dataRef.current[k] ?? ''));

    const drawNode = (node: RmxNode, overrides: Record<string, Record<string, number>>, dt: number) => {
      const ov = overrides[node.id] ?? {};
      const x = ov.x ?? node.x ?? 0;
      const y = ov.y ?? node.y ?? 0;
      const rot = ov.rotation ?? node.rotation ?? 0;
      const sx = ov.scaleX ?? node.scaleX ?? 1;
      const sy = ov.scaleY ?? node.scaleY ?? 1;
      const op = ov.opacity ?? node.opacity ?? 1;
      if (op <= 0.005) return;

      ctx.save();
      ctx.globalAlpha *= op;
      ctx.translate(x, y);
      if (rot !== 0) ctx.rotate(rot);
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

      const w = node.width ?? 0;
      const h = node.height ?? 0;
      if (w > 0 && h > 0) {
        const m = ctx.getTransform();
        boundsMap.set(node.id, { x: m.e, y: m.f, w: w * Math.abs(m.a), h: h * Math.abs(m.d) });
      }

      if (node.type === 'group') {
        for (const ch of node.children ?? []) drawNode(ch, overrides, dt);
      } else if (node.type === 'text') {
        const txt = resolveText(node.text ?? '');
        ctx.font = `${node.fontWeight ?? 700} ${node.fontSize ?? 20}px ${node.fontFamily ?? 'system-ui, sans-serif'}`;
        ctx.textAlign = node.align ?? 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = typeof node.fill === 'string' ? toCssColor(node.fill) : '#ffffff';
        ctx.fillText(txt, 0, 0);
      } else if (node.type === 'emitter') {
        const list = particles.get(node.id) ?? [];
        const rate = node.rate ?? 8;
        const acc = (spawnAcc.get(node.id) ?? 0) + dt * rate;
        const count = Math.floor(acc);
        spawnAcc.set(node.id, acc - count);
        const palette = node.colors?.length ? node.colors : ['#FFFFD54F', '#FFFF9600'];
        const spread = node.spread ?? 1.2;
        const spd = node.speed ?? 65;
        const life = node.life ?? 1.4;
        for (let i = 0; i < count; i++) {
          const ang = -Math.PI / 2 + (Math.random() - 0.5) * spread;
          list.push({
            x: (Math.random() - 0.5) * 16,
            y: 0,
            vx: Math.cos(ang) * spd * (0.7 + Math.random() * 0.6),
            vy: Math.sin(ang) * spd * (0.7 + Math.random() * 0.6),
            age: 0,
            life: life * (0.75 + Math.random() * 0.5),
            size: 3 + Math.random() * 4,
            color: palette[Math.floor(Math.random() * palette.length)],
          });
        }
        const grav = node.gravity ?? -15;
        const alive = [];
        for (const p of list) {
          p.age += dt;
          if (p.age >= p.life) continue;
          p.vy += grav * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const alpha = Math.max(0, 1 - p.age / p.life);
          ctx.save();
          ctx.globalAlpha *= alpha;
          ctx.fillStyle = toCssColor(p.color);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - 0.4 * (p.age / p.life)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          alive.push(p);
        }
        particles.set(node.id, alive);
      } else if (node.type === 'path' && node.d) {
        const p2d = new Path2D(node.d);
        if (node.fill) {
          if (typeof node.fill === 'string') {
            ctx.fillStyle = toCssColor(node.fill);
          } else if (node.fill.type === 'linear') {
            const g = ctx.createLinearGradient(node.fill.x1 ?? 0, node.fill.y1 ?? -80, node.fill.x2 ?? 0, node.fill.y2 ?? 80);
            for (const [stop, col] of node.fill.stops) g.addColorStop(stop, toCssColor(col));
            ctx.fillStyle = g;
          } else {
            const g = ctx.createRadialGradient(node.fill.x1 ?? 0, node.fill.y1 ?? 0, 0, node.fill.x1 ?? 0, node.fill.y1 ?? 0, node.fill.r ?? 100);
            for (const [stop, col] of node.fill.stops) g.addColorStop(stop, toCssColor(col));
            ctx.fillStyle = g;
          }
          ctx.fill(p2d);
        }
        if (node.stroke) {
          ctx.strokeStyle = toCssColor(node.stroke.paint);
          ctx.lineWidth = node.stroke.width ?? 2;
          ctx.lineCap = node.stroke.cap ?? 'round';
          ctx.stroke(p2d);
        }
      } else if (node.type === 'rect' || node.type === 'ellipse') {
        ctx.beginPath();
        if (node.type === 'ellipse') {
          ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
        } else {
          const r = Math.min(node.cornerRadius ?? 0, w / 2, h / 2);
          ctx.roundRect(-w / 2, -h / 2, w, h, r);
        }
        if (node.fill) {
          if (typeof node.fill === 'string') {
            ctx.fillStyle = toCssColor(node.fill);
          } else if (node.fill.type === 'linear') {
            const g = ctx.createLinearGradient(node.fill.x1 ?? 0, node.fill.y1 ?? -h / 2, node.fill.x2 ?? 0, node.fill.y2 ?? h / 2);
            for (const [stop, col] of node.fill.stops) g.addColorStop(stop, toCssColor(col));
            ctx.fillStyle = g;
          } else {
            const g = ctx.createRadialGradient(node.fill.x1 ?? 0, node.fill.y1 ?? 0, 0, node.fill.x1 ?? 0, node.fill.y1 ?? 0, node.fill.r ?? w / 2);
            for (const [stop, col] of node.fill.stops) g.addColorStop(stop, toCssColor(col));
            ctx.fillStyle = g;
          }
          ctx.fill();
        }
        if (node.stroke) {
          ctx.strokeStyle = toCssColor(node.stroke.paint);
          ctx.lineWidth = node.stroke.width ?? 2;
          ctx.stroke();
        }
      } else if (node.type === 'image' && node.asset) {
        const im = loadedImages.get(node.asset);
        if (im && im.complete && im.naturalWidth > 0) {
          const iw = w || im.naturalWidth;
          const ih = h || im.naturalHeight;
          ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih);
        }
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const overrides: Record<string, Record<string, number>> = {};
      for (const ls of layerStates) {
        const st = ls.layer.states[ls.currentState];
        const firstStopAnim = st?.type === 'blend1d' && st.stops?.length ? st.stops[0].animation : undefined;
        const anim = st ? scene.animations[st.animation ?? firstStopAnim ?? ''] : undefined;
        if (!anim) continue;
        const fps = anim.fps ?? 60;
        ls.frame += dt * fps;
        if (anim.loop === 'loop' && anim.duration > 0) {
          ls.frame %= anim.duration;
        } else if (ls.frame > anim.duration) {
          ls.frame = anim.duration;
        }

        // Evaluate state transitions
        for (const tr of ls.layer.transitions ?? []) {
          if (tr.from !== '*' && tr.from !== ls.currentState) continue;
          if (tr.to === ls.currentState) continue;
          if (tr.exitTime !== undefined && anim.duration > 0) {
            if ((ls.frame / anim.duration) * 100 < tr.exitTime) continue;
          }
          let ok = true;
          if (tr.condition) {
            const c = tr.condition;
            const meta = sm?.inputs?.[c.input];
            if (meta?.type === 'trigger') {
              ok = pendingTriggersRef.current.has(c.input);
            } else {
              const cur = inputsRef.current[c.input] ?? meta?.default ?? 0;
              const target = c.value ?? 0;
              ok = c.op === 'neq' ? cur !== target : c.op === 'gt' ? cur > target : c.op === 'lt' ? cur < target : cur === target;
            }
          }
          if (ok) {
            if (tr.condition?.input) pendingTriggersRef.current.delete(tr.condition.input);
            ls.currentState = tr.to;
            ls.frame = 0;
            onEvent?.(tr.to);
            break;
          }
        }

        const curSt = ls.layer.states[ls.currentState];
        if (curSt?.type === 'blend1d' && curSt.stops?.length) {
          const sorted = [...curSt.stops].sort((a, b) => a.value - b.value);
          const inKey = curSt.input ?? '';
          const meta = sm?.inputs?.[inKey];
          const rawVal = Number(inputsRef.current[inKey] ?? meta?.default ?? 0);
          let s0 = sorted[0];
          let s1 = sorted[sorted.length - 1];
          for (let i = 0; i < sorted.length - 1; i++) {
            if (rawVal >= sorted[i].value && rawVal <= sorted[i + 1].value) {
              s0 = sorted[i];
              s1 = sorted[i + 1];
              break;
            }
          }
          if (rawVal <= sorted[0].value) { s0 = sorted[0]; s1 = sorted[0]; }
          if (rawVal >= sorted[sorted.length - 1].value) { s0 = sorted[sorted.length - 1]; s1 = sorted[sorted.length - 1]; }
          const span = s1.value - s0.value;
          const alpha = span <= 0 ? 0 : Math.max(0, Math.min(1, (rawVal - s0.value) / span));
          const a0 = scene.animations[s0.animation];
          const a1 = scene.animations[s1.animation];
          const map0: Record<string, Record<string, number>> = {};
          const map1: Record<string, Record<string, number>> = {};
          if (a0) {
            const f0 = a0.duration > 0 ? ls.frame % a0.duration : ls.frame;
            for (const tr of a0.tracks) { map0[tr.target] ??= {}; map0[tr.target][tr.property] = evalTrack(tr.keyframes, f0); }
          }
          if (a1) {
            const f1 = a1.duration > 0 ? ls.frame % a1.duration : ls.frame;
            for (const tr of a1.tracks) { map1[tr.target] ??= {}; map1[tr.target][tr.property] = evalTrack(tr.keyframes, f1); }
          }
          for (const tgt of new Set([...Object.keys(map0), ...Object.keys(map1)])) {
            overrides[tgt] ??= {};
            const p0 = map0[tgt] ?? {};
            const p1 = map1[tgt] ?? {};
            for (const prop of new Set([...Object.keys(p0), ...Object.keys(p1)])) {
              const v0 = p0[prop] ?? p1[prop] ?? 0;
              const v1 = p1[prop] ?? p0[prop] ?? 0;
              overrides[tgt][prop] = v0 + (v1 - v0) * alpha;
            }
          }
        } else {
          const activeAnim = scene.animations[curSt?.animation ?? ''];
          if (activeAnim) {
            for (const tr of activeAnim.tracks) {
              overrides[tr.target] ??= {};
              overrides[tr.target][tr.property] = evalTrack(tr.keyframes, ls.frame);
            }
          }
        }
      }
      pendingTriggersRef.current.clear();

      // Apply constraints (pointerFollow + 2-bone IK)
      if (pointerRef.current && scene.constraints?.length) {
        const ptr = pointerRef.current;
        for (const c of scene.constraints) {
          if (c.type === 'pointerFollow') {
            const dx = ptr.x - c.anchorX;
            const dy = ptr.y - c.anchorY;
            const dist = Math.hypot(dx, dy);
            const scale = dist > c.maxDistance && dist > 0 ? c.maxDistance / dist : 1;
            overrides[c.target] ??= {};
            overrides[c.target].x = c.anchorX + dx * scale;
            overrides[c.target].y = c.anchorY + dy * scale;
          } else if (c.type === 'ik2' && c.lowerId && c.len1 && c.len2) {
            const dx = ptr.x - c.anchorX;
            const dy = ptr.y - c.anchorY;
            const d = Math.min(c.len1 + c.len2 - 0.01, Math.max(Math.abs(c.len1 - c.len2) + 0.01, Math.hypot(dx, dy)));
            const baseAngle = Math.atan2(dy, dx);
            const cosA = (c.len1 * c.len1 + d * d - c.len2 * c.len2) / (2 * c.len1 * d);
            const cosB = (c.len1 * c.len1 + c.len2 * c.len2 - d * d) / (2 * c.len1 * c.len2);
            const a1 = baseAngle - Math.acos(Math.max(-1, Math.min(1, cosA)));
            const a2 = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosB)));
            overrides[c.target] ??= {};
            overrides[c.target].rotation = a1;
            overrides[c.lowerId] ??= {};
            overrides[c.lowerId].rotation = a2;
          }
        }
      }

      const dpr = window.devicePixelRatio || 1;
      const aw = scene.artboard.width;
      const ah = scene.artboard.height;
      if (canvas.width !== aw * dpr || canvas.height !== ah * dpr) {
        canvas.width = aw * dpr;
        canvas.height = ah * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, aw, ah);
      boundsMap.clear();
      for (const n of scene.nodes) drawNode(n, overrides, dt);

      raf = window.requestAnimationFrame(tick);
    };

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * scene.artboard.width;
      const py = ((e.clientY - rect.top) / rect.height) * scene.artboard.height;
      const dpr = window.devicePixelRatio || 1;
      for (const lis of sm?.listeners ?? []) {
        if (lis.event !== 'click') continue;
        const b = boundsMap.get(lis.target);
        if (!b) continue;
        const bx = b.x / dpr;
        const by = b.y / dpr;
        const bw = b.w / dpr;
        const bh = b.h / dpr;
        if (px >= bx - bw / 2 && px <= bx + bw / 2 && py >= by - bh / 2 && py <= by + bh / 2) {
          pendingTriggersRef.current.add(lis.input);
          onEvent?.(lis.input);
        }
      }
    };

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: ((e.clientX - rect.left) / rect.width) * scene.artboard.width,
        y: ((e.clientY - rect.top) / rect.height) * scene.artboard.height,
      };
    };

    const handleLeave = () => {
      pointerRef.current = null;
    };

    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('pointermove', handleMove);
    canvas.addEventListener('pointerleave', handleLeave);
    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('pointermove', handleMove);
      canvas.removeEventListener('pointerleave', handleLeave);
    };
  }, [scene, assetBaseUrl, assetOverrides, onEvent]);

  const w = width ?? scene.artboard.width;
  const h = height ?? scene.artboard.height;

  return <canvas ref={canvasRef} style={{ width: w, height: h }} className={className} />;
}
