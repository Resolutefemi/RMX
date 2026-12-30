mod rmxscript;

use flate2::read::ZlibDecoder;
use flate2::write::ZlibEncoder;
use flate2::Compression;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashSet};
use std::env;
use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::ExitCode;

const MAGIC: &[u8; 4] = b"RMXB";
const FORMAT_VERSION: u16 = 1;

#[derive(Debug, Deserialize, Serialize)]
struct Scene {
    rmx: String,
    artboard: Artboard,
    #[serde(default)]
    assets: BTreeMap<String, AssetDef>,
    #[serde(default)]
    nodes: Vec<Value>,
    #[serde(default)]
    constraints: Vec<Value>,
    #[serde(default)]
    animations: BTreeMap<String, Value>,
    #[serde(rename = "stateMachines", default)]
    state_machines: BTreeMap<String, Value>,
}

#[derive(Debug, Deserialize, Serialize)]
struct Artboard {
    name: Option<String>,
    width: f64,
    height: f64,
    #[serde(rename = "defaultStateMachine")]
    default_state_machine: Option<String>,
}

#[derive(Debug, Deserialize, Serialize)]
struct AssetDef {
    #[serde(rename = "type")]
    kind: String,
    file: String,
}

fn load_scene(project: &Path) -> Result<(Scene, Value, PathBuf), String> {
    let scene_path = if project.is_dir() {
        project.join("scene.rmx.json")
    } else {
        project.to_path_buf()
    };
    let raw = fs::read_to_string(&scene_path)
        .map_err(|e| format!("Failed to read {}: {e}", scene_path.display()))?;
    let val: Value =
        serde_json::from_str(&raw).map_err(|e| format!("Invalid JSON: {e}"))?;
    let scene: Scene =
        serde_json::from_value(val.clone()).map_err(|e| format!("Invalid RMX schema: {e}"))?;
    let base_dir = scene_path
        .parent()
        .unwrap_or_else(|| Path::new("."))
        .to_path_buf();
    Ok((scene, val, base_dir))
}

fn collect_nodes(nodes: &[Value], ids: &mut HashSet<String>, assets: &BTreeMap<String, AssetDef>, errors: &mut Vec<String>) {
    for n in nodes {
        let ntype = n.get("type").and_then(|v| v.as_str()).unwrap_or("");
        match n.get("id").and_then(|v| v.as_str()) {
            Some(id) if !id.is_empty() => {
                if !ids.insert(id.to_string()) {
                    errors.push(format!("Duplicate node id '{id}'."));
                }
            }
            _ => errors.push(format!("Node of type '{ntype}' is missing an 'id'.")),
        }
        if ntype == "image" {
            let asset_ref = n.get("asset").and_then(|v| v.as_str()).unwrap_or("");
            let src_ref = n.get("src").and_then(|v| v.as_str()).unwrap_or("");
            if src_ref.is_empty() && !assets.contains_key(asset_ref) {
                errors.push(format!("Image node references unknown asset '{asset_ref}'."));
            }
        }
        if let Some(children) = n.get("children").and_then(|v| v.as_array()) {
            collect_nodes(children, ids, assets, errors);
        }
    }
}

