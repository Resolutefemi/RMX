'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  Code2,
  Download,
  FileJson,
  Hand,
  KeyRound,
  MousePointer2,
  Pause,
  Play,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { RmxPlayer } from '@/components/RmxPlayer';
import { StateGraph } from '@/components/StateGraph';
import { EasingGraph, type EaseMode } from '@/components/EasingGraph';
import { RMX_PRESETS, getPreset, type RmxNode, type RmxScene } from '@/lib/presets';

function flattenNodes(nodes: RmxNode[] = [], depth = 0): Array<{ node: RmxNode; depth: number }> {
  const out: Array<{ node: RmxNode; depth: number }> = [];
  for (const n of nodes) {
    out.push({ node: n, depth });
    if (n.children?.length) out.push(...flattenNodes(n.children, depth + 1));
  }
  return out;
}

function updateNode(nodes: RmxNode[], id: string, patch: Partial<RmxNode>): RmxNode[] {
  return nodes.map((n) => {
    if (n.id === id) return { ...n, ...patch };
    if (n.children?.length) return { ...n, children: updateNode(n.children, id, patch) };
    return n;
  });
}

function removeNode(nodes: RmxNode[], id: string): RmxNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.children?.length ? { ...n, children: removeNode(n.children, id) } : n));
}

