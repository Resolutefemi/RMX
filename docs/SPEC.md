# RMX Format Specification (v1)

## 1. Source Format (`scene.rmx.json`)

Every RMX scene is a plain-text UTF-8 JSON document with human-readable node IDs:

```json
{
  "rmx": "1.0",
  "artboard": {
    "name": "ArtboardName",
    "width": 320,
    "height": 320,
    "defaultStateMachine": "MainSM"
  },
  "assets": {
    "wave": { "type": "image", "file": "assets/wave.webp" }
  },
  "nodes": [
    {
      "id": "root",
      "type": "group",
      "x": 160,
      "y": 160,
      "children": [ ... ]
    }
  ],
  "animations": {
    "Idle": {
      "duration": 120,
      "fps": 60,
      "loop": "loop",
      "tracks": [
        {
          "target": "root",
          "property": "y",
          "keyframes": [
            { "frame": 0, "value": 160, "ease": "easeInOut" },
            { "frame": 60, "value": 152, "ease": "easeInOut" },
            { "frame": 120, "value": 160, "ease": "linear" }
          ]
        }
      ]
    }
  },
  "stateMachines": {
    "MainSM": {
      "inputs": {
        "mood": { "type": "number", "default": 0 },
        "onTap": { "type": "trigger" }
      },
      "layers": [
        {
          "name": "Motion",
          "entry": "Idle",
          "states": { "Idle": { "animation": "Idle" } },
          "transitions": []
        }
      ],
      "listeners": [
        { "target": "hitbox", "event": "click", "action": "trigger", "input": "onTap" }
      ]
    }
  }
}
```

### Node Types
- `group`: Transform container (`x`, `y`, `rotation`, `scaleX`, `scaleY`, `opacity`, `children`)
- `rect`: Rounded rectangle (`width`, `height`, `cornerRadius`, `fill`, `stroke`)
- `ellipse`: Ellipse/circle (`width`, `height`, `fill`, `stroke`)
- `path`: Cubic Bézier path (`points: [{x, y, inX, inY, outX, outY}]`, `closed`, `fill`, `stroke`)
- `image`: Embedded raster asset (`asset`, `width`, `height`, `opacity`)

### Paint Types
- Solid hex: `"#FF1A73E8"` or `"#38FFFFFF"` (ARGB or RRGGBB)
- Linear gradient: `{ "type": "linear", "x1": 0, "y1": -80, "x2": 0, "y2": 80, "stops": [[0, "#FF2E86FF"], [1, "#FF1A73E8"]] }`
- Radial gradient: `{ "type": "radial", "x": 0, "y": 0, "r": 110, "stops": [[0, "#66FF9600"], [1, "#00FF9600"]] }`

### Easing Curves
- `"linear"` | `"hold"` | `"easeIn"` | `"easeOut"` | `"easeInOut"` | `"spring"` | `[x1, y1, x2, y2]`

## 2. Compiled Binary Format (`.rmxb`)

Compact container for production apps:
- **Bytes `0..3`:** Magic `RMXB`
- **Bytes `4..5`:** Format version (`uint16`, `1`)
- **Bytes `6..9`:** JSON manifest length (`uint32` little-endian, zlib-compressed)
- **Next N bytes:** zlib-compressed scene JSON (assets stripped to index references)
- **Asset table:** `uint16` asset count, followed for each asset by `[uint16 nameLen][utf8 name][uint32 dataLen][raw WebP/PNG bytes]`