fn verify_scene(scene: &Scene, base_dir: &Path) -> Vec<String> {
    let mut errors = Vec::new();
    if scene.artboard.width <= 0.0 || scene.artboard.height <= 0.0 {
        errors.push("Artboard width and height must be positive.".to_string());
    }
    for (name, meta) in &scene.assets {
        let p = base_dir.join(&meta.file);
        if !p.exists() {
            errors.push(format!("Asset '{name}' points to missing file: {}", p.display()));
        }
    }
    let mut node_ids = HashSet::new();
    collect_nodes(&scene.nodes, &mut node_ids, &scene.assets, &mut errors);

    for c in &scene.constraints {
        let tgt = c.get("target").and_then(|v| v.as_str()).unwrap_or("");
        if !node_ids.contains(tgt) {
            errors.push(format!("Constraint targets unknown node '{tgt}'."));
        }
    }

    for (aname, anim) in &scene.animations {
        if let Some(tracks) = anim.get("tracks").and_then(|v| v.as_array()) {
            for tr in tracks {
                let target = tr.get("target").and_then(|v| v.as_str()).unwrap_or("");
                if !node_ids.contains(target) {
                    errors.push(format!("Animation '{aname}' targets unknown node '{target}'."));
                }
                let has_kf = tr
                    .get("keyframes")
                    .and_then(|v| v.as_array())
                    .map(|a| !a.is_empty())
                    .unwrap_or(false);
                if !has_kf {
                    errors.push(format!("Animation '{aname}' track for '{target}' has no keyframes."));
                }
            }
        }
    }

    if let Some(dsm) = &scene.artboard.default_state_machine {
        if !scene.state_machines.contains_key(dsm) {
            errors.push(format!("defaultStateMachine '{dsm}' not found."));
        }
    }

    for (sm_name, sm) in &scene.state_machines {
        let empty_map = serde_json::Map::new();
        let inputs = sm.get("inputs").and_then(|v| v.as_object()).unwrap_or(&empty_map);
        if let Some(layers) = sm.get("layers").and_then(|v| v.as_array()) {
            for layer in layers {
                let states = layer.get("states").and_then(|v| v.as_object()).unwrap_or(&empty_map);
                if let Some(entry) = layer.get("entry").and_then(|v| v.as_str()) {
                    if !states.contains_key(entry) {
                        errors.push(format!("SM '{sm_name}' entry '{entry}' not in states."));
                    }
                }
                for (sname, st) in states {
                    if st.get("type").and_then(|v| v.as_str()) == Some("blend1d") {
                        let in_key = st.get("input").and_then(|v| v.as_str()).unwrap_or("");
                        if !inputs.contains_key(in_key) {
                            errors.push(format!("SM '{sm_name}' blend1d state '{sname}' references unknown input '{in_key}'."));
                        }
                        match st.get("stops").and_then(|v| v.as_array()) {
                            Some(stops) if !stops.is_empty() => {
                                for stop in stops {
                                    let an = stop.get("animation").and_then(|v| v.as_str()).unwrap_or("");
                                    if !scene.animations.contains_key(an) {
                                        errors.push(format!("SM '{sm_name}' blend1d state '{sname}' references unknown animation '{an}'."));
                                    }
                                }
                            }
                            _ => errors.push(format!("SM '{sm_name}' blend1d state '{sname}' has no stops.")),
                        }
                    } else {
                        let an = st.get("animation").and_then(|v| v.as_str()).unwrap_or("");
                        if !scene.animations.contains_key(an) {
                            errors.push(format!("SM '{sm_name}' state '{sname}' references unknown animation '{an}'."));
                        }
                    }
                }
                if let Some(trs) = layer.get("transitions").and_then(|v| v.as_array()) {
                    for tr in trs {
                        let to = tr.get("to").and_then(|v| v.as_str()).unwrap_or("");
                        if !states.contains_key(to) {
                            errors.push(format!("SM '{sm_name}' transition targets unknown state '{to}'."));
                        }
                        if let Some(cond_in) = tr.pointer("/condition/input").and_then(|v| v.as_str()) {
                            if !inputs.contains_key(cond_in) {
                                errors.push(format!("SM '{sm_name}' condition references unknown input '{cond_in}'."));
                            }
                        }
                    }
                }
            }
        }
        if let Some(listeners) = sm.get("listeners").and_then(|v| v.as_array()) {
            for lis in listeners {
                let tgt = lis.get("target").and_then(|v| v.as_str()).unwrap_or("");
                let inp = lis.get("input").and_then(|v| v.as_str()).unwrap_or("");
                if !node_ids.contains(tgt) {
                    errors.push(format!("SM '{sm_name}' listener targets unknown node '{tgt}'."));
                }
                if !inputs.contains_key(inp) {
                    errors.push(format!("SM '{sm_name}' listener references unknown input '{inp}'."));
                }
            }
        }
    }
    errors
}

