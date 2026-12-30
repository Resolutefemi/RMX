use serde_json::{json, Value};
use std::collections::{BTreeMap, HashSet};
use std::f64::consts::PI;

#[derive(Debug, Clone, PartialEq)]
enum TokKind {
    Ident(String),
    Number(f64),
    Str(String),
    LParen,
    RParen,
    LBrace,
    RBrace,
    Comma,
    Dot,
    Eq,
    Arrow,
    Newline,
    Eof,
}

#[derive(Debug, Clone)]
struct Token {
    kind: TokKind,
    line: usize,
    col: usize,
}

fn tokenize(src: &str) -> Result<Vec<Token>, String> {
    let chars: Vec<char> = src.chars().collect();
    let mut i = 0;
    let mut line = 1;
    let mut col = 1;
    let mut out = Vec::new();

    while i < chars.len() {
        let ch = chars[i];
        if ch == ' ' || ch == '\t' || ch == '\r' {
            i += 1;
            col += 1;
            continue;
        }
        if ch == '\n' {
            out.push(Token { kind: TokKind::Newline, line, col });
            i += 1;
            line += 1;
            col = 1;
            continue;
        }
        if ch == '#' || (ch == '/' && i + 1 < chars.len() && chars[i + 1] == '/') {
            while i < chars.len() && chars[i] != '\n' {
                i += 1;
            }
            continue;
        }
        match ch {
            '(' => { out.push(Token { kind: TokKind::LParen, line, col }); i += 1; col += 1; }
            ')' => { out.push(Token { kind: TokKind::RParen, line, col }); i += 1; col += 1; }
            '{' => { out.push(Token { kind: TokKind::LBrace, line, col }); i += 1; col += 1; }
            '}' => { out.push(Token { kind: TokKind::RBrace, line, col }); i += 1; col += 1; }
            ',' => { out.push(Token { kind: TokKind::Comma, line, col }); i += 1; col += 1; }
            '.' => { out.push(Token { kind: TokKind::Dot, line, col }); i += 1; col += 1; }
            '=' => { out.push(Token { kind: TokKind::Eq, line, col }); i += 1; col += 1; }
            '-' if i + 1 < chars.len() && chars[i + 1] == '>' => {
                out.push(Token { kind: TokKind::Arrow, line, col });
                i += 2;
                col += 2;
            }
            '"' | '\'' => {
                let quote = ch;
                let start_col = col;
                i += 1;
                col += 1;
                let mut s = String::new();
                while i < chars.len() && chars[i] != quote {
                    if chars[i] == '\n' {
                        return Err(format!("{line}:{start_col}: Unterminated string literal"));
                    }
                    s.push(chars[i]);
                    i += 1;
                    col += 1;
                }
                if i >= chars.len() {
                    return Err(format!("{line}:{start_col}: Unterminated string literal"));
                }
                i += 1;
                col += 1;
                out.push(Token { kind: TokKind::Str(s), line, col: start_col });
            }
            c if c.is_ascii_digit() || (c == '-' && i + 1 < chars.len() && chars[i + 1].is_ascii_digit()) => {
                let start_col = col;
                let mut raw = String::new();
                raw.push(c);
                i += 1;
                col += 1;
                while i < chars.len() && (chars[i].is_ascii_digit() || chars[i] == '.') {
                    raw.push(chars[i]);
                    i += 1;
                    col += 1;
                }
                let val: f64 = raw.parse().map_err(|_| format!("{line}:{start_col}: Invalid number '{raw}'"))?;
                out.push(Token { kind: TokKind::Number(val), line, col: start_col });
            }
            c if c.is_ascii_alphabetic() || c == '_' => {
                let start_col = col;
                let mut ident = String::new();
                while i < chars.len() && (chars[i].is_ascii_alphanumeric() || chars[i] == '_') {
                    ident.push(chars[i]);
                    i += 1;
                    col += 1;
                }
                out.push(Token { kind: TokKind::Ident(ident), line, col: start_col });
            }
            other => return Err(format!("{line}:{col}: Unexpected character '{other}'")),
        }
    }
    out.push(Token { kind: TokKind::Eof, line, col });
    Ok(out)
}

#[derive(Debug)]
struct Parser {
    toks: Vec<Token>,
    pos: usize,
}

impl Parser {
    fn peek(&self) -> &Token {
        &self.toks[self.pos.min(self.toks.len() - 1)]
    }
    fn bump(&mut self) -> Token {
        let t = self.peek().clone();
        if self.pos < self.toks.len() - 1 {
            self.pos += 1;
        }
        t
    }
    fn skip_newlines(&mut self) {
        while matches!(self.peek().kind, TokKind::Newline) {
            self.bump();
        }
    }
    fn expect_ident(&mut self) -> Result<String, String> {
        let t = self.bump();
        match t.kind {
            TokKind::Ident(s) => Ok(s),
            _ => Err(format!("{}:{}: Expected identifier, got {:?}", t.line, t.col, t.kind)),
        }
    }
    fn expect_num(&mut self) -> Result<f64, String> {
        let t = self.bump();
        match t.kind {
            TokKind::Number(n) => Ok(n),
            _ => Err(format!("{}:{}: Expected number, got {:?}", t.line, t.col, t.kind)),
        }
    }
    fn expect_str(&mut self) -> Result<String, String> {
        let t = self.bump();
        match t.kind {
            TokKind::Str(s) => Ok(s),
            _ => Err(format!("{}:{}: Expected string, got {:?}", t.line, t.col, t.kind)),
        }
    }
    fn expect(&mut self, kind: TokKind) -> Result<(), String> {
        let t = self.bump();
        if t.kind == kind {
            Ok(())
        } else {
            Err(format!("{}:{}: Expected {:?}, got {:?}", t.line, t.col, kind, t.kind))
        }
    }
}