function StudioInner() {
  const searchParams = useSearchParams();
  const initialPreset = getPreset(searchParams.get('preset'));

  const [scene, setScene] = useState<RmxScene>(initialPreset.scene);
  const [jsonText, setJsonText] = useState<string>(() => JSON.stringify(initialPreset.scene, null, 2));
  const [error, setError] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(initialPreset.scene.nodes[0]?.id ?? null);
  const [dragMode, setDragMode] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [duration, setDuration] = useState(120);
  const [scrubValue, setScrubValue] = useState<number | null>(null);
  const [rightTab, setRightTab] = useState<'inspector' | 'graph' | 'json'>('inspector');
  const [numInputs, setNumInputs] = useState<Record<string, number>>({ mood: 0.5 });
  const [triggers, setTriggers] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<RmxScene[]>([]);
  const [redoStack, setRedoStack] = useState<RmxScene[]>([]);
  const [selectedAnimOverride, setSelectedAnimOverride] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [themeColor, setThemeColor] = useState<string | null>(null);
  const [easeMode, setEaseMode] = useState<EaseMode>('easeInOut');
  const [zoom, setZoom] = useState<number>(1);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const THEME_SWATCHES = [
    { label: 'Default', hex: null },
    { label: 'Blue', hex: '#FF3084FF' },
    { label: 'Emerald', hex: '#FF10B981' },
    { label: 'Amber', hex: '#FFFFA41C' },
    { label: 'Crimson', hex: '#FFFF483C' },
    { label: 'Mono', hex: '#FFE2E8F0' },
  ];

  const displayScene = useMemo(() => {
    if (!themeColor) return scene;
    const tint = (nodes: RmxNode[]): RmxNode[] =>
      nodes.map((n, idx) => ({
        ...n,
        fill:
          idx === 0 && typeof n.fill === 'string' && n.fill !== '#00000000'
            ? themeColor
            : n.fill,
        children: n.children ? tint(n.children) : undefined,
      }));
    return { ...scene, nodes: tint(scene.nodes) };
  }, [scene, themeColor]);

  useEffect(() => {
    const p = getPreset(searchParams.get('preset'));
    setScene(p.scene);
    setJsonText(JSON.stringify(p.scene, null, 2));
    setSelectedId(p.scene.nodes[0]?.id ?? null);
    setError('');
  }, [searchParams]);

  const flatNodes = useMemo(() => flattenNodes(scene.nodes), [scene.nodes]);
  const selectedNode = useMemo(
    () => flatNodes.find((f) => f.node.id === selectedId)?.node ?? null,
    [flatNodes, selectedId],
  );

  const sm = scene.stateMachines?.[scene.artboard.defaultStateMachine ?? ''];
  const smInputEntries = Object.entries(sm?.inputs ?? {});

  const commitScene = useCallback((next: RmxScene) => {
    setScene((prev) => {
      setHistory((h) => [...h.slice(-24), prev]);
      setRedoStack([]);
      return next;
    });
    setJsonText(JSON.stringify(next, null, 2));
    setError('');
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setScene((cur) => {
        setRedoStack((r) => [...r, cur]);
        return prev;
      });
      setJsonText(JSON.stringify(prev, null, 2));
      return h.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (!r.length) return r;
      const next = r[r.length - 1];
      setScene((cur) => {
        setHistory((h) => [...h, cur]);
        return next;
      });
      setJsonText(JSON.stringify(next, null, 2));
      return r.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'TEXTAREA' || tag === 'INPUT') return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleAddState = (name: string) => {
    const smName = scene.artboard.defaultStateMachine;
    if (!smName) return;
    const cloned: RmxScene = JSON.parse(JSON.stringify(scene));
    const smObj = cloned.stateMachines?.[smName];
    const layer = smObj?.layers?.[0];
    if (!layer || layer.states[name]) return;
    const firstAnim = Object.keys(cloned.animations)[0];
    layer.states[name] = { animation: firstAnim };
    commitScene(cloned);
  };

  const handleCopyEmbed = async () => {
    const name = (scene.artboard.name ?? 'scene').toLowerCase();
    const snippet = `// Flutter (pure Dart, zero NDK)\nRmxPlayer.binaryAsset('assets/${name}.rmxb', width: ${scene.artboard.width}, height: ${scene.artboard.height});`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleLoadPreset = (id: string) => {
    const p = getPreset(id);
    commitScene(p.scene);
    setSelectedId(p.scene.nodes[0]?.id ?? null);
    setScrubValue(null);
    setPlaying(true);
  };

  const handleJsonChange = (txt: string) => {
    setJsonText(txt);
    try {
      const parsed = JSON.parse(txt) as RmxScene;
      setScene(parsed);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  const activeLayer = sm?.layers?.[0];
  const activeState = activeLayer ? activeLayer.states[activeLayer.entry] : undefined;
  const animKeys = Object.keys(scene.animations);
  const activeAnimName =
    (selectedAnimOverride && scene.animations[selectedAnimOverride] ? selectedAnimOverride : undefined) ??
    activeState?.animation ??
    activeState?.stops?.[0]?.animation ??
    animKeys[0];
  const activeAnim = activeAnimName ? scene.animations[activeAnimName] : undefined;

  const handleAddNode = (type: 'rect' | 'ellipse') => {
    const id = `${type}_${Math.floor(Math.random() * 900 + 100)}`;
    const newNode: RmxNode = {
      id,
      type,
      x: Math.round(scene.artboard.width / 2),
      y: Math.round(scene.artboard.height / 2),
      width: 64,
      height: 64,
      cornerRadius: type === 'rect' ? 12 : undefined,
      fill: '#FF3084FF',
    };
    commitScene({ ...scene, nodes: [...scene.nodes, newNode] });
    setSelectedId(id);
  };

  const handleDeleteNode = () => {
    if (!selectedId) return;
    const nextNodes = removeNode(scene.nodes, selectedId);
    commitScene({ ...scene, nodes: nextNodes });
    setSelectedId(nextNodes[0]?.id ?? null);
  };

  const handleNodePatch = (patch: Partial<RmxNode>) => {
    if (!selectedId) return;
    commitScene({ ...scene, nodes: updateNode(scene.nodes, selectedId, patch) });
  };

  const handleNodeMove = useCallback(
    (id: string, x: number, y: number) => {
      setScene((prev) => {
        const next = { ...prev, nodes: updateNode(prev.nodes, id, { x, y }) };
        setJsonText(JSON.stringify(next, null, 2));
        return next;
      });
    },
    [],
  );

  const handleInsertKeyframe = () => {
    if (!selectedNode) {
      setError('Select a node first.');
      return;
    }
    const layer = sm?.layers?.[0];
    const st = layer ? layer.states[layer.entry] : undefined;
    const animName = st?.animation ?? st?.stops?.[0]?.animation ?? Object.keys(scene.animations)[0];
    if (!animName || !scene.animations[animName]) {
      setError('No active animation found.');
      return;
    }
    const f = Math.round(scrubValue ?? frame);
    const cloned: RmxScene = JSON.parse(JSON.stringify(scene));
    const anim = cloned.animations[animName];
    for (const prop of ['x', 'y'] as const) {
      const val = Number(selectedNode[prop] ?? 0);
      let tr = anim.tracks.find((t) => t.target === selectedNode.id && t.property === prop);
      if (!tr) {
        tr = { target: selectedNode.id, property: prop, keyframes: [] };
        anim.tracks.push(tr);
      }
      const existing = tr.keyframes.find((k) => k.frame === f);
      if (existing) {
        existing.value = val;
        existing.ease = easeMode;
      } else {
        tr.keyframes.push({ frame: f, value: val, ease: easeMode });
        tr.keyframes.sort((a, b) => a.frame - b.frame);
      }
    }
    commitScene(cloned);
  };

  const handleExportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([jsonText], { type: 'application/json' }));
    a.download = `${(scene.artboard.name ?? 'scene').toLowerCase()}.rmx.json`;
    a.click();
  };

  const handleExportRmxb = async () => {
    try {
      const raw = new TextEncoder().encode(JSON.stringify(scene));
      if (typeof CompressionStream === 'undefined') {
        setError('CompressionStream unavailable; use `rmx build` CLI.');
        return;
      }
      const cs = new CompressionStream('deflate');
      const writer = cs.writable.getWriter();
      writer.write(raw);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      const out = new Uint8Array(12 + compressed.length);
      out.set([82, 77, 88, 66, 1, 0], 0);
      const dv = new DataView(out.buffer);
      dv.setUint32(6, compressed.length, true);
      out.set(compressed, 10);
      dv.setUint16(10 + compressed.length, 0, true);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out], { type: 'application/octet-stream' }));
      a.download = `${(scene.artboard.name ?? 'scene').toLowerCase()}.rmxb`;
      a.click();
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  };

  const handleFrameChange = useCallback((f: number, dur: number) => {
    setFrame(f);
    setDuration(dur);
  }, []);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-black lg:h-[calc(100vh-4rem)]">
      {/* Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0e0e0e] px-3 py-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="mr-1 shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#3084FF]">
            STUDIO
          </span>
          {RMX_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleLoadPreset(p.id)}
              className="shrink-0 whitespace-nowrap rounded-[4px] border border-white/12 bg-black px-2.5 py-1 font-mono text-[11px] text-white/80 transition hover:border-white/35 hover:text-white"
            >
              {p.title.split(' ').slice(-1)[0]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept=".json,.rmx.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => handleJsonChange(String(r.result));
              r.readAsText(f);
            }}
          />
          <button
            type="button"
            onClick={handleUndo}
            disabled={!history.length}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/12 bg-black text-white/80 hover:border-white/35 disabled:opacity-30"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!redoStack.length}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/12 bg-black text-white/80 hover:border-white/35 disabled:opacity-30"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyEmbed}
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-white/12 bg-black px-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-white/80 hover:border-white/35"
            title="Copy Flutter embed snippet"
          >
            {copiedCode ? <Check className="h-3 w-3 text-[#71ff19]" /> : <Code2 className="h-3 w-3" />}
            {copiedCode ? 'Copied' : 'Embed'}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-white/12 bg-black px-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-white/80 hover:border-white/35"
          >
            <Upload className="h-3 w-3" /> Open
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-white/12 bg-black px-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-white/80 hover:border-white/35"
          >
            <FileJson className="h-3 w-3" /> JSON
          </button>
          <button
            type="button"
            onClick={handleExportRmxb}
            className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] bg-white px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-black hover:bg-[#dfe0e3]"
          >
            <Download className="h-3 w-3" /> .RMXB
          </button>
        </div>
      </div>

      {/* Main 3-Pane Workspace (stacks cleanly on narrow screens, locked 3-pane on lg+) */}
      <div className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[240px_1fr_320px]">
        {/* Left: Scene Tree & Inputs (2nd on mobile, 1st on desktop) */}
        <aside className="order-2 border-t border-white/10 bg-[#0a0a0a] p-3 lg:order-1 lg:overflow-y-auto lg:border-r lg:border-t-0">
          <div className="flex items-center justify-between">
            <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-white/50">Scene Tree</div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleAddNode('rect')}
                className="inline-flex items-center gap-0.5 rounded-[3px] border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/80 hover:border-white/30 hover:text-white"
                title="Add Rect"
              >
                <Plus className="h-2.5 w-2.5" /> R
              </button>
              <button
                type="button"
                onClick={() => handleAddNode('ellipse')}
                className="inline-flex items-center gap-0.5 rounded-[3px] border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/80 hover:border-white/30 hover:text-white"
                title="Add Ellipse"
              >
                <Plus className="h-2.5 w-2.5" /> O
              </button>
              <button
                type="button"
                onClick={handleDeleteNode}
                disabled={!selectedId}
                className="inline-flex items-center rounded-[3px] border border-white/10 bg-white/5 p-1 text-white/60 hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-30"
                title="Delete selected node"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="mt-2 space-y-1">
            {flatNodes.map(({ node, depth }) => (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                style={{ paddingLeft: `${8 + depth * 12}px` }}
                className={`flex w-full items-center justify-between rounded-[4px] border px-2.5 py-1.5 text-left text-xs transition ${
                  node.id === selectedId
                    ? 'border-[#3084FF] bg-[#3084FF]/15 text-white'
                    : 'border-white/[0.06] bg-black text-white/70 hover:border-white/25 hover:text-white'
                }`}
              >
                <span className="truncate font-medium">{node.id}</span>
                <span className="text-[10px] text-slate-500">{node.type}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            State Machine Inputs
          </div>
          <div className="mt-2 space-y-3">
            {smInputEntries.length === 0 && (
              <p className="text-xs text-slate-500">No inputs on this state machine.</p>
            )}
            {smInputEntries.map(([key, def]) =>
              def.type === 'number' ? (
                <div key={key} className="rounded-[4px] border border-white/10 bg-black p-2.5 text-xs">
                  <div className="flex justify-between text-white/80">
                    <span className="font-mono">{key}</span>
                    <span className="font-mono text-[#3084FF]">
                      {(numInputs[key] ?? Number(def.default ?? 0)).toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={numInputs[key] ?? Number(def.default ?? 0)}
                    onChange={(e) => setNumInputs((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                    className="mt-2 w-full accent-[#3084FF]"
                  />
                </div>
              ) : def.type === 'trigger' ? (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTriggers((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }))}
                  className="w-full rounded-[4px] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-black hover:bg-[#dfe0e3]"
                >
                  Fire {key}
                </button>
              ) : null,
            )}
          </div>
        </aside>

        {/* Center: Live Artboard + Timeline (1st on mobile, 2nd on desktop) */}
        <section className="order-1 flex flex-col items-center justify-center gap-4 bg-black dot-grid p-4 sm:p-6 lg:order-2 lg:min-h-0 lg:overflow-y-auto">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => setDragMode(false)}
              className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition ${
                !dragMode
                  ? 'border-white bg-white text-black font-semibold'
                  : 'border-white/12 bg-[#0e0e0e] text-white/75 hover:border-white/30 hover:text-white'
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5" /> Pointer
            </button>
            <button
              type="button"
              onClick={() => setDragMode(true)}
              className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition ${
                dragMode
                  ? 'border-[#71ff19] bg-[#71ff19] text-black font-semibold'
                  : 'border-white/12 bg-[#0e0e0e] text-white/75 hover:border-white/30 hover:text-white'
              }`}
            >
              <Hand className="h-3.5 w-3.5" /> Drag
            </button>
            <button
              type="button"
              onClick={handleInsertKeyframe}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/12 bg-[#0e0e0e] px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-white/85 hover:border-[#3084FF]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#3084FF]" /> + Keyframe
            </button>
          </div>

          <div className="flex w-full max-w-[340px] items-center justify-center overflow-hidden rounded-[6px] border border-white/12 bg-[#090909] p-3 shadow-2xl shadow-black">
            <div style={{ transform: `scale(${zoom})` }} className="flex w-full justify-center transition-transform duration-150">
              <RmxPlayer
                scene={displayScene}
                width={320}
                height={320}
                inputs={numInputs}
                triggers={triggers}
                playing={playing}
                scrubFrame={scrubValue}
                selectedId={selectedId}
                dragMode={dragMode}
                onFrameChange={handleFrameChange}
                onNodeMove={handleNodeMove}
                className={`h-auto w-full max-w-[300px] ${dragMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
              />
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-[4px] border border-white/10 bg-[#0a0a0a] p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              className="rounded-[2px] px-2 py-0.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="w-12 text-center text-white/80"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="rounded-[2px] px-2 py-0.5 text-white/70 hover:bg-white/10 hover:text-white"
            >
              +
            </button>
          </div>

          {/* Timeline Bar */}
          <div className="w-full max-w-2xl rounded-[6px] border border-white/10 bg-[#0a0a0a] p-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setPlaying((v) => {
                    if (!v) setScrubValue(null);
                    return !v;
                  });
                }}
                className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-white text-black hover:bg-[#dfe0e3]"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.round(duration))}
                value={Math.round(scrubValue ?? frame)}
                onChange={(e) => {
                  setPlaying(false);
                  setScrubValue(Number(e.target.value));
                }}
                className="flex-1 accent-[#3084FF]"
              />
              <span className="w-16 text-right font-mono text-[11px] text-white/70">
                f:{Math.round(scrubValue ?? frame)}/{Math.round(duration)}
              </span>
            </div>

            {/* Theme Token Switcher */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                Theme Token
              </span>
              <div className="flex items-center gap-1.5">
                {THEME_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    title={sw.label}
                    onClick={() => setThemeColor(sw.hex)}
                    className={`h-4 w-4 rounded-full border transition ${
                      themeColor === sw.hex ? 'scale-125 border-white' : 'border-white/25 hover:scale-110'
                    }`}
                    style={{ background: sw.hex ? `#${sw.hex.slice(3)}` : 'transparent' }}
                  />
                ))}
              </div>
            </div>
            {/* Track Lanes with #3084FF keyframe diamonds */}
            {animKeys.length > 0 && (
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
                  Animation
                </span>
                <select
                  value={activeAnimName ?? ''}
                  onChange={(e) => setSelectedAnimOverride(e.target.value)}
                  className="rounded-[3px] border border-white/10 bg-black px-2 py-0.5 font-mono text-[10px] text-white outline-none"
                >
                  {animKeys.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {activeAnim && activeAnim.tracks.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {activeAnim.tracks.slice(0, 5).map((tr, idx) => {
                  const dur = Math.max(1, activeAnim.duration || duration);
                  const playheadPct = Math.min(100, Math.max(0, ((scrubValue ?? frame) / dur) * 100));
                  return (
                    <div key={`${tr.target}-${tr.property}-${idx}`} className="flex items-center gap-2 text-[10px]">
                      <div className="w-28 truncate font-mono text-white/55">
                        {tr.target}.{tr.property}
                      </div>
                      <div className="relative h-4 flex-1 rounded-[2px] bg-white/[0.04]">
                        <div
                          className="pointer-events-none absolute bottom-0 top-0 w-px bg-white/40"
                          style={{ left: `${playheadPct}%` }}
                        />
                        {tr.keyframes.map((kf) => {
                          const pct = Math.min(100, Math.max(0, (kf.frame / dur) * 100));
                          return (
                            <button
                              key={kf.frame}
                              type="button"
                              title={`Jump to f:${kf.frame} (${kf.value})`}
                              onClick={() => {
                                setPlaying(false);
                                setScrubValue(kf.frame);
                              }}
                              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#3084FF] transition hover:scale-125 hover:bg-white"
                              style={{ left: `${pct}%` }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Visual Inspector / Live JSON */}
        <aside className="order-3 flex flex-col border-t border-white/10 bg-[#0a0a0a] p-3 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-[4px] border border-white/10 bg-black p-1">
            <button
              type="button"
              onClick={() => setRightTab('inspector')}
              className={`rounded-[3px] py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] transition ${
                rightTab === 'inspector' ? 'bg-white text-black font-semibold' : 'text-white/55 hover:text-white'
              }`}
            >
              Inspect
            </button>
            <button
              type="button"
              onClick={() => setRightTab('graph')}
              className={`rounded-[3px] py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] transition ${
                rightTab === 'graph' ? 'bg-white text-black font-semibold' : 'text-white/55 hover:text-white'
              }`}
            >
              Graph
            </button>
            <button
              type="button"
              onClick={() => setRightTab('json')}
              className={`rounded-[3px] py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] transition ${
                rightTab === 'json' ? 'bg-white text-black font-semibold' : 'text-white/55 hover:text-white'
              }`}
            >
              JSON
            </button>
          </div>

          {rightTab === 'graph' ? (
            <StateGraph scene={scene} onAddState={handleAddState} />
          ) : rightTab === 'inspector' ? (
            <div className="space-y-3 text-xs">
              {selectedNode ? (
                <>
                  <div className="rounded-[4px] border border-white/10 bg-black p-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">Selected Node</div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-white">{selectedNode.id}</span>
                      <span className="rounded-[3px] bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/75">
                        {selectedNode.type}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['x', 'y', 'width', 'height'] as const).map((field) => (
                      <label key={field} className="block rounded-[4px] border border-white/10 bg-black p-2">
                        <span className="font-mono text-[10px] uppercase text-white/45">{field}</span>
                        <input
                          type="number"
                          value={Math.round(Number(selectedNode[field] ?? 0))}
                          onChange={(e) => handleNodePatch({ [field]: Number(e.target.value) })}
                          className="mt-1 w-full bg-transparent font-mono text-sm text-white outline-none"
                        />
                      </label>
                    ))}
                  </div>
                  {typeof selectedNode.fill === 'string' && (
                    <label className="block rounded-[4px] border border-white/10 bg-black p-2.5">
                      <span className="font-mono text-[10px] uppercase text-white/45">Fill (ARGB / Hex)</span>
                      <input
                        type="text"
                        value={selectedNode.fill}
                        onChange={(e) => handleNodePatch({ fill: e.target.value })}
                        className="mt-1 w-full bg-transparent font-mono text-sm text-[#3084FF] outline-none"
                      />
                    </label>
                  )}
                  <EasingGraph value={easeMode} onChange={setEaseMode} />
                </>
              ) : (
                <p className="text-white/50">Select a node in the scene tree to inspect properties.</p>
              )}
            </div>
          ) : (
            <textarea
              value={jsonText}
              onChange={(e) => handleJsonChange(e.target.value)}
              spellCheck={false}
              className="min-h-[280px] flex-1 resize-none rounded-[4px] border border-white/10 bg-black p-3 font-mono text-[11px] leading-relaxed text-[#a8d8ff] outline-none focus:border-white/30"
            />
          )}

          {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
        </aside>
      </div>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">Loading RMX Studio…</div>}>
      <StudioInner />
    </Suspense>
  );
}