fn cmd_build(project: &Path, out: &Path) -> Result<(), String> {
    let (scene, raw_val, base_dir) = load_scene(project)?;
    let errs = verify_scene(&scene, &base_dir);
    if !errs.is_empty() {
        return Err(errs.join("\n"));
    }
    let compact = serde_json::to_vec(&raw_val).map_err(|e| e.to_string())?;
    let mut enc = ZlibEncoder::new(Vec::new(), Compression::best());
    enc.write_all(&compact).map_err(|e| e.to_string())?;
    let compressed = enc.finish().map_err(|e| e.to_string())?;

    if let Some(parent) = out.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let mut buf = Vec::with_capacity(16 + compressed.len());
    buf.extend_from_slice(MAGIC);
    buf.extend_from_slice(&FORMAT_VERSION.to_le_bytes());
    buf.extend_from_slice(&(compressed.len() as u32).to_le_bytes());
    buf.extend_from_slice(&compressed);
    buf.extend_from_slice(&(scene.assets.len() as u16).to_le_bytes());

    for (name, meta) in &scene.assets {
        let nb = name.as_bytes();
        let data = fs::read(base_dir.join(&meta.file)).map_err(|e| e.to_string())?;
        buf.extend_from_slice(&(nb.len() as u16).to_le_bytes());
        buf.extend_from_slice(nb);
        buf.extend_from_slice(&(data.len() as u32).to_le_bytes());
        buf.extend_from_slice(&data);
    }

    fs::write(out, &buf).map_err(|e| e.to_string())?;
    println!("Built {} ({} bytes, {} embedded assets)", out.display(), buf.len(), scene.assets.len());
    Ok(())
}

fn to_pascal(s: &str) -> String {
    s.split(|c: char| !c.is_alphanumeric())
        .filter(|p| !p.is_empty())
        .map(|p| {
            let mut ch = p.chars();
            match ch.next() {
                Some(f) => f.to_uppercase().collect::<String>() + ch.as_str(),
                None => String::new(),
            }
        })
        .collect()
}

fn cmd_codegen(project: &Path, lang: &str, out: &Path) -> Result<(), String> {
    let (scene, _, base_dir) = load_scene(project)?;
    let errs = verify_scene(&scene, &base_dir);
    if !errs.is_empty() {
        return Err(errs.join("\n"));
    }
    let name = to_pascal(scene.artboard.name.as_deref().unwrap_or("RmxScene"));
    let sm_name = scene
        .artboard
        .default_state_machine
        .as_deref()
        .or_else(|| scene.state_machines.keys().next().map(|s| s.as_str()));

    let mut inputs: Vec<(String, String)> = Vec::new();
    if let Some(smn) = sm_name {
        if let Some(map) = scene.state_machines.get(smn).and_then(|v| v.get("inputs")).and_then(|v| v.as_object()) {
            for (k, v) in map {
                let t = v.get("type").and_then(|x| x.as_str()).unwrap_or("number");
                inputs.push((k.clone(), t.to_string()));
            }
        }
    }

    let code = match lang {
        "dart" => {
            let mut s = format!(
                "// GENERATED BY `rmx codegen` — DO NOT EDIT\nimport 'package:rmx_flutter/rmx_flutter.dart';\n\nclass {name}Controller extends RmxController {{\n"
            );
            for (k, t) in &inputs {
                let m = to_pascal(k);
                match t.as_str() {
                    "trigger" => s.push_str(&format!("  void fire{m}() => fire('{k}');\n")),
                    "bool" => s.push_str(&format!("  void set{m}(bool v) => setBool('{k}', v);\n")),
                    _ => s.push_str(&format!("  void set{m}(double v) => setNumber('{k}', v);\n")),
                }
            }
            s.push_str("}\n");
            s
        }
        "ts" => {
            let mut num_fields = Vec::new();
            let mut trig_fields = Vec::new();
            for (k, t) in &inputs {
                if t == "trigger" {
                    trig_fields.push(format!("  {k}?: number;"));
                } else if t == "bool" {
                    num_fields.push(format!("  {k}?: boolean;"));
                } else {
                    num_fields.push(format!("  {k}?: number;"));
                }
            }
            format!(
                "// GENERATED BY `rmx codegen` — DO NOT EDIT\nexport interface {name}Inputs {{\n{}\n}}\nexport interface {name}Triggers {{\n{}\n}}\n",
                num_fields.join("\n"),
                trig_fields.join("\n")
            )
        }
        _ => return Err(format!("Unsupported codegen target '{lang}' (use 'dart' or 'ts').")),
    };

    if let Some(parent) = out.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(out, code).map_err(|e| e.to_string())?;
    println!("Generated {} ({lang})", out.display());
    Ok(())
}

