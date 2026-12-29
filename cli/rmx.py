#!/usr/bin/env python3
"""RMX CLI — Validator, Inspector, Headless Renderer, and .rmxb Compiler."""

import argparse
import json
import math
import os
import struct
import sys
import zlib
from pathlib import Path
from typing import Any

MAGIC = b"RMXB"
FORMAT_VERSION = 1


def load_scene(project_dir: Path) -> tuple[dict[str, Any], Path]:
    scene_path = project_dir / "scene.rmx.json" if project_dir.is_dir() else project_dir
    if not scene_path.exists():
        raise FileNotFoundError(f"Missing scene file: {scene_path}")
    with open(scene_path, "r", encoding="utf-8") as f:
        return json.load(f), scene_path.parent


def collect_node_ids(nodes: list[dict[str, Any]], ids: set[str], errors: list[str]) -> None:
    for n in nodes:
        nid = n.get("id")
        if not nid:
            errors.append(f"Node of type '{n.get('type')}' is missing an 'id'.")
        elif nid in ids:
            errors.append(f"Duplicate node id '{nid}'.")
        else:
            ids.add(nid)
        if "children" in n:
            collect_node_ids(n["children"], ids, errors)


def verify_scene(scene: dict[str, Any], base_dir: Path) -> list[str]:
    errors: list[str] = []
    art = scene.get("artboard")
    if not isinstance(art, dict):
        return ["Missing 'artboard' object."]
    for k in ("width", "height"):
        if not isinstance(art.get(k), (int, float)) or art[k] <= 0:
            errors.append(f"Artboard '{k}' must be a positive number.")

    assets = scene.get("assets", {})
    for name, meta in assets.items():
        fpath = base_dir / meta.get("file", "")
        if not fpath.exists():
            errors.append(f"Asset '{name}' points to missing file: {fpath}")

    node_ids: set[str] = set()
    collect_node_ids(scene.get("nodes", []), node_ids, errors)

    def check_asset_refs(nodes: list[dict[str, Any]]) -> None:
        for n in nodes:
            if n.get("type") == "image":
                a = n.get("asset")
                if a not in assets:
                    errors.append(f"Image node '{n.get('id')}' references unknown asset '{a}'.")
            check_asset_refs(n.get("children", []))

    check_asset_refs(scene.get("nodes", []))

    anims = scene.get("animations", {})
    for aname, anim in anims.items():
        for tr in anim.get("tracks", []):
            if tr.get("target") not in node_ids:
                errors.append(f"Animation '{aname}' targets unknown node '{tr.get('target')}'.")
            if not tr.get("keyframes"):
                errors.append(f"Animation '{aname}' track for '{tr.get('target')}' has no keyframes.")

    sms = scene.get("stateMachines", {})
    default_sm = art.get("defaultStateMachine")
    if default_sm and default_sm not in sms:
        errors.append(f"defaultStateMachine '{default_sm}' not found in stateMachines.")

    for sm_name, sm in sms.items():
        inputs = sm.get("inputs", {})
        for layer in sm.get("layers", []):
            states = layer.get("states", {})
            entry = layer.get("entry")
            if entry and entry not in states:
                errors.append(f"SM '{sm_name}' layer '{layer.get('name')}' entry '{entry}' missing.")
            for sname, st in states.items():
                if st.get("type") == "blend1d":
                    in_key = st.get("input")
                    if in_key not in inputs:
                        errors.append(f"SM '{sm_name}' blend1d state '{sname}' references unknown input '{in_key}'.")
                    stops = st.get("stops") or []
                    if not stops:
                        errors.append(f"SM '{sm_name}' blend1d state '{sname}' has no stops.")
                    for stop in stops:
                        if stop.get("animation") not in anims:
                            errors.append(f"SM '{sm_name}' blend1d state '{sname}' references unknown animation '{stop.get('animation')}'.")
                elif st.get("animation") not in anims:
                    errors.append(f"SM '{sm_name}' state '{sname}' references unknown animation '{st.get('animation')}'.")
            for tr in layer.get("transitions", []):
                if tr.get("to") not in states:
                    errors.append(f"SM '{sm_name}' transition targets unknown state '{tr.get('to')}'.")
                if tr.get("from") not in (None, "*", *states.keys()):
                    errors.append(f"SM '{sm_name}' transition from unknown state '{tr.get('from')}'.")
                cond = tr.get("condition")
                if cond and cond.get("input") not in inputs:
                    errors.append(f"SM '{sm_name}' transition condition references unknown input '{cond.get('input')}'.")
        for lis in sm.get("listeners", []):
            if lis.get("target") not in node_ids:
                errors.append(f"SM '{sm_name}' listener targets unknown node '{lis.get('target')}'.")
            if lis.get("input") not in inputs:
                errors.append(f"SM '{sm_name}' listener references unknown input '{lis.get('input')}'.")

    return errors