fn build_wave_keyframes(base: f64, amp: f64, cycles: f64, duration: u32) -> Value {
    let c = cycles.round().clamp(1.0, 6.0) as u32;
    let steps = c * 4;
    let mut kfs = Vec::new();
    for i in 0..=steps {
        let t = i as f64 / steps as f64;
        let frame = (t * duration as f64).round() as u32;
        let val = ((base + (t * 2.0 * PI * c as f64).sin() * amp) * 1000.0).round() / 1000.0;
        kfs.push(json!({ "frame": frame, "value": val, "ease": "easeInOut" }));
    }
    Value::Array(kfs)
}

pub fn compile_rmxscript(src: &str) -> Result<Value, String> {
    let toks = tokenize(src)?;
    let mut p = Parser { toks, pos: 0 };

    let mut art_name = "RmxScriptScene".to_string();
    let mut art_w: u32 = 320;
    let mut art_h: u32 = 320;
    let mut nodes: Vec<Value> = Vec::new();
    let mut node_ids: HashSet<String> = HashSet::new();
    let mut constraints: Vec<Value> = Vec::new();
    let mut animations: BTreeMap<String, Value> = BTreeMap::new();
    let mut transitions: Vec<Value> = Vec::new();

    loop {
        p.skip_newlines();
        if matches!(p.peek().kind, TokKind::Eof) {
            break;
        }
        let kw_tok = p.bump();
        let kw = match kw_tok.kind {
            TokKind::Ident(s) => s,
            other => return Err(format!("{}:{}: Expected statement, got {:?}", kw_tok.line, kw_tok.col, other)),
        };

        match kw.as_str() {
            "scene" => {
                art_name = p.expect_ident()?;
                art_w = p.expect_num()?.max(1.0) as u32;
                let xh = p.expect_ident()?;
                art_h = xh
                    .strip_prefix('x')
                    .and_then(|s| s.parse::<u32>().ok())
                    .ok_or_else(|| format!("Invalid scene dimensions height '{xh}'"))?;
            }
            "state" | "expr" => {
                let sname = p.expect_ident()?;
                p.expect(TokKind::LBrace)?;
                let mut tracks = Vec::new();
                loop {
                    p.skip_newlines();
                    if matches!(p.peek().kind, TokKind::RBrace) {
                        p.bump();
                        break;
                    }
                    if matches!(p.peek().kind, TokKind::Eof) {
                        return Err(format!("Unclosed state block '{sname}'"));
                    }
                    let target = p.expect_ident()?;
                    if !node_ids.contains(&target) {
                        return Err(format!("Unknown animation target '{target}' in state '{sname}'"));
                    }
                    p.expect(TokKind::Dot)?;
                    let prop = p.expect_ident()?;
                    p.expect(TokKind::Eq)?;
                    let val_tok = p.bump();
                    let kfs = match val_tok.kind {
                        TokKind::Number(n) => json!([{ "frame": 0, "value": n }]),
                        TokKind::Ident(fn_name) if fn_name == "wave" || fn_name == "pulse" => {
                            p.expect(TokKind::LParen)?;
                            let a = p.expect_num()?;
                            p.expect(TokKind::Comma)?;
                            let b = p.expect_num()?;
                            let c = if matches!(p.peek().kind, TokKind::Comma) {
                                p.bump();
                                p.expect_num()?
                            } else {
                                1.0
                            };
                            p.expect(TokKind::RParen)?;
                            if fn_name == "pulse" {
                                build_wave_keyframes((a + b) * 0.5, (b - a) * 0.5, c, 120)
                            } else {
                                build_wave_keyframes(a, b, c, 120)
                            }
                        }
                        other => return Err(format!("{}:{}: Unsupported expression {:?}", val_tok.line, val_tok.col, other)),
                    };
                    tracks.push(json!({ "target": target, "property": prop, "keyframes": kfs }));
                }
                animations.insert(sname, json!({
                    "duration": 120,
                    "fps": 60,
                    "loop": "loop",
                    "tracks": tracks
                }));
            }
            "follow" | "spring" => {
                let ctype = if kw == "follow" { "pointerFollow" } else { "springBone" };
                let target = p.expect_ident()?;
                if !node_ids.contains(&target) {
                    return Err(format!("Unknown {kw} target '{target}'"));
                }
                let anchor_kw = p.expect_ident()?;
                if anchor_kw != "anchor" {
                    return Err(format!("Expected 'anchor' after '{kw} {target}'"));
                }
                p.expect(TokKind::LParen)?;
                let ax = p.expect_num()?;
                p.expect(TokKind::Comma)?;
                let ay = p.expect_num()?;
                p.expect(TokKind::RParen)?;
                let max_kw = p.expect_ident()?;
                if max_kw != "max" {
                    return Err("Expected 'max(distance)'".to_string());
                }
                p.expect(TokKind::LParen)?;
                let max_d = p.expect_num()?;
                p.expect(TokKind::RParen)?;
                constraints.push(json!({
                    "id": format!("{kw}_{target}"),
                    "type": ctype,
                    "target": target,
                    "anchorX": ax,
                    "anchorY": ay,
                    "maxDistance": max_d
                }));
            }
            "on" => {
                let _evt = p.expect_ident()?;
                p.expect(TokKind::Arrow)?;
                let st_kw = p.expect_ident()?;
                if st_kw != "state" {
                    return Err("Expected 'state' after '->'".to_string());
                }
                let target_state = p.expect_ident()?;
                transitions.push(json!({
                    "from": "*",
                    "to": target_state,
                    "condition": { "input": "onTap" }
                }));
            }
            id => {
                p.expect(TokKind::Eq)?;
                let fn_name = p.expect_ident()?;
                p.expect(TokKind::LParen)?;
                match fn_name.as_str() {
                    "rect" | "ellipse" => {
                        let x = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let y = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let w = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let h = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let fill = p.expect_str()?;
                        p.expect(TokKind::RParen)?;
                        node_ids.insert(id.to_string());
                        let mut n = json!({ "id": id, "type": fn_name, "x": x, "y": y, "width": w, "height": h, "fill": fill });
                        if fn_name == "rect" {
                            n["cornerRadius"] = json!(16);
                        }
                        nodes.push(n);
                    }
                    "sprite" => {
                        let x = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let y = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let w = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let h = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let src_path = p.expect_str()?;
                        p.expect(TokKind::RParen)?;
                        node_ids.insert(id.to_string());
                        nodes.push(json!({ "id": id, "type": "image", "x": x, "y": y, "width": w, "height": h, "src": src_path }));
                    }
                    "emitter" => {
                        let x = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let y = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let rate = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let speed = p.expect_num()?;
                        p.expect(TokKind::Comma)?;
                        let color = p.expect_str()?;
                        p.expect(TokKind::RParen)?;
                        node_ids.insert(id.to_string());
                        nodes.push(json!({
                            "id": id, "type": "emitter", "x": x, "y": y,
                            "rate": rate, "speed": speed, "spread": 1.4,
                            "gravity": -20, "life": 1.2, "colors": [color, "#FFFF9600"]
                        }));
                    }
                    other => return Err(format!("Unknown node constructor '{other}'")),
                }
            }
        }
    }

    if animations.is_empty() {
        animations.insert("idle".to_string(), json!({ "duration": 120, "fps": 60, "loop": "loop", "tracks": [] }));
    }
    let mut states_map = serde_json::Map::new();
    for k in animations.keys() {
        states_map.insert(k.clone(), json!({ "animation": k }));
    }
    let entry = animations.keys().next().cloned().unwrap_or_else(|| "idle".to_string());
    let inputs = if transitions.is_empty() { json!({}) } else { json!({ "onTap": { "type": "trigger" } }) };
    let listeners = if !transitions.is_empty() && !nodes.is_empty() {
        let first_id = nodes[0]["id"].as_str().unwrap_or("");
        json!([{ "target": first_id, "event": "click", "action": "trigger", "input": "onTap" }])
    } else {
        json!([])
    };

    Ok(json!({
        "rmx": "1.0",
        "artboard": {
            "name": art_name,
            "width": art_w,
            "height": art_h,
            "defaultStateMachine": "ScriptSM"
        },
        "nodes": nodes,
        "constraints": constraints,
        "animations": animations,
        "stateMachines": {
            "ScriptSM": {
                "inputs": inputs,
                "layers": [{
                    "name": "Main",
                    "entry": entry,
                    "states": states_map,
                    "transitions": transitions
                }],
                "listeners": listeners
            }
        }
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compiles_valid_rmxscript_with_sprite_and_wave() {
        let src = r##"
            scene MascotHero 320x320
            shadow = ellipse(160, 266, 128, 22, "#40000000")
            mascot = sprite(160, 166, 180, 180, "/mascots/wave.webp")
            state idle {
                mascot.y = wave(166, 14, 1)
                mascot.scaleY = pulse(0.95, 1.05, 1)
            }
            on tap -> state idle
        "##;
        let out = compile_rmxscript(src).expect("should compile");
        assert_eq!(out["artboard"]["name"], "MascotHero");
        assert_eq!(out["nodes"].as_array().unwrap().len(), 2);
        assert_eq!(out["animations"]["idle"]["tracks"].as_array().unwrap().len(), 2);
    }

    #[test]
    fn rejects_unknown_target() {
        let src = r#"
            scene Bad 100x100
            state idle {
                ghost.y = 10
            }
        "#;
        let err = compile_rmxscript(src).unwrap_err();
        assert!(err.contains("ghost"));
    }
}