fn extract_attr(tag: &str, attr: &str) -> Option<String> {
    let pat1 = format!("{attr}=\"");
    if let Some(i) = tag.find(&pat1) {
        let rest = &tag[i + pat1.len()..];
        if let Some(j) = rest.find('"') {
            return Some(rest[..j].to_string());
        }
    }
    let pat2 = format!("{attr}='");
    if let Some(i) = tag.find(&pat2) {
        let rest = &tag[i + pat2.len()..];
        if let Some(j) = rest.find('\'') {
            return Some(rest[..j].to_string());
        }
    }
    None
}

fn cmd_svg2rmx(svg_path: &Path, out_path: &Path) -> Result<(), String> {
    let raw = fs::read_to_string(svg_path).map_err(|e| e.to_string())?;
    let mut w = 512.0_f64;
    let mut h = 512.0_f64;
    if let Some(svg_start) = raw.find("<svg") {
        if let Some(end) = raw[svg_start..].find('>') {
            let tag = &raw[svg_start..svg_start + end];
            if let Some(vb) = extract_attr(tag, "viewBox") {
                let parts: Vec<f64> = vb.split(|c: char| c.is_whitespace() || c == ',')
                    .filter(|s| !s.is_empty())
                    .filter_map(|s| s.parse().ok())
                    .collect();
                if parts.len() == 4 {
                    w = parts[2];
                    h = parts[3];
                }
            }
        }
    }

    let mut nodes = Vec::new();
    let mut idx = 0usize;
    let mut cursor = 0usize;
    while let Some(pos) = raw[cursor..].find('<') {
        let abs = cursor + pos;
        let Some(end) = raw[abs..].find('>') else { break };
        let tag = &raw[abs..abs + end + 1];
        cursor = abs + end + 1;

        if tag.starts_with("<rect") {
            idx += 1;
            let rw = extract_attr(tag, "width").and_then(|s| s.parse::<f64>().ok()).unwrap_or(50.0);
            let rh = extract_attr(tag, "height").and_then(|s| s.parse::<f64>().ok()).unwrap_or(50.0);
            let rx = extract_attr(tag, "x").and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0) + rw / 2.0;
            let ry = extract_attr(tag, "y").and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0) + rh / 2.0;
            let cr = extract_attr(tag, "rx").and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
            let fill = extract_attr(tag, "fill").unwrap_or_else(|| "#FF1A73E8".to_string());
            nodes.push(json!({
                "id": extract_attr(tag, "id").unwrap_or_else(|| format!("rect_{idx}")),
                "type": "rect",
                "x": rx, "y": ry, "width": rw, "height": rh, "cornerRadius": cr, "fill": fill
            }));
        } else if tag.starts_with("<circle") || tag.starts_with("<ellipse") {
            idx += 1;
            let cx = extract_attr(tag, "cx").and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
            let cy = extract_attr(tag, "cy").and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
            let r = extract_attr(tag, "r").and_then(|s| s.parse::<f64>().ok());
            let rx = extract_attr(tag, "rx").and_then(|s| s.parse::<f64>().ok()).or(r).unwrap_or(25.0);
            let ry = extract_attr(tag, "ry").and_then(|s| s.parse::<f64>().ok()).or(r).unwrap_or(25.0);
            let fill = extract_attr(tag, "fill").unwrap_or_else(|| "#FF1A73E8".to_string());
            nodes.push(json!({
                "id": extract_attr(tag, "id").unwrap_or_else(|| format!("ellipse_{idx}")),
                "type": "ellipse",
                "x": cx, "y": cy, "width": rx * 2.0, "height": ry * 2.0, "fill": fill
            }));
        } else if tag.starts_with("<path") {
            if let Some(d) = extract_attr(tag, "d") {
                idx += 1;
                let fill = extract_attr(tag, "fill").filter(|f| f != "none");
                let stroke = extract_attr(tag, "stroke").filter(|s| s != "none").map(|p| json!({
                    "paint": p,
                    "width": extract_attr(tag, "stroke-width").and_then(|s| s.parse::<f64>().ok()).unwrap_or(2.0)
                }));
                let mut obj = json!({
                    "id": extract_attr(tag, "id").unwrap_or_else(|| format!("path_{idx}")),
                    "type": "path",
                    "d": d
                });
                if let Some(f) = fill { obj["fill"] = json!(f); }
                if let Some(s) = stroke { obj["stroke"] = s; }
                nodes.push(obj);
            }
        }
    }

    let scene = json!({
        "rmx": "1.0",
        "artboard": { "name": svg_path.file_stem().and_then(|s| s.to_str()).unwrap_or("ImportedSvg"), "width": w, "height": h },
        "nodes": nodes,
        "animations": { "Idle": { "duration": 60, "fps": 60, "loop": "loop", "tracks": [] } }
    });
    if let Some(parent) = out_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(out_path, serde_json::to_string_pretty(&scene).unwrap()).map_err(|e| e.to_string())?;
    println!("Converted {} -> {} ({} nodes)", svg_path.display(), out_path.display(), nodes.len());
    Ok(())
}

