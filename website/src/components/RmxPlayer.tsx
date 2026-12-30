'use client';

import { useEffect, useRef } from 'react';
import type { RmxKeyframe, RmxNode, RmxScene } from '@/lib/presets';

export interface RmxPlayerProps {
  scene: RmxScene;
  inputs?: Record<string, number | boolean>;
  triggers?: Record<string, number>;
  data?: Record<string, string | number>;
  theme?: Record<string, string>;
  width?: number;
  height?: number;
  className?: string;
  playing?: boolean;
  scrubFrame?: number | null;
  selectedId?: string | null;
  dragMode?: boolean;
  onFrameChange?: (frame: number, duration: number) => void;
  onNodeMove?: (id: string, x: number, y: number) => void;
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
  if (!kfs.length) return 0;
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
  inputs = {},
  triggers = {},
  data = {},
  theme = {},
  width,
  height,
  className = '',
  playing = true,
  scrubFrame = null,
  selectedId = null,
  dragMode = false,
  onFrameChange,
  onNodeMove,
  onEvent,
}: RmxPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputsRef = useRef(inputs);
  const dataRef = useRef(data);
  const themeRef = useRef(theme);
  const playingRef = useRef(playing);
  const scrubRef = useRef(scrubFrame);
  const selectedRef = useRef(selectedId);
  const dragRef = useRef(dragMode);
  const draggingRef = useRef(false);
  const pendingTriggersRef = useRef<Set<string>>(new Set());
  const prevTriggersRef = useRef<Record<string, number>>({});
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  inputsRef.current = inputs;
  dataRef.current = data;
  themeRef.current = theme;
  playingRef.current = playing;
  scrubRef.current = scrubFrame;
  selectedRef.current = selectedId;
  dragRef.current = dragMode;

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

    const smName = scene.artboard.defaultStateMachine;
    const sm = smName ? scene.stateMachines?.[smName] : undefined;
    const layerStates = (sm?.layers ?? []).map((layer) => ({
      layer,
      currentState: layer.entry,
      frame: 0,
    }));

    const particles = new Map<
      string,
      Array<{ x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string }>
    >();
    const spawnAcc = new Map<string, number>();
    const springs = new Map<string, { x: number; y: number; vx: number; vy: number }>();
    const imageCache = new Map<string, HTMLImageElement>();
    const preloadSprites = (ns: RmxNode[] = []) => {
      for (const n of ns) {
        if (n.type === 'image' && n.src && !imageCache.has(n.src)) {
          const im = new Image();
          im.src = n.src;
          imageCache.set(n.src, im);
        }
        if (n.children) preloadSprites(n.children);
      }
    };
    preloadSprites(scene.nodes);
    let lastTs = performance.now();
    let raf = 0;

    const evalAnimTracks = (animName: string | undefined, fr: number) => {
      const map: Record<string, Record<string, number>> = {};
      const anim = animName ? scene.animations[animName] : undefined;
      if (!anim) return map;
      const wrapped = anim.duration > 0 ? fr % anim.duration : fr;
      for (const tr of anim.tracks) {
        map[tr.target] ??= {};
        map[tr.target][tr.property] = evalTrack(tr.keyframes, wrapped);
      }
      return map;
    };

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

      if (node.type === 'group') {
        for (const ch of node.children ?? []) drawNode(ch, overrides, dt);
      } else if (node.type === 'text') {
        const txt = (node.text ?? '').replace(/\{\{(\w+)\}\}/g, (_, k) => String(dataRef.current[k] ?? ''));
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
          ctx.save();
          ctx.globalAlpha *= Math.max(0, 1 - p.age / p.life);
          ctx.fillStyle = toCssColor(p.color);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - 0.4 * (p.age / p.life)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          alive.push(p);
        }
        particles.set(node.id, alive);
      } else if (node.type === 'path' && node.d) {
        const p = new Path2D(node.d);
        if (typeof node.fill === 'string') {
          ctx.fillStyle = toCssColor(node.fill);
          ctx.fill(p);
        }
        if (node.stroke) {
          ctx.strokeStyle = toCssColor(node.stroke.paint);
          ctx.lineWidth = node.stroke.width ?? 2;
          ctx.stroke(p);
        }
      } else if (node.type === 'image' && node.src) {
        const im = imageCache.get(node.src);
        if (im && im.complete && im.naturalWidth > 0) {
          const iw = w || im.naturalWidth;
          const ih = h || im.naturalHeight;
          ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih);
        }
      } else if (node.type === 'rect' || node.type === 'ellipse') {
        ctx.beginPath();
        if (node.type === 'ellipse') ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
        else ctx.roundRect(-w / 2, -h / 2, w, h, node.cornerRadius ?? 0);
        if (typeof node.fill === 'string') {
          const resolved = node.fill.startsWith('$') ? (themeRef.current[node.fill] ?? node.fill) : node.fill;
          ctx.fillStyle = toCssColor(resolved);
          ctx.fill();
        }
        if (node.stroke) {
          ctx.strokeStyle = toCssColor(node.stroke.paint);
          ctx.lineWidth = node.stroke.width ?? 2;
          ctx.stroke();
        }
      }

      if (dragRef.current && selectedRef.current === node.id) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        const bw = w || 48;
        const bh = h || 48;
        ctx.strokeRect(-bw / 2 - 5, -bh / 2 - 5, bw + 10, bh + 10);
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
        if (scrubRef.current !== null && !playingRef.current) {
          ls.frame = scrubRef.current;
        } else if (playingRef.current) {
          ls.frame += dt * fps;
          if (anim.loop === 'loop' && anim.duration > 0) ls.frame %= anim.duration;
          else if (ls.frame > anim.duration) ls.frame = anim.duration;
        }
        onFrameChange?.(ls.frame, anim.duration || 60);

        for (const tr of ls.layer.transitions ?? []) {
          if (tr.from !== '*' && tr.from !== ls.currentState) continue;
          if (tr.to === ls.currentState) continue;
          if (tr.exitTime !== undefined && anim.duration > 0 && (ls.frame / anim.duration) * 100 < tr.exitTime) continue;
          let ok = true;
          if (tr.condition) {
            const c = tr.condition;
            const meta = sm?.inputs?.[c.input];
            if (meta?.type === 'trigger') ok = pendingTriggersRef.current.has(c.input);
            else {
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
          const rawVal = Number(inputsRef.current[inKey] ?? sm?.inputs?.[inKey]?.default ?? 0);
          let s0 = sorted[0];
          let s1 = sorted[sorted.length - 1];
          for (let i = 0; i < sorted.length - 1; i++) {
            if (rawVal >= sorted[i].value && rawVal <= sorted[i + 1].value) {
              s0 = sorted[i];
              s1 = sorted[i + 1];
              break;
            }
          }
          if (rawVal <= sorted[0].value) {
            s0 = sorted[0];
            s1 = sorted[0];
          } else if (rawVal >= sorted[sorted.length - 1].value) {
            s0 = sorted[sorted.length - 1];
            s1 = sorted[sorted.length - 1];
          }
          const span = s1.value - s0.value;
          const alpha = span <= 0 ? 0 : Math.max(0, Math.min(1, (rawVal - s0.value) / span));
          const m0 = evalAnimTracks(s0.animation, ls.frame);
          const m1 = evalAnimTracks(s1.animation, ls.frame);
          for (const tgt of new Set([...Object.keys(m0), ...Object.keys(m1)])) {
            overrides[tgt] ??= {};
            const p0 = m0[tgt] ?? {};
            const p1 = m1[tgt] ?? {};
            for (const prop of new Set([...Object.keys(p0), ...Object.keys(p1)])) {
              const a = p0[prop] ?? p1[prop] ?? 0;
              const b = p1[prop] ?? p0[prop] ?? 0;
              overrides[tgt][prop] = a + (b - a) * alpha;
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

      if (scene.constraints?.length) {
        const ptr = pointerRef.current;
        for (const c of scene.constraints) {
          if (c.type === 'pointerFollow' && ptr && !dragRef.current) {
            const dx = ptr.x - c.anchorX;
            const dy = ptr.y - c.anchorY;
            const dist = Math.hypot(dx, dy);
            const scale = dist > c.maxDistance && dist > 0 ? c.maxDistance / dist : 1;
            overrides[c.target] ??= {};
            overrides[c.target].x = c.anchorX + dx * scale;
            overrides[c.target].y = c.anchorY + dy * scale;
          } else if (c.type === 'springBone') {
            const st = springs.get(c.id) ?? { x: c.anchorX, y: c.anchorY, vx: 0, vy: 0 };
            const tx = ptr && !dragRef.current ? c.anchorX + Math.max(-c.maxDistance, Math.min(c.maxDistance, (ptr.x - c.anchorX) * 0.35)) : c.anchorX;
            const ty = ptr && !dragRef.current ? c.anchorY + Math.max(-c.maxDistance, Math.min(c.maxDistance, (ptr.y - c.anchorY) * 0.35)) : c.anchorY;
            const k = c.stiffness ?? 180;
            const d = c.damping ?? 14;
            const ax = (tx - st.x) * k - st.vx * d;
            const ay = (ty - st.y) * k - st.vy * d;
            st.vx += ax * dt;
            st.vy += ay * dt;
            st.x += st.vx * dt;
            st.y += st.vy * dt;
            springs.set(c.id, st);
            overrides[c.target] ??= {};
            overrides[c.target].x = st.x;
            overrides[c.target].y = st.y;
          }
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const n of scene.nodes ?? []) drawNode(n, overrides, playingRef.current ? dt : 0);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scene, onEvent, onFrameChange]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * scene.artboard.width,
      y: ((e.clientY - r.top) / r.height) * scene.artboard.height,
    };
  };

  return (
    <canvas
      ref={canvasRef}
      width={scene.artboard.width}
      height={scene.artboard.height}
      style={{ width: width ?? scene.artboard.width, height: height ?? scene.artboard.height }}
      className={className}
      onPointerDown={(e) => {
        if (dragRef.current && selectedRef.current && onNodeMove) {
          draggingRef.current = true;
          const p = toCanvasCoords(e);
          onNodeMove(selectedRef.current, Math.round(p.x), Math.round(p.y));
        }
      }}
      onPointerMove={(e) => {
        const p = toCanvasCoords(e);
        if (draggingRef.current && dragRef.current && selectedRef.current && onNodeMove) {
          onNodeMove(selectedRef.current, Math.round(p.x), Math.round(p.y));
          return;
        }
        pointerRef.current = p;
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        pointerRef.current = null;
        draggingRef.current = false;
      }}
      onClick={() => {
        if (dragRef.current) return;
        const sm = scene.stateMachines?.[scene.artboard.defaultStateMachine ?? ''];
        for (const l of sm?.listeners ?? []) pendingTriggersRef.current.add(l.input);
        onEvent?.('click');
      }}
    />
  );
}
