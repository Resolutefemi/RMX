<p align="center">
  <img src="website/public/rmx-wordmark.svg" alt="RMX Logo" width="240" />
</p>

<h3 align="center">Open-source, watermark-free, AI-agent-native interactive motion engine.</h3>

<p align="center">
  <strong>Pure-Dart Flutter (zero NDK)</strong> · <strong>React / Canvas2D</strong> · <strong>Rust CLI</strong> · <strong>Next.js Studio Website</strong> · <strong>MIT License</strong>
</p>

---

## Features

- **State Machines & `BlendState1D`** — Layers, triggers, exit times, click listeners, and continuous 1D numeric animation blending.
- **Constraints & IK** — Real-time `pointerFollow` and analytical 2-bone inverse kinematics (`ik2`).
- **AI-Agent-Native CLI (Rust + Python)** — `verify`, `inspect`, `build` (`.rmxb`), `codegen` (`dart`/`ts`), `svg2rmx`, `png2rig`, `preview`, and `studio`.
- **Compact `.rmxb` Binary Format** — Zlib-compressed single-file bundles with embedded assets and lossless 1:1 round-trip to `.rmx.json`.
- **100% MIT & Watermark-Free** — No seat fees, no cloud lock-in, no export paywalls.

## Repository Structure

| Path | Description |
| :--- | :--- |
| `website/` | Full **Next.js 15 + Tailwind CSS** website & interactive Studio (`/`, `/studio`, `/agents`, `/marketplace`, `/docs`, `/pricing`) |
| `cli/rust/` | Zero-dependency Rust CLI (`rmx verify`, `inspect`, `build`, `codegen`, `svg2rmx`, `png2rig`, `studio`) |
| `cli/rmx.py` | Python CLI companion + headless PNG `preview` renderer |
| `runtimes/flutter/` | Pure-Dart, zero-NDK Flutter runtime (`rmx_flutter`) with unit & widget tests |
| `runtimes/web/` | Zero-dependency React / TypeScript Canvas2D runtime (`@rmx/react`) |
| `studio/index.html` | Standalone offline HTML Studio served by `rmx studio` |
| `examples/` | Interactive starters: `renance_keycap`, `eye_tracker`, `streak_flame`, `renance_raccoon`, `blend_mood` |
| `docs/` | Format specification (`SPEC.md`) and architecture overview (`ARCHITECTURE.md`) |

## Quickstart

### Next.js Website & RMX Studio
```bash
cd website
npm install
npm run dev
```

### Rust CLI
```bash
cd cli/rust
cargo test
cargo build --release

./target/release/rmx verify ../../examples/blend_mood
./target/release/rmx build ../../examples/blend_mood --out ../../build/blend_mood.rmxb
./target/release/rmx studio ../.. --port 4173
```

### Flutter Runtime (`rmx_flutter`)
```bash
cd runtimes/flutter
flutter pub get
flutter analyze
flutter test
```

## License

MIT — © RMX Contributors. Zero watermarks forever.