fn cmd_png2rig(img_path: &Path, out_dir: &Path) -> Result<(), String> {
    if !img_path.exists() {
        return Err(format!("Image not found: {}", img_path.display()));
    }
    let file_name = img_path
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or("Invalid image filename")?;
    let stem = img_path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("mascot");
    let assets_dir = out_dir.join("assets");
    fs::create_dir_all(&assets_dir).map_err(|e| e.to_string())?;
    fs::copy(img_path, assets_dir.join(file_name)).map_err(|e| e.to_string())?;

    let scene = json!({
        "rmx": "1.0",
        "artboard": {
            "name": to_pascal(stem),
            "width": 420,
            "height": 420,
            "defaultStateMachine": "MascotSM"
        },
        "assets": {
            "character": { "type": "image", "file": format!("assets/{file_name}") }
        },
        "nodes": [
            { "id": "shadow", "type": "ellipse", "x": 210, "y": 382, "width": 190, "height": 28, "fill": "#2E0F172A" },
            {
                "id": "rig_root",
                "type": "group",
                "x": 210,
                "y": 374,
                "children": [
                    { "id": "character_sprite", "type": "image", "asset": "character", "x": 0, "y": -176, "width": 352, "height": 352 }
                ]
            },
            { "id": "hitbox", "type": "rect", "x": 210, "y": 210, "width": 340, "height": 360, "fill": "#00000000" }
        ],
        "animations": {
            "IdleBreathe": {
                "duration": 168,
                "fps": 60,
                "loop": "loop",
                "tracks": [
                    {
                        "target": "rig_root",
                        "property": "scaleY",
                        "keyframes": [
                            { "frame": 0, "value": 1.0, "ease": "easeInOut" },
                            { "frame": 84, "value": 1.03, "ease": "easeInOut" },
                            { "frame": 168, "value": 1.0, "ease": "linear" }
                        ]
                    }
                ]
            },
            "TapHop": {
                "duration": 32,
                "fps": 60,
                "loop": "oneShot",
                "tracks": [
                    {
                        "target": "rig_root",
                        "property": "y",
                        "keyframes": [
                            { "frame": 0, "value": 374, "ease": "easeOut" },
                            { "frame": 6, "value": 378, "ease": "easeOut" },
                            { "frame": 16, "value": 334, "ease": "spring" },
                            { "frame": 32, "value": 374, "ease": "linear" }
                        ]
                    }
                ]
            }
        },
        "stateMachines": {
            "MascotSM": {
                "inputs": { "onTap": { "type": "trigger" } },
                "layers": [
                    {
                        "name": "Motion",
                        "entry": "Idle",
                        "states": {
                            "Idle": { "animation": "IdleBreathe" },
                            "Hop": { "animation": "TapHop" }
                        },
                        "transitions": [
                            { "from": "Idle", "to": "Hop", "condition": { "input": "onTap" } },
                            { "from": "Hop", "to": "Idle", "exitTime": 100 }
                        ]
                    }
                ],
                "listeners": [
                    { "target": "hitbox", "event": "click", "action": "trigger", "input": "onTap" }
                ]
            }
        }
    });

    let out_scene = out_dir.join("scene.rmx.json");
    fs::write(&out_scene, serde_json::to_string_pretty(&scene).unwrap()).map_err(|e| e.to_string())?;
    println!("Auto-rigged {} -> {}", img_path.display(), out_scene.display());
    Ok(())
}

