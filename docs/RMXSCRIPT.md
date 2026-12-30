# RMXScript (`.rmxs`) Language Specification — v0.1

**RMXScript** is RMX's lightweight, human- and AI-agent-friendly motion scripting language. It compiles deterministically in `<1ms` into standard `.rmx.json` scenes and `.rmxb` binary bundles.

## Core Syntax

### 1. Scene Declaration
```rmxs
scene <Name> <Width>x<Height>
```

### 2. Shape & Emitter Primitives
```rmxs
orb = ellipse(160, 160, 128, 128, "#FF3084FF")
card = rect(160, 160, 180, 120, "#FF111111")
sparks = emitter(160, 110, 8, 55, "#FFFFD54F")
```

### 3. States & Procedural Motion (`wave`)
```rmxs
state idle {
  orb.y = wave(160, 16, 1)
  orb.scaleX = wave(1.0, 0.06, 1)
  orb.scaleY = wave(1.0, -0.06, 1)
}
```
- `wave(base, amplitude, cycles)` compiles into smooth eased sinusoidal keyframes across the clip duration.
- Direct numeric assignments (e.g., `orb.opacity = 0.5`) compile into static keyframe tracks.

### 4. Constraints & Interactivity
```rmxs
follow pupil_l anchor(116, 144) max(12)
on tap -> state excited
```

## Theme Tokens (One-File Multi-Theme)
Any shape `fill` or `stroke` may reference a token (e.g., `"$primary"`). Runtimes resolve tokens from the active `theme` map at draw time — zero duplicate animation files required.

## Live IDE
Try RMXScript live in the browser at `/script` inside `website/`, including the offline **Prompt → `.rmxs` Generator** and one-click `.rmxb` export.
