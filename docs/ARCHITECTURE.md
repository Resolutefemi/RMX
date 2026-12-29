# Renance Motion Engine (`RMX`) — Master Architecture & Engineering Plan

> **Goal:** Build an open, watermark-free, AI-agent-native interactive vector & character animation platform — **format + compiler + CLI + scripting + cross-platform runtimes (Flutter & Web) + visual studio** — that solves Rive's biggest pain points while powering Renance's mascots, flames, chests, and UI at 60/120 FPS.

---

## 1. Where Rive Falls Short (How `RMX` Beats It)

| Area | Rive Today | `RMX` Target (Better Than Rive) |
|---|---|---|
| **Licensing & Watermark** | Free plan forces Rive splash/watermark; requires paid plan & login to `--publish` | **100% watermark-free, offline-first, zero account lock-in** |
| **Mobile Footprint & Build** | Requires C++ native binary (`rive_common`, +3–6 MB APK, NDK risk) | **Dual-tier runtime:** Pure Dart/Canvas2D micro-runtime (~60 KB, zero NDK) for 2D/UI + optional Rust/WGPU native core for heavy mesh/3D |
| **Agent / Code Workflow** | `.rml` came late; publishing signed scripts requires cloud login | **Git-native `.rmx` source from day 1**, deterministic IDs, built-in **MCP/agent server**, local script signing |
| **Asset Onboarding** | Manual rigging of PNGs/SVGs in WebGL editor | **Auto-Rig CLI (`rmx rig`):** SVG layer splitter + PNG-to-quad-mesh puppet generator for instant breathing/blinking/squash-stretch |
| **Web Runtime** | Heavy WASM bundle (~200+ KB) | **Tree-shakeable TS runtime (<25 KB gz)** using native Canvas2D/WebGL2 + CSS/RAF fallback |
| **Hot Reload** | Separate preview window | **Live-link directly inside Renance Web & Flutter dev** over WebSocket |

---

## 2. System Architecture

```mermaid
flowchart TB
    subgraph Authoring["1. Authoring Layer"]
        A1["Visual Studio<br/>(Web Canvas2D/WebGL Editor)"]
        A2["Plain-Text .rmx<br/>(AI Agent / Git Diffable)"]
        A3["CLI Converters<br/>(svg2rmx / png2rig)"]
    end

    subgraph Compiler["2. RMX Compiler & CLI (Rust or Go + TS)"]
        C1["Schema Validator & Linter"]
        C2["Script Compiler<br/>(Sandboxed TypeScript / Luau)"]
        C3["Asset Packer<br/>(WebP/AVIF + Font Subsetter)"]
        C4["Headless Frame Renderer<br/>(PNG / Video / Golden Tests)"]
    end

    subgraph Output["3. Compiled Artifact (.rmxb)"]
        O1["Compact Chunked Binary<br/>(Vectors + Bones + State Machine + Bytecode)"]
    end

    subgraph Runtimes["4. Cross-Platform Runtimes"]
        R1["Flutter Pure-Dart Player<br/>(CustomPainter / Impeller, 0 NDK)"]
        R2["Web Player<br/>(Canvas2D / WebGL2, <25 KB gz)"]
        R3["Optional Native Core<br/>(Rust + WGPU / FFI for heavy meshes)"]
    end

    A1 <--> A2
    A3 --> A2
    A2 --> C1 --> C2 --> C3 --> O1
    C1 --> C4
    O1 --> R1
    O1 --> R2
    O1 --> R3
```

---

## 3. Core Subsystems

### A. Dual Format: `.rmx` (Source) & `.rmxb` (Binary)
- **`.rmx` (Plain-text JSON/XML):**
  - Strictly typed schema: `Artboard`, `Node`, `Shape`, `Path` (`Rect`, `Ellipse`, `CubicPath`), `Paint` (`Fill`, `Stroke`, `LinearGradient`, `RadialGradient`), `Image`, `Text`, `Bone`, `Mesh`, `Constraint`, `Timeline`, `StateMachine`, `ViewModel`.
  - **Deterministic, human-readable IDs** (e.g., `head`, `eye_left`, `pupil_left`) instead of opaque `0:14` numeric IDs — makes AI editing and Git diffs 10× cleaner than Rive's `.rml`.
- **`.rmxb` (Compiled Binary):**
  - Chunked binary format with header magic (`RMXB`), string table, quantized float16/int16 vertex buffers, embedded WebP/AVIF image blobs, and pre-parsed state machine transition tables.
  - Zero XML/JSON parsing overhead at app startup; loads in `<2 ms`.

### B. Graphics & Rigging Engine
1. **Vector Primitives:** Cubic Bézier paths, boolean ops (union/subtract/intersect), trim-paths (`start`/`end`/`offset`), dashed strokes, round caps/joins, clipping masks, and blend modes.
2. **Hierarchical Transforms & Constraints:**
   - Anchor-aware `x`, `y`, `rotation`, `scaleX`, `scaleY`, `opacity`, `skew`.
   - **Constraints:** `IKConstraint` (2-bone & multi-bone inverse kinematics for arms/legs/tails), `DistanceConstraint` (cursor/eye-look pupils!), `TransformConstraint`, `PathConstraint` (objects riding along a curve).
3. **Raster Mesh Deformation:**
   - Subdivide PNG/WebP artwork (like your 32 Renance mascots!) into a triangulated 2D mesh bound to bones — letting **flat PNG mascots bend arms, wag tails, and blink** without redrawing them as vectors!