fn mime_for_ext(ext: &str) -> &'static str {
    match ext.to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "webp" => "image/webp",
        "rmxb" => "application/octet-stream",
        _ => "application/octet-stream",
    }
}

fn handle_studio_conn(mut stream: TcpStream, root: &Path) {
    let mut buf = [0u8; 4096];
    let n = match stream.read(&mut buf) {
        Ok(n) if n > 0 => n,
        _ => return,
    };
    let req = String::from_utf8_lossy(&buf[..n]);
    let raw_path = req
        .lines()
        .next()
        .and_then(|l| l.split_whitespace().nth(1))
        .unwrap_or("/");
    let clean = raw_path.split('?').next().unwrap_or("/").trim_start_matches('/');
    let rel = if clean.is_empty() {
        if root.join("studio/index.html").exists() { "studio/index.html" } else { "index.html" }
    } else {
        clean
    };
    if rel.contains("..") {
        let _ = stream.write_all(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 9\r\n\r\nForbidden");
        return;
    }
    let full = root.join(rel);
    if let Ok(bytes) = fs::read(&full) {
        let ext = full.extension().and_then(|s| s.to_str()).unwrap_or("");
        let mime = mime_for_ext(ext);
        let hdr = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nCache-Control: no-store\r\n\r\n",
            bytes.len()
        );
        let _ = stream.write_all(hdr.as_bytes());
        let _ = stream.write_all(&bytes);
    } else {
        let _ = stream.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\n\r\nNot Found");
    }
}

fn cmd_studio(root: &Path, port: u16) -> Result<(), String> {
    let serve_root = fs::canonicalize(root).map_err(|e| e.to_string())?;
    if !serve_root.join("studio/index.html").exists() && !serve_root.join("index.html").exists() {
        return Err(format!("No studio/index.html found in {}", serve_root.display()));
    }
    let addr = format!("127.0.0.1:{port}");
    let listener = TcpListener::bind(&addr).map_err(|e| e.to_string())?;
    println!("RMX Studio serving {} at http://{addr}/studio/index.html", serve_root.display());
    for conn in listener.incoming() {
        if let Ok(stream) = conn {
            handle_studio_conn(stream, &serve_root);
        }
    }
    Ok(())
}