def eval_ease(t: float, ease: Any) -> float:
    t = max(0.0, min(1.0, t))
    if ease == "hold":
        return 0.0 if t < 1.0 else 1.0
    if ease == "easeIn":
        return t * t * t
    if ease == "easeOut":
        return 1.0 - (1.0 - t) ** 3
    if ease == "easeInOut":
        return 4 * t * t * t if t < 0.5 else 1.0 - ((-2 * t + 2) ** 3) / 2.0
    if ease == "spring":
        return 1.0 - math.exp(-6.0 * t) * math.cos(10.0 * t)
    return t


def eval_track(kfs: list[dict[str, Any]], frame: float) -> float:
    if len(kfs) == 1 or frame <= kfs[0]["frame"]:
        return float(kfs[0]["value"])
    if frame >= kfs[-1]["frame"]:
        return float(kfs[-1]["value"])
    for i in range(len(kfs) - 1):
        a, b = kfs[i], kfs[i + 1]
        if a["frame"] <= frame <= b["frame"]:
            span = b["frame"] - a["frame"]
            t = 0.0 if span <= 0 else (frame - a["frame"]) / span
            e = eval_ease(t, a.get("ease", "linear"))
            return float(a["value"]) + (float(b["value"]) - float(a["value"])) * e
    return float(kfs[-1]["value"])


def parse_hex_color(s: str) -> tuple[int, int, int, int]:
    h = s.lstrip("#")
    if len(h) == 6:
        return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255
    if len(h) == 8:
        a = int(h[0:2], 16)
        return int(h[2:4], 16), int(h[4:6], 16), int(h[6:8], 16), a
    return 255, 255, 255, 255


def resolve_paint_color(paint: Any) -> tuple[int, int, int, int]:
    if isinstance(paint, str):
        return parse_hex_color(paint)
    if isinstance(paint, dict) and paint.get("stops"):
        stops = paint["stops"]
        return parse_hex_color(stops[0][1])
    return 255, 255, 255, 255


def cmd_preview(project_dir: Path, frame: float, anim_name: str | None, out_path: Path) -> int:
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("Pillow is required for headless preview (`pip install pillow`).", file=sys.stderr)
        return 1

    scene, base_dir = load_scene(project_dir)
    errs = verify_scene(scene, base_dir)
    if errs:
        for e in errs:
            print(f"ERROR: {e}", file=sys.stderr)
        return 1

    art = scene["artboard"]
    w, h = int(art["width"]), int(art["height"])
    canvas = Image.new("RGBA", (w, h), (26, 26, 26, 255))

    overrides: dict[str, dict[str, float]] = {}
    anims = scene.get("animations", {})
    chosen = anim_name or (next(iter(anims)) if anims else None)
    if chosen and chosen in anims:
        anim = anims[chosen]
        dur = max(1, int(anim.get("duration", 60)))
        f = frame % dur if anim.get("loop") == "loop" else min(frame, dur)
        for tr in anim.get("tracks", []):
            overrides.setdefault(tr["target"], {})[tr["property"]] = eval_track(tr["keyframes"], f)

    loaded_assets: dict[str, Image.Image] = {}
    for aname, meta in scene.get("assets", {}).items():
        loaded_assets[aname] = Image.open(base_dir / meta["file"]).convert("RGBA")

    def draw_node(node: dict[str, Any], px: float, py: float, sx: float, sy: float, op: float) -> None:
        ov = overrides.get(node["id"], {})
        nx = px + ov.get("x", node.get("x", 0.0)) * sx
        ny = py + ov.get("y", node.get("y", 0.0)) * sy
        nsx = sx * ov.get("scaleX", node.get("scaleX", 1.0))
        nsy = sy * ov.get("scaleY", node.get("scaleY", 1.0))
        nop = op * ov.get("opacity", node.get("opacity", 1.0))
        if nop <= 0.01:
            return

        ntype = node.get("type")
        if ntype == "group":
            for ch in node.get("children", []):
                draw_node(ch, nx, ny, nsx, nsy, nop)
        elif ntype in ("rect", "ellipse"):
            rw = node.get("width", 50) * nsx
            rh = node.get("height", 50) * nsy
            x0, y0, x1, y1 = nx - rw / 2, ny - rh / 2, nx + rw / 2, ny + rh / 2
            layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            draw = ImageDraw.Draw(layer)
            fill = node.get("fill")
            stroke = node.get("stroke")
            fc = resolve_paint_color(fill) if fill else None
            if fc:
                fc = (fc[0], fc[1], fc[2], int(fc[3] * nop))
            sc = resolve_paint_color(stroke["paint"]) if stroke else None
            sw = int(stroke.get("width", 2)) if stroke else 0
            if ntype == "ellipse":
                draw.ellipse([x0, y0, x1, y1], fill=fc, outline=sc, width=sw)
            else:
                cr = int(node.get("cornerRadius", 0) * min(nsx, nsy))
                draw.rounded_rectangle([x0, y0, x1, y1], radius=cr, fill=fc, outline=sc, width=sw)
            canvas.alpha_composite(layer)
        elif ntype == "image":
            im = loaded_assets[node["asset"]]
            iw = max(1, int(node.get("width", im.width) * nsx))
            ih = max(1, int(node.get("height", im.height) * nsy))
            resized = im.resize((iw, ih), Image.Resampling.LANCZOS)
            if nop < 0.999:
                r, g, b, a = resized.split()
                a = a.point(lambda p: int(p * nop))
                resized = Image.merge("RGBA", (r, g, b, a))
            canvas.alpha_composite(resized, (int(nx - iw / 2), int(ny - ih / 2)))

    for root_node in scene.get("nodes", []):
        draw_node(root_node, 0.0, 0.0, 1.0, 1.0, 1.0)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="PNG")
    print(f"Rendered {out_path} ({w}x{h}, frame={frame})")
    return 0


