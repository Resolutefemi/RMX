# RMX — Master Production Roadmap (0% → 100%)

> Mirror of the full engineering roadmap tracking RMX from early foundation (~5–8%) to a complete, multi-user, Rive-class interactive motion platform.

## Tracks Overview
1. **Track 1 — Auth, Database & Cloud Backend** (Accounts, Postgres + RLS, R2/Storage, `/dashboard`, `/u/[username]`)
2. **Track 2 — Community & Marketplace (`RMX Realm`)** (Publish, `/realm/[slug]`, Fork/Remix, Likes, Comments, Search, Notifications)
3. **Track 3 — Real Visual Editor (`RMX Studio 2.0`)** (Pan/Zoom/Handles, Bézier Pen, Bones/Mesh/IK, Graph Editor, Visual State Machine Node Graph, Cloud Auto-Save, Multiplayer)
4. **Track 4 — `RMXScript` (`.rmxs`) Language & Native Compiler** (Real Lexer/Parser/AST in TS + Rust CLI `rmx compile`, CodeMirror/Monaco IDE)
5. **Track 5 — `.rmxb` v2 & Cross-Platform Runtimes** (Rust → Wasm core, `@rmx/react` on npm, `rmx_flutter` on `pub.dev`, `<rmx-player>` Web Component)
6. **Track 6 — AI Mascot Studio & Multi-Pose Pipeline** (Segmentation, AI pose/expression generation, Sprite Atlas packer, LLM Prompt → `.rmxs`, Phoneme lip-sync)
7. **Track 7 — DX, CI, Security & Deployment** (`rmx-diff` PR Action, patch `next`, Playwright E2E, Sentry, Vercel/Cloudflare deploy, GitHub CLI releases)

## Execution Order
- **Sprint 1:** Auth + Database + Cloud Save + `/dashboard`
- **Sprint 2:** RMX Realm Publish, `/realm/[slug]`, Like/Comment/Remix
- **Sprint 3:** Real `RMXScript` AST Parser + Rust `rmx compile` + Code Editor upgrade
- **Sprint 4:** Studio 2.0 Pan/Zoom/Handles + Visual State Machine Node Graph + Curve Editor
- **Sprint 5:** AI Mascot Pose Backend + Atlas Packer + Security Patch + Production Deploy