fn cmd_diff(a_path: &Path, b_path: &Path) -> Result<(), String> {
    let (sa, _, _) = load_scene(a_path)?;
    let (sb, _, _) = load_scene(b_path)?;

    let mut nodes_a = HashSet::new();
    let mut nodes_b = HashSet::new();
    let mut dummy_err = Vec::new();
    let empty_assets = BTreeMap::new();
    collect_nodes(&sa.nodes, &mut nodes_a, &empty_assets, &mut dummy_err);
    collect_nodes(&sb.nodes, &mut nodes_b, &empty_assets, &mut dummy_err);

    let added_nodes: Vec<_> = nodes_b.difference(&nodes_a).cloned().collect();
    let removed_nodes: Vec<_> = nodes_a.difference(&nodes_b).cloned().collect();
    let added_anims: Vec<_> = sb.animations.keys().filter(|k| !sa.animations.contains_key(*k)).cloned().collect();
    let removed_anims: Vec<_> = sa.animations.keys().filter(|k| !sb.animations.contains_key(*k)).cloned().collect();

    println!("{}", serde_json::to_string_pretty(&json!({
        "from": a_path.display().to_string(),
        "to": b_path.display().to_string(),
        "artboardChanged": sa.artboard.width != sb.artboard.width || sa.artboard.height != sb.artboard.height,
        "addedNodes": added_nodes,
        "removedNodes": removed_nodes,
        "addedAnimations": added_anims,
        "removedAnimations": removed_anims,
        "constraintDelta": sb.constraints.len() as isize - sa.constraints.len() as isize,
    })).unwrap());
    Ok(())
}

fn cmd_info(target: &Path) -> Result<(), String> {
    let bytes = fs::read(target).map_err(|e| format!("Failed to read {}: {e}", target.display()))?;
    if bytes.len() < 12 || &bytes[0..4] != MAGIC {
        return Err("Not a valid .rmxb file (bad magic header).".to_string());
    }
    let version = u16::from_le_bytes([bytes[4], bytes[5]]);
    let manifest_len = u32::from_le_bytes([bytes[6], bytes[7], bytes[8], bytes[9]]) as usize;
    if 10 + manifest_len + 2 > bytes.len() {
        return Err("Truncated .rmxb manifest.".to_string());
    }
    let mut dec = ZlibDecoder::new(&bytes[10..10 + manifest_len]);
    let mut json_bytes = Vec::new();
    dec.read_to_end(&mut json_bytes).map_err(|e| format!("Corrupt zlib manifest: {e}"))?;
    let val: Value = serde_json::from_slice(&json_bytes).map_err(|e| e.to_string())?;
    let asset_off = 10 + manifest_len;
    let asset_count = u16::from_le_bytes([bytes[asset_off], bytes[asset_off + 1]]);
    println!("{}", serde_json::to_string_pretty(&json!({
        "file": target.display().to_string(),
        "sizeBytes": bytes.len(),
        "formatVersion": version,
        "compressedManifestBytes": manifest_len,
        "embeddedAssets": asset_count,
        "artboard": val["artboard"],
        "animations": val["animations"].as_object().map(|m| m.keys().collect::<Vec<_>>()).unwrap_or_default(),
        "stateMachines": val["stateMachines"].as_object().map(|m| m.keys().collect::<Vec<_>>()).unwrap_or_default()
    })).unwrap());
    Ok(())
}