### C. Motion, Physics & State Machine
- **Keyframe Interpolation:** `hold`, `linear`, `cubicBezier(x1,y1,x2,y2)`, **`spring(stiffness, damping, mass)`**, `elastic`.
- **State Machine:**
  - **Inputs:** `number`, `bool`, `trigger`, `enum`, plus **ViewModel two-way data binding** (e.g., bind `streakCount` or `timerSeconds` directly to text/flame height).
  - **States:** `AnimationState`, `BlendState1D` (e.g., `mood` or `lookX`), `BlendState2D` (e.g., `lookX` + `lookY` eye tracking), `AnyState`, `Entry`, `Exit`.
  - **Listeners & Events:** `pointerDown`, `pointerUp`, `pointerMove`, `click`, `hover`, firing custom typed events back to Flutter/React (`onMascotTapped`, `onChestOpened`).

### D. Embedded Procedural Scripting (`RMX Script`)
- **Why beat Rive here:** Rive's scripting requires their cloud compiler/signing. `RMX` uses a **local sandboxed bytecode/subset** (either **Luau** or a tiny deterministic **TypeScript/JS expression + tick API**):
  - Procedural spring physics (squash-and-stretch tail follow-through, cape/ear lag).
  - Particle emitters (confetti bursts, rising streak embers, ice shards, sparkles) with **zero manual keyframes**.
  - Custom procedural shaders (WGSL on WebGPU / FragmentProgram on Flutter Impeller).

### E. Developer CLI (`rmx`)
Built as a fast single binary (Rust or Go + Node/Python bindings):
- `rmx init <name>` — scaffolds `rmx.config.json`, `scene.rmx`, and agent schema docs.
- `rmx verify` — strict static checks: missing IDs, broken transitions, unreachable states, unused assets, frame-budget warnings.
- `rmx inspect --json` — dumps resolved scene graph, state machine graph, and input contracts.
- `rmx svg2rmx <file.svg>` — converts Figma/Illustrator SVGs into clean named `Node` + `CubicPath` layers.
- `rmx png2rig <file.png>` — auto-generates a quad-mesh + basic breathing/hop rig around any transparent PNG/WebP mascot.
- `rmx preview --frames=0,15,30 --pointer=click@210,210` — headless deterministic PNG frame renderer for CI visual regression tests.
- `rmx build --target=flutter,web` — emits `.rmxb` + auto-generates **type-safe Dart & TypeScript bindings** (so `RenanceMascot` gets autocomplete for `mood`, `onCorrect`, `onWrong`!).
- `rmx live` — local WebSocket server that hot-reloads `.rmxb` straight into running Flutter/Next.js apps on save.

### F. Visual Studio Editor (Web App)
- Built in React + WebGL2/Canvas2D (can run locally via `rmx studio` or hosted on your own domain):
  - Left panel: Layer hierarchy & bone tree.
  - Center: Interactive Artboard canvas (pen tool, mesh editor, bone placement, live State Machine play mode).
  - Right panel: Inspector + Data Binding.
  - Bottom: Dope-sheet timeline + Curve editor + State Machine node graph.
  - **1:1 Round-trip:** Edits save directly back to clean `.rmx` text so both humans in the Studio and AI agents in the terminal edit the **exact same file**.

---

## 4. Phased Roadmap (Realistic Milestones)

| Phase | Scope | Deliverable | Est. Effort |
|---|---|---|---|
| **Phase 0: Spec & Repo** | Define `.rmx` JSON schema + `.rmxb` binary spec + automated test suite | `packages/rmx-spec/` | 2–3 days |
| **Phase 1: MVP Engine + CLI** *(Immediate Renance Win)* | Shapes, gradients, WebP images, cubic + **spring** keyframes, State Machine (`number`/`trigger`/`click`), `rmx verify`, `rmx preview`, `rmx build`, Pure-Dart Flutter player + TS Web player | Powers **Renance Keycap, Streak Flame, Reward Chest & Blue Raccoon** watermark-free in prod! | 1–2 weeks |
| **Phase 2: SVG Importer & Typegen** | `rmx svg2rmx`, clipping masks, trim-paths, auto-generated Dart/TS typed controllers | Import Figma art straight to `.rmx` | 1 week |
| **Phase 3: Bones, IK & Mesh Rigging** | 2D skeletal bones, 2-bone IK, `DistanceConstraint` (eye tracking), `BlendState2D`, `png2rig` triangulated mesh bending | True Duolingo-style bending/blinking raccoon from PNG or Vector | 2–3 weeks |
| **Phase 4: Scripting & Particles** | Sandboxed procedural scripts (spring lag, particle emitters, dynamic text/ViewModel binding) | Infinite embers, confetti, and live score counters inside `.rmxb` | 2 weeks |
| **Phase 5: Visual Studio (`rmx studio`)** | Browser-based timeline, curve editor, bone/mesh tool, and state-machine node graph saving 1:1 to `.rmx` | Full Rive Editor alternative | 4–8 weeks |

---

## 5. Immediate Next Step (Phase 1 for Renance)

If you want to start **right now**, **Phase 1** gives Renance an immediate, production-ready, zero-watermark replacement for the `rive_future/` prototypes we just built:
1. Scaffold `tools/rmx/` (CLI + schema validator + `.rmxb` compiler + headless PNG previewer).
2. Port our 3 existing scenes (`renance_keycap`, `streak_flame`, `renance_raccoon`) to `.rmx` and compile them to `.rmxb`.
3. Ship the tiny **Pure-Dart Flutter runtime** (`<60 KB`, zero NDK) and **TypeScript Web runtime** (`<20 KB gz`) — watermark-free forever.
