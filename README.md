# RMX — Open, Watermark-Free Interactive Motion Engine

**RMX** is an open-source, AI-agent-native interactive vector & character animation engine, CLI, and cross-platform runtime for **Flutter** and **Web**.

Designed to combine **Lottie's** openness with **Rive's** interactive State Machines — **without** watermarks, cloud lock-in, or mandatory C++/NDK native bloat.

## Why RMX?
- **100% Watermark-Free & MIT Licensed** — compile and ship `.rmxb` locally or in CI with no account or paywall.
- **Zero-NDK Flutter Runtime** — pure Dart `CustomPainter` + `AnimationController` (`runtimes/flutter/`).
- **Lightweight Web Runtime** — zero-dependency React + Canvas2D player (`runtimes/web/`).
- **AI-Native `.rmx.json` Format** — readable, deterministic IDs (`"head"`, `"flame"`, `"key_face"`), clean Git diffs.
- **Interactive State Machines** — `number`, `bool`, and `trigger` inputs, `click` / `pointer` listeners, `cubic`, `linear`, and **`spring`** interpolation.
- **Built-in CLI (`cli/rmx.py`)** — `verify`, `inspect`, `preview` (headless PNG renderer), and `build` (`.rmxb` binary compiler).

## Quick Start

```bash
# Verify a scene
python cli/rmx.py verify examples/renance_keycap

# Render headless preview PNG
python cli/rmx.py preview examples/renance_keycap --frame 10 --out build/keycap.png

# Build compact binary bundle (.rmxb)
python cli/rmx.py build examples/renance_raccoon --out build/renance_raccoon.rmxb
```

## Repo Structure
- `cli/` — RMX validator, headless PNG renderer, and `.rmxb` binary compiler
- `runtimes/flutter/` — Pure-Dart Flutter `RmxPlayer` & `RmxController`
- `runtimes/web/` — Zero-dep React/TypeScript `<RmxPlayer />`
- `examples/` — Working `renance_keycap`, `streak_flame`, and `renance_raccoon` scenes
- `docs/` — [Format Spec](docs/SPEC.md) & Architecture Masterplan