fn flag_val<'a>(args: &'a [String], key: &str) -> Option<&'a str> {
    args.windows(2).find(|w| w[0] == key).map(|w| w[1].as_str())
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().skip(1).collect();
    if args.is_empty() {
        eprintln!("Usage: rmx <verify|inspect|build|codegen|svg2rmx> <project> [--out PATH] [--lang dart|ts]");
        return ExitCode::from(2);
    }
    let cmd = args[0].as_str();
    let target = args.get(1).map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."));
    let res: Result<(), String> = match cmd {
        "verify" => load_scene(&target).and_then(|(s, _, b)| {
            let e = verify_scene(&s, &b);
            if e.is_empty() { println!("OK: {} verified (0 errors)", target.display()); Ok(()) } else { Err(e.join("\n")) }
        }),
        "inspect" => load_scene(&target).map(|(s, _, b)| {
            let errs = verify_scene(&s, &b);
            println!("{}", serde_json::to_string_pretty(&json!({
                "artboard": s.artboard,
                "assets": s.assets.keys().collect::<Vec<_>>(),
                "animations": s.animations.keys().collect::<Vec<_>>(),
                "stateMachines": s.state_machines.keys().collect::<Vec<_>>(),
                "errors": errs
            })).unwrap());
        }),
        "build" => {
            let out = PathBuf::from(flag_val(&args, "--out").unwrap_or("build/scene.rmxb"));
            cmd_build(&target, &out)
        }
        "codegen" => {
            let lang = flag_val(&args, "--lang").unwrap_or("ts");
            let out = PathBuf::from(flag_val(&args, "--out").unwrap_or(if lang == "dart" { "build/rmx_bindings.dart" } else { "build/rmx_bindings.ts" }));
            cmd_codegen(&target, lang, &out)
        }
        "svg2rmx" => {
            let out = PathBuf::from(flag_val(&args, "--out").unwrap_or("scene.rmx.json"));
            cmd_svg2rmx(&target, &out)
        }
        "png2rig" => {
            let out = PathBuf::from(flag_val(&args, "--out").unwrap_or("rigged_mascot"));
            cmd_png2rig(&target, &out)
        }
        "compile" => {
            let out = PathBuf::from(flag_val(&args, "--out").unwrap_or("build/scene.rmx.json"));
            fs::read_to_string(&target)
                .map_err(|e| format!("Failed to read {}: {e}", target.display()))
                .and_then(|src| rmxscript::compile_rmxscript(&src))
                .and_then(|val| {
                    if let Some(parent) = out.parent() {
                        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
                    }
                    let txt = serde_json::to_string_pretty(&val).map_err(|e| e.to_string())?;
                    fs::write(&out, txt).map_err(|e| e.to_string())?;
                    println!("Compiled {} -> {}", target.display(), out.display());
                    Ok(())
                })
        }
        "info" => cmd_info(&target),
        "diff" => match args.get(2).map(PathBuf::from) {
            Some(other) => cmd_diff(&target, &other),
            None => Err("Usage: rmx diff <sceneA> <sceneB>".to_string()),
        },
        "studio" => {
            let port: u16 = flag_val(&args, "--port").and_then(|s| s.parse().ok()).unwrap_or(4173);
            let dir = args.get(1).filter(|s| !s.starts_with("--")).map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."));
            cmd_studio(&dir, port)
        }
        _ => Err(format!("Unknown command '{cmd}'")),
    };
    match res {
        Ok(()) => ExitCode::SUCCESS,
        Err(msg) => {
            eprintln!("ERROR: {msg}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verify_valid_scene_passes() {
        let val = json!({
            "rmx": "1.0",
            "artboard": { "name": "Box", "width": 100, "height": 100 },
            "nodes": [{ "id": "b1", "type": "rect", "width": 40, "height": 40 }],
            "animations": {}
        });
        let scene: Scene = serde_json::from_value(val).unwrap();
        assert!(verify_scene(&scene, Path::new(".")).is_empty());
    }

    #[test]
    fn verify_catches_missing_animation_target() {
        let val = json!({
            "rmx": "1.0",
            "artboard": { "name": "Box", "width": 100, "height": 100 },
            "nodes": [{ "id": "b1", "type": "rect", "width": 40, "height": 40 }],
            "animations": {
                "Idle": { "duration": 60, "tracks": [{ "target": "ghost", "property": "x", "keyframes": [{"frame": 0, "value": 0}] }] }
            }
        });
        let scene: Scene = serde_json::from_value(val).unwrap();
        let errs = verify_scene(&scene, Path::new("."));
        assert!(errs.iter().any(|e| e.contains("ghost")));
    }

    #[test]
    fn studio_mime_types_match() {
        assert!(mime_for_ext("html").starts_with("text/html"));
        assert!(mime_for_ext("json").starts_with("application/json"));
        assert_eq!(mime_for_ext("png"), "image/png");
    }
}
