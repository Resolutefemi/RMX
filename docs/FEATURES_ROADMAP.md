# RMX Roadmap — Beyond Rive & Lottie

## Shipped (v0.1 – Phase 15)
- [x] **Open Spec & Binary Bundle**: `.rmx.json` ↔ zlib-compressed `.rmxb` (1:1 lossless round-trip)
- [x] **Rust CLI (`cli/rust/`)**: `verify`, `inspect`, `build`, `codegen` (`dart`/`ts`), `svg2rmx`, `png2rig`, `studio`
- [x] **Pure-Dart Flutter Runtime (`rmx_flutter`)**: Zero NDK, `DefaultAssetBundle`, `BlendState1D`, `.rmxb` round-trip tests
- [x] **Zero-Dep React Canvas2D Runtime (`@rmx/react`)**: State machines, `BlendState1D`, `pointerFollow`, `ik2`, **`springBone`**, `$token` themes
- [x] **RMX Studio (Next.js 15, `rive.app` UI/UX)**: Drag nodes, visual timeline lanes with `#3084FF` keyframe diamonds, Undo/Redo, `+R`/`+O`/Delete, Theme Token switcher, browser `.rmxb` export
- [x] **`RMXScript` (`.rmxs`) Language & Live IDE (`/script`)**: `<1ms` compiler + offline **Prompt → `.rmxs` Generator**
- [x] **Single-Mascot Lab (`/mascot`)**: Upload 1 mascot → 8 animated expressions + 6 colorway variants + **Live Voice Lip-Sync** (Web Audio API mic)
- [x] **4-Job GitHub Actions CI**: Rust CLI, Flutter Runtime, Web Runtime, Next.js Website

## Next Milestones
- [ ] **Rust `rmx compile` for `.rmxs`** — Compile `RMXScript` natively in CI
- [ ] **Sprite Atlas Packer** — Pack multi-pose AI-generated mascots into a single `.rmxb` texture atlas
- [ ] **Visual Git PR Diff Action** — Render side-by-side frame diffs on every PR touching `.rmx.json` or `.rmxs`
- [ ] **Wasm Core Runtime** — Share one Rust engine between Web, CLI preview, and native bindings