def cmd_build(project_dir: Path, out_path: Path) -> int:
    scene, base_dir = load_scene(project_dir)
    errs = verify_scene(scene, base_dir)
    if errs:
        for e in errs:
            print(f"ERROR: {e}", file=sys.stderr)
        return 1

    manifest_bytes = zlib.compress(json.dumps(scene, separators=(",", ":")).encode("utf-8"), level=9)
    assets = scene.get("assets", {})

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(MAGIC)
        f.write(struct.pack("<HI", FORMAT_VERSION, len(manifest_bytes)))
        f.write(manifest_bytes)
        f.write(struct.pack("<H", len(assets)))
        for name, meta in assets.items():
            name_b = name.encode("utf-8")
            raw = (base_dir / meta["file"]).read_bytes()
            f.write(struct.pack("<H", len(name_b)))
            f.write(name_b)
            f.write(struct.pack("<I", len(raw)))
            f.write(raw)

    print(f"Built {out_path} ({out_path.stat().st_size} bytes, {len(assets)} embedded assets)")
    return 0


def cmd_studio(root: Path, port: int, no_open: bool) -> int:
    import functools
    import http.server
    import webbrowser

    serve_root = root.resolve()
    if (serve_root / "studio" / "index.html").exists():
        url = f"http://127.0.0.1:{port}/studio/index.html"
    elif (serve_root / "index.html").exists():
        url = f"http://127.0.0.1:{port}/index.html"
    else:
        print(f"ERROR: No studio/index.html found in {serve_root}", file=sys.stderr)
        return 1

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(serve_root))
    print(f"RMX Studio serving {serve_root} at {url} (Ctrl+C to stop)")
    if not no_open:
        webbrowser.open(url)
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped RMX Studio.")
    return 0


def main() -> int:
    p = argparse.ArgumentParser(prog="rmx", description="RMX Interactive Motion CLI")
    sub = p.add_subparsers(dest="cmd", required=True)

    pv = sub.add_parser("verify", help="Validate an RMX scene")
    pv.add_argument("project", type=Path)

    pi = sub.add_parser("inspect", help="Print resolved scene summary")
    pi.add_argument("project", type=Path)

    pp = sub.add_parser("preview", help="Render a headless PNG frame")
    pp.add_argument("project", type=Path)
    pp.add_argument("--frame", type=float, default=0.0)
    pp.add_argument("--anim", type=str, default=None)
    pp.add_argument("--out", type=Path, required=True)

    pb = sub.add_parser("build", help="Compile scene + assets to .rmxb")
    pb.add_argument("project", type=Path)
    pb.add_argument("--out", type=Path, required=True)

    ps = sub.add_parser("studio", help="Serve RMX Studio over localhost HTTP")
    ps.add_argument("project", type=Path, nargs="?", default=Path("."))
    ps.add_argument("--port", type=int, default=4173)
    ps.add_argument("--no-open", action="store_true")

    args = p.parse_args()
    if args.cmd == "verify":
        scene, base_dir = load_scene(args.project)
        errs = verify_scene(scene, base_dir)
        if errs:
            for e in errs:
                print(f"ERROR: {e}", file=sys.stderr)
            return 1
        print(f"OK: {args.project} verified (0 errors)")
        return 0
    if args.cmd == "inspect":
        scene, base_dir = load_scene(args.project)
        errs = verify_scene(scene, base_dir)
        print(json.dumps({
            "artboard": scene.get("artboard"),
            "assets": list(scene.get("assets", {}).keys()),
            "animations": list(scene.get("animations", {}).keys()),
            "stateMachines": {k: list(v.get("inputs", {}).keys()) for k, v in scene.get("stateMachines", {}).items()},
            "errors": errs,
        }, indent=2))
        return 1 if errs else 0
    if args.cmd == "preview":
        return cmd_preview(args.project, args.frame, args.anim, args.out)
    if args.cmd == "build":
        return cmd_build(args.project, args.out)
    if args.cmd == "studio":
        return cmd_studio(args.project, args.port, args.no_open)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
