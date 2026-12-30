library rmx_flutter;

import 'dart:convert';
import 'dart:io' show zlib;
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

/// Drives inputs and one-shot triggers on an [RmxPlayer] widget.
class RmxController extends ChangeNotifier {
  final Map<String, Object> _inputs = <String, Object>{};
  final Set<String> _pendingTriggers = <String>{};

  void setNumber(String name, double value) {
    if (_inputs[name] == value) return;
    _inputs[name] = value;
    notifyListeners();
  }

  void setBool(String name, bool value) {
    if (_inputs[name] == value) return;
    _inputs[name] = value;
    notifyListeners();
  }

  void fire(String trigger) {
    _pendingTriggers.add(trigger);
    notifyListeners();
  }

  Object? valueOf(String name) => _inputs[name];

  bool consumeTrigger(String name) => _pendingTriggers.remove(name);
}

/// Pure-Dart, zero-NDK player for `.rmx.json` and compiled `.rmxb` scenes.
class RmxPlayer extends StatefulWidget {
  const RmxPlayer.asset(
    this.assetPath, {
    super.key,
    this.controller,
    this.data = const <String, Object>{},
    this.theme = const <String, String>{},
    this.width,
    this.height,
    this.onTap,
  }) : isBinary = false;

  const RmxPlayer.binaryAsset(
    this.assetPath, {
    super.key,
    this.controller,
    this.data = const <String, Object>{},
    this.theme = const <String, String>{},
    this.width,
    this.height,
    this.onTap,
  }) : isBinary = true;

  final String assetPath;
  final bool isBinary;
  final RmxController? controller;
  final Map<String, Object> data;
  final Map<String, String> theme;
  final double? width;
  final double? height;
  final VoidCallback? onTap;

  @override
  State<RmxPlayer> createState() => _RmxPlayerState();
}

class _RmxPlayerState extends State<RmxPlayer> with SingleTickerProviderStateMixin {
  Map<String, dynamic>? _scene;
  final Map<String, ui.Image> _images = <String, ui.Image>{};
  final List<_LayerState> _layers = <_LayerState>[];
  final Map<String, List<_RmxParticle>> _particles = <String, List<_RmxParticle>>{};
  final Map<String, double> _spawnAcc = <String, double>{};
  final Map<String, _SpringState> _springs = <String, _SpringState>{};
  final math.Random _rng = math.Random();
  late final Ticker _ticker;
  Duration _lastElapsed = Duration.zero;
  Offset? _pointer;

  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_onTick)..start();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_loaded) {
      _loaded = true;
      _load(DefaultAssetBundle.of(context));
    }
  }

  Future<void> _load(AssetBundle bundle) async {
    late final Map<String, dynamic> scene;
    if (widget.isBinary) {
      final ByteData rawBin = await bundle.load(widget.assetPath);
      final Uint8List bytes = rawBin.buffer.asUint8List();
      final ByteData view = ByteData.sublistView(bytes);
      final int manifestLen = view.getUint32(6, Endian.little);
      final List<int> decodedJson = zlib.decode(bytes.sublist(10, 10 + manifestLen));
      scene = jsonDecode(utf8.decode(decodedJson)) as Map<String, dynamic>;
      int offset = 10 + manifestLen;
      final int assetCount = view.getUint16(offset, Endian.little);
      offset += 2;
      for (int i = 0; i < assetCount; i++) {
        final int nameLen = view.getUint16(offset, Endian.little);
        offset += 2;
        final String name = utf8.decode(bytes.sublist(offset, offset + nameLen));
        offset += nameLen;
        final int dataLen = view.getUint32(offset, Endian.little);
        offset += 4;
        final Uint8List imgBytes = bytes.sublist(offset, offset + dataLen);
        offset += dataLen;
        final ui.Codec codec = await ui.instantiateImageCodec(imgBytes);
        final ui.FrameInfo fi = await codec.getNextFrame();
        _images[name] = fi.image;
      }
    } else {
      final String raw = await bundle.loadString(widget.assetPath);
      scene = jsonDecode(raw) as Map<String, dynamic>;
      final String baseDir = widget.assetPath.contains('/')
          ? widget.assetPath.substring(0, widget.assetPath.lastIndexOf('/'))
          : '';
      final Map<String, dynamic> assets =
          (scene['assets'] as Map<String, dynamic>?) ?? <String, dynamic>{};
      for (final MapEntry<String, dynamic> e in assets.entries) {
        final String file = (e.value as Map<String, dynamic>)['file'].toString();
        final String fullPath = baseDir.isEmpty ? file : '$baseDir/$file';
        final ByteData data = await bundle.load(fullPath);
        final ui.Codec codec =
            await ui.instantiateImageCodec(data.buffer.asUint8List());
        final ui.FrameInfo fi = await codec.getNextFrame();
        _images[e.key] = fi.image;
      }
    }

    final Map<String, dynamic> art = scene['artboard'] as Map<String, dynamic>;
    final String? smName = art['defaultStateMachine']?.toString();
    final Map<String, dynamic>? sm = smName == null
        ? null
        : (scene['stateMachines'] as Map<String, dynamic>?)?[smName]
            as Map<String, dynamic>?;
    final List<dynamic> layers = (sm?['layers'] as List<dynamic>?) ?? <dynamic>[];
    _layers
      ..clear()
      ..addAll(layers.map((dynamic l) {
        final Map<String, dynamic> m = l as Map<String, dynamic>;
        return _LayerState(def: m, current: m['entry'].toString());
      }));

    if (mounted) setState(() => _scene = scene);
  }

  void _onTick(Duration elapsed) {
    if (_scene == null) return;
    final double dt = ((elapsed - _lastElapsed).inMicroseconds / 1e6).clamp(0.0, 0.05);
    _lastElapsed = elapsed;

    final Map<String, dynamic> anims =
        (_scene!['animations'] as Map<String, dynamic>?) ?? <String, dynamic>{};
    final Map<String, dynamic> art = _scene!['artboard'] as Map<String, dynamic>;
    final String? smName = art['defaultStateMachine']?.toString();
    final Map<String, dynamic>? sm = smName == null
        ? null
        : (_scene!['stateMachines'] as Map<String, dynamic>?)?[smName]
            as Map<String, dynamic>?;
    final Map<String, dynamic> inputs =
        (sm?['inputs'] as Map<String, dynamic>?) ?? <String, dynamic>{};

    for (final _LayerState ls in _layers) {
      final Map<String, dynamic> states =
          ls.def['states'] as Map<String, dynamic>;
      final Map<String, dynamic>? curSt =
          states[ls.current] as Map<String, dynamic>?;
      String? animName = curSt?['animation']?.toString();
      if (animName == null && curSt?['type'] == 'blend1d') {
        final List<dynamic>? stops = curSt?['stops'] as List<dynamic>?;
        if (stops != null && stops.isNotEmpty) {
          animName = (stops.first as Map<String, dynamic>)['animation']?.toString();
        }
      }
      final Map<String, dynamic>? anim =
          animName == null ? null : anims[animName] as Map<String, dynamic>?;
      if (anim == null) continue;

      final double fps = ((anim['fps'] as num?) ?? 60).toDouble();
      final double dur = ((anim['duration'] as num?) ?? 60).toDouble();
      ls.frame += dt * fps;
      if (anim['loop'] == 'loop' && dur > 0) {
        ls.frame %= dur;
      } else if (ls.frame > dur) {
        ls.frame = dur;
      }

      for (final dynamic rawTr
          in (ls.def['transitions'] as List<dynamic>?) ?? <dynamic>[]) {
        final Map<String, dynamic> tr = rawTr as Map<String, dynamic>;
        final String from = tr['from'].toString();
        final String to = tr['to'].toString();
        if ((from != '*' && from != ls.current) || to == ls.current) continue;
        final num? exitTime = tr['exitTime'] as num?;
        if (exitTime != null && dur > 0 && (ls.frame / dur) * 100 < exitTime) {
          continue;
        }
        bool ok = true;
        final Map<String, dynamic>? cond =
            tr['condition'] as Map<String, dynamic>?;
        if (cond != null) {
          final String inName = cond['input'].toString();
          final Map<String, dynamic>? inDef =
              inputs[inName] as Map<String, dynamic>?;
          if (inDef?['type'] == 'trigger') {
            ok = widget.controller?.consumeTrigger(inName) ?? false;
          } else {
            final Object? cur = widget.controller?.valueOf(inName) ?? inDef?['default'] ?? 0;
            final Object? target = cond['value'] ?? 0;
            ok = cur == target;
          }
        }
        if (ok) {
          ls.current = to;
          ls.frame = 0;
          break;
        }
      }
      for (final dynamic rawNode in (_scene!['nodes'] as List<dynamic>?) ?? <dynamic>[]) {
        _stepEmitters(rawNode as Map<String, dynamic>, dt);
      }
    }
    for (final dynamic rawC in (_scene!['constraints'] as List<dynamic>?) ?? <dynamic>[]) {
      final Map<String, dynamic> c = rawC as Map<String, dynamic>;
      if (c['type'] != 'springBone') continue;
      final String id = c['id'].toString();
      final double ax = ((c['anchorX'] as num?) ?? 0).toDouble();
      final double ay = ((c['anchorY'] as num?) ?? 0).toDouble();
      final double maxD = ((c['maxDistance'] as num?) ?? 12).toDouble();
      final double k = ((c['stiffness'] as num?) ?? 180).toDouble();
      final double d = ((c['damping'] as num?) ?? 14).toDouble();
      final _SpringState st = _springs.putIfAbsent(id, () => _SpringState(x: ax, y: ay));
      final double tx = _pointer != null
          ? ax + ((_pointer!.dx - ax) * 0.35).clamp(-maxD, maxD)
          : ax;
      final double ty = _pointer != null
          ? ay + ((_pointer!.dy - ay) * 0.35).clamp(-maxD, maxD)
          : ay;
      st.vx += ((tx - st.x) * k - st.vx * d) * dt;
      st.vy += ((ty - st.y) * k - st.vy * d) * dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
    }
    if (mounted) setState(() {});
  }

  void _stepEmitters(Map<String, dynamic> n, double dt) {
    final String type = n['type'].toString();
    if (type == 'group') {
      for (final dynamic ch in (n['children'] as List<dynamic>?) ?? <dynamic>[]) {
        _stepEmitters(ch as Map<String, dynamic>, dt);
      }
      return;
    }
    if (type != 'emitter') return;
    final String id = n['id'].toString();
    final List<_RmxParticle> list = _particles.putIfAbsent(id, () => <_RmxParticle>[]);
    final double rate = ((n['rate'] as num?) ?? 8).toDouble();
    final double acc = (_spawnAcc[id] ?? 0) + dt * rate;
    final int count = acc.floor();
    _spawnAcc[id] = acc - count;
    final double spread = ((n['spread'] as num?) ?? 1.2).toDouble();
    final double spd = ((n['speed'] as num?) ?? 65).toDouble();
    final double life = ((n['life'] as num?) ?? 1.4).toDouble();
    final List<String> palette = ((n['colors'] as List<dynamic>?) ?? <dynamic>['#FFFFD54F', '#FFFF9600'])
        .map((dynamic c) => c.toString())
        .toList();
    for (int i = 0; i < count; i++) {
      final double ang = -math.pi / 2 + (_rng.nextDouble() - 0.5) * spread;
      final double m = 0.7 + _rng.nextDouble() * 0.6;
      list.add(_RmxParticle(
        x: (_rng.nextDouble() - 0.5) * 16,
        y: 0,
        vx: math.cos(ang) * spd * m,
        vy: math.sin(ang) * spd * m,
        life: life * (0.75 + _rng.nextDouble() * 0.5),
        size: 3 + _rng.nextDouble() * 4,
        color: _RmxPainter._parseHex(palette[_rng.nextInt(palette.length)]),
      ));
    }
    final double grav = ((n['gravity'] as num?) ?? -15).toDouble();
    for (final _RmxParticle p in list) {
      p.age += dt;
      p.vy += grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    list.removeWhere((_RmxParticle p) => p.age >= p.life);
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_scene == null) {
      return SizedBox(width: widget.width ?? 120, height: widget.height ?? 120);
    }
    final Map<String, dynamic> art = _scene!['artboard'] as Map<String, dynamic>;
    final double aw = (art['width'] as num).toDouble();
    final double ah = (art['height'] as num).toDouble();
    final double w = widget.width ?? aw;
    final double h = widget.height ?? ah;
    return GestureDetector(
      behavior: HitTestBehavior.translucent,
      onPanUpdate: (DragUpdateDetails d) {
        setState(() {
          _pointer = Offset(
            (d.localPosition.dx / w) * aw,
            (d.localPosition.dy / h) * ah,
          );
        });
      },
      onPanEnd: (_) => setState(() => _pointer = null),
      onTap: () {
        widget.controller?.fire('onTap');
        widget.onTap?.call();
      },
      child: SizedBox(
        width: w,
        height: h,
        child: CustomPaint(
          painter: _RmxPainter(
            scene: _scene!,
            images: _images,
            layers: _layers,
            particles: _particles,
            springs: _springs,
            data: widget.data,
            theme: widget.theme,
            controller: widget.controller,
            pointer: _pointer,
          ),
        ),
      ),
    );
  }
}

class _SpringState {
  _SpringState({required this.x, required this.y});
  double x;
  double y;
  double vx = 0;
  double vy = 0;
}

class _LayerState {
  _LayerState({required this.def, required this.current});
  final Map<String, dynamic> def;
  String current;
  double frame = 0;
}

class _RmxParticle {
  _RmxParticle({
    required this.x,
    required this.y,
    required this.vx,
    required this.vy,
    required this.life,
    required this.size,
    required this.color,
  });
  double x;
  double y;
  double vx;
  double vy;
  double age = 0;
  final double life;
  final double size;
  final Color color;
}

class _RmxPainter extends CustomPainter {
  _RmxPainter({
    required this.scene,
    required this.images,
    required this.layers,
    required this.particles,
    required this.springs,
    required this.data,
    required this.theme,
    this.controller,
    this.pointer,
  });
  final Map<String, dynamic> scene;
  final Map<String, ui.Image> images;
  final List<_LayerState> layers;
  final Map<String, List<_RmxParticle>> particles;
  final Map<String, _SpringState> springs;
  final Map<String, Object> data;
  final Map<String, String> theme;
  final RmxController? controller;
  final Offset? pointer;

  @override
  void paint(Canvas canvas, Size size) {
    final Map<String, dynamic> art = scene['artboard'] as Map<String, dynamic>;
    final double aw = (art['width'] as num).toDouble();
    final double ah = (art['height'] as num).toDouble();
    final double scale = math.min(size.width / aw, size.height / ah);

    canvas.save();
    canvas.translate((size.width - aw * scale) / 2, (size.height - ah * scale) / 2);
    canvas.scale(scale, scale);

    final Map<String, Map<String, double>> ov = <String, Map<String, double>>{};
    final Map<String, dynamic> anims =
        (scene['animations'] as Map<String, dynamic>?) ?? <String, dynamic>{};
    final String? smName = art['defaultStateMachine']?.toString();
    final Map<String, dynamic>? sm = smName == null
        ? null
        : (scene['stateMachines'] as Map<String, dynamic>?)?[smName]
            as Map<String, dynamic>?;
    final Map<String, dynamic> smInputs =
        (sm?['inputs'] as Map<String, dynamic>?) ?? <String, dynamic>{};

    for (final _LayerState ls in layers) {
      final Map<String, dynamic>? st =
          (ls.def['states'] as Map<String, dynamic>)[ls.current]
              as Map<String, dynamic>?;
      if (st?['type'] == 'blend1d' && st?['stops'] is List<dynamic>) {
        final List<Map<String, dynamic>> stops =
            (st!['stops'] as List<dynamic>).cast<Map<String, dynamic>>().toList()
              ..sort((Map<String, dynamic> a, Map<String, dynamic> b) =>
                  ((a['value'] as num?) ?? 0).compareTo((b['value'] as num?) ?? 0));
        if (stops.isNotEmpty) {
          final String inKey = st['input']?.toString() ?? '';
          final Map<String, dynamic>? inDef =
              smInputs[inKey] as Map<String, dynamic>?;
          final Object? raw = controller?.valueOf(inKey) ?? data[inKey] ?? inDef?['default'] ?? 0;
          final double val = raw is num ? raw.toDouble() : 0.0;
          Map<String, dynamic> s0 = stops.first;
          Map<String, dynamic> s1 = stops.last;
          for (int i = 0; i < stops.length - 1; i++) {
            final double v0 = ((stops[i]['value'] as num?) ?? 0).toDouble();
            final double v1 = ((stops[i + 1]['value'] as num?) ?? 0).toDouble();
            if (val >= v0 && val <= v1) {
              s0 = stops[i];
              s1 = stops[i + 1];
              break;
            }
          }
          if (val <= ((stops.first['value'] as num?) ?? 0).toDouble()) {
            s0 = stops.first;
            s1 = stops.first;
          } else if (val >= ((stops.last['value'] as num?) ?? 0).toDouble()) {
            s0 = stops.last;
            s1 = stops.last;
          }
          final double v0 = ((s0['value'] as num?) ?? 0).toDouble();
          final double v1 = ((s1['value'] as num?) ?? 0).toDouble();
          final double span = v1 - v0;
          final double alpha =
              span <= 0 ? 0.0 : ((val - v0) / span).clamp(0.0, 1.0);
          final Map<String, Map<String, double>> m0 = _evalAnimTracks(
              anims[s0['animation']?.toString()] as Map<String, dynamic>?,
              ls.frame);
          final Map<String, Map<String, double>> m1 = _evalAnimTracks(
              anims[s1['animation']?.toString()] as Map<String, dynamic>?,
              ls.frame);
          final Set<String> targets = <String>{...m0.keys, ...m1.keys};
          for (final String tgt in targets) {
            final Map<String, double> p0 = m0[tgt] ?? <String, double>{};
            final Map<String, double> p1 = m1[tgt] ?? <String, double>{};
            final Map<String, double> out =
                ov.putIfAbsent(tgt, () => <String, double>{});
            for (final String prop in <String>{...p0.keys, ...p1.keys}) {
              final double a = p0[prop] ?? p1[prop] ?? 0.0;
              final double b = p1[prop] ?? p0[prop] ?? 0.0;
              out[prop] = a + (b - a) * alpha;
            }
          }
        }
        continue;
      }
      final String? animName = st?['animation']?.toString();
      final Map<String, dynamic>? anim =
          animName == null ? null : anims[animName] as Map<String, dynamic>?;
      if (anim == null) continue;
      for (final dynamic rawTr in (anim['tracks'] as List<dynamic>?) ?? <dynamic>[]) {
        final Map<String, dynamic> tr = rawTr as Map<String, dynamic>;
        ov.putIfAbsent(tr['target'].toString(), () => <String, double>{})[
            tr['property'].toString()] = _evalTrack(
          (tr['keyframes'] as List<dynamic>).cast<Map<String, dynamic>>(),
          ls.frame,
        );
      }
    }

    for (final dynamic rawTr in <dynamic>[]) {
      rawTr.toString();
    }
    for (final dynamic rawC in (scene['constraints'] as List<dynamic>?) ?? <dynamic>[]) {
      final Map<String, dynamic> c = rawC as Map<String, dynamic>;
      if (c['type'] == 'springBone') {
        final _SpringState? st = springs[c['id'].toString()];
        if (st != null) {
          final Map<String, double> m = ov.putIfAbsent(c['target'].toString(), () => <String, double>{});
          m['x'] = st.x;
          m['y'] = st.y;
        }
      }
    }
    if (pointer != null) {
      for (final dynamic rawC in (scene['constraints'] as List<dynamic>?) ?? <dynamic>[]) {
        final Map<String, dynamic> c = rawC as Map<String, dynamic>;
        if (c['type'] == 'pointerFollow') {
          final double ax = ((c['anchorX'] as num?) ?? 0).toDouble();
          final double ay = ((c['anchorY'] as num?) ?? 0).toDouble();
          final double maxD = ((c['maxDistance'] as num?) ?? 10).toDouble();
          final double dx = pointer!.dx - ax;
          final double dy = pointer!.dy - ay;
          final double dist = math.sqrt(dx * dx + dy * dy);
          final double scale = dist > maxD && dist > 0 ? maxD / dist : 1.0;
          final Map<String, double> m = ov.putIfAbsent(c['target'].toString(), () => <String, double>{});
          m['x'] = ax + dx * scale;
          m['y'] = ay + dy * scale;
        } else if (c['type'] == 'ik2' && c['lowerId'] != null) {
          final double ax = ((c['anchorX'] as num?) ?? 0).toDouble();
          final double ay = ((c['anchorY'] as num?) ?? 0).toDouble();
          final double l1 = ((c['len1'] as num?) ?? 50).toDouble();
          final double l2 = ((c['len2'] as num?) ?? 50).toDouble();
          final double dx = pointer!.dx - ax;
          final double dy = pointer!.dy - ay;
          final double d = math.sqrt(dx * dx + dy * dy).clamp((l1 - l2).abs() + 0.01, l1 + l2 - 0.01);
          final double base = math.atan2(dy, dx);
          final double cosA = ((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)).clamp(-1.0, 1.0);
          final double cosB = ((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)).clamp(-1.0, 1.0);
          ov.putIfAbsent(c['target'].toString(), () => <String, double>{})['rotation'] = base - math.acos(cosA);
          ov.putIfAbsent(c['lowerId'].toString(), () => <String, double>{})['rotation'] = math.pi - math.acos(cosB);
        }
      }
    }
    for (final dynamic rawNode in (scene['nodes'] as List<dynamic>?) ?? <dynamic>[]) {
      _drawNode(canvas, rawNode as Map<String, dynamic>, ov, 1.0);
    }
    canvas.restore();
  }

  void _drawNode(Canvas canvas, Map<String, dynamic> n, Map<String, Map<String, double>> ov, double alpha) {
    final Map<String, double>? o = ov[n['id'].toString()];
    final double x = o?['x'] ?? ((n['x'] as num?) ?? 0).toDouble();
    final double y = o?['y'] ?? ((n['y'] as num?) ?? 0).toDouble();
    final double rot = o?['rotation'] ?? ((n['rotation'] as num?) ?? 0).toDouble();
    final double sx = o?['scaleX'] ?? ((n['scaleX'] as num?) ?? 1).toDouble();
    final double sy = o?['scaleY'] ?? ((n['scaleY'] as num?) ?? 1).toDouble();
    final double op = alpha * (o?['opacity'] ?? ((n['opacity'] as num?) ?? 1).toDouble());
    if (op <= 0.005) return;

    canvas.save();
    canvas.translate(x, y);
    if (rot != 0) canvas.rotate(rot);
    if (sx != 1 || sy != 1) canvas.scale(sx, sy);

    final String type = n['type'].toString();
    if (type == 'group') {
      for (final dynamic ch in (n['children'] as List<dynamic>?) ?? <dynamic>[]) {
        _drawNode(canvas, ch as Map<String, dynamic>, ov, op);
      }
    } else if (type == 'text') {
      final String rawTxt = (n['text'] ?? '').toString();
      final String resolved = rawTxt.replaceAllMapped(
        RegExp(r'\{\{(\w+)\}\}'),
        (Match m) => (data[m.group(1)!] ?? '').toString(),
      );
      final double fs = ((n['fontSize'] as num?) ?? 20).toDouble();
      final Color col = n['fill'] is String ? _parseHex(n['fill'].toString()) : const Color(0xFFFFFFFF);
      final TextPainter tp = TextPainter(
        text: TextSpan(
          text: resolved,
          style: TextStyle(
            fontSize: fs,
            fontWeight: FontWeight.w800,
            color: col.withValues(alpha: col.a * op),
          ),
        ),
        textDirection: TextDirection.ltr,
        textAlign: TextAlign.center,
      )..layout();
      tp.paint(canvas, Offset(-tp.width / 2, -tp.height / 2));
    } else if (type == 'emitter') {
      final List<_RmxParticle> list = particles[n['id'].toString()] ?? const <_RmxParticle>[];
      for (final _RmxParticle pt in list) {
        final double t = (pt.age / pt.life).clamp(0.0, 1.0);
        final Paint p = Paint()..color = pt.color.withValues(alpha: pt.color.a * (1.0 - t) * op);
        canvas.drawCircle(Offset(pt.x, pt.y), pt.size * (1.0 - 0.4 * t), p);
      }
    } else if (type == 'path' && n['d'] != null) {
      final ui.Path p = _parseSvgPath(n['d'].toString());
      final Paint? fillPaint = _buildFillPaint(n['fill'], Rect.fromLTWH(-120, -120, 240, 240), op, theme);
      if (fillPaint != null) canvas.drawPath(p, fillPaint);
      if (n['stroke'] is Map<String, dynamic>) {
        final Map<String, dynamic> st = n['stroke'] as Map<String, dynamic>;
        final double ts = (o?['trimStart'] ?? ((n['trimStart'] as num?) ?? 0).toDouble()).clamp(0.0, 1.0);
        final double te = (o?['trimEnd'] ?? ((n['trimEnd'] as num?) ?? 1).toDouble()).clamp(0.0, 1.0);
        final Paint sp = Paint()
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeWidth = ((st['width'] as num?) ?? 2).toDouble()
          ..color = _parseHex((st['paint'] ?? '#FFFFFFFF').toString()).withValues(alpha: op);
        if (ts > 0.0 || te < 1.0) {
          for (final ui.PathMetric pm in p.computeMetrics()) {
            canvas.drawPath(pm.extractPath(pm.length * ts, pm.length * te), sp);
          }
        } else {
          canvas.drawPath(p, sp);
        }
      }
    } else if (type == 'rect' || type == 'ellipse') {
      final double w = ((n['width'] as num?) ?? 0).toDouble();
      final double h = ((n['height'] as num?) ?? 0).toDouble();
      final Rect rect = Rect.fromCenter(center: Offset.zero, width: w, height: h);
      final Paint? p = _buildFillPaint(n['fill'], rect, op, theme);
      if (p != null) {
        if (type == 'ellipse') {
          canvas.drawOval(rect, p);
        } else {
          final double r = ((n['cornerRadius'] as num?) ?? 0).toDouble();
          canvas.drawRRect(RRect.fromRectAndRadius(rect, Radius.circular(r)), p);
        }
      }
    } else if (type == 'image') {
      final ui.Image? im = images[n['asset'].toString()];
      if (im != null) {
        final double w = ((n['width'] as num?) ?? im.width).toDouble();
        final double h = ((n['height'] as num?) ?? im.height).toDouble();
        final Paint p = Paint()..color = const Color(0xFFFFFFFF).withValues(alpha: op);
        canvas.drawImageRect(
          im,
          Rect.fromLTWH(0, 0, im.width.toDouble(), im.height.toDouble()),
          Rect.fromCenter(center: Offset.zero, width: w, height: h),
          p,
        );
      }
    }
    canvas.restore();
  }

  static Paint? _buildFillPaint(
      Object? fill, Rect bounds, double op, Map<String, String> theme) {
    if (fill is String) {
      final String resolved = fill.startsWith(r'$') ? (theme[fill] ?? '#FF3084FF') : fill;
      final Color c = _parseHex(resolved);
      return Paint()..color = c.withValues(alpha: c.a * op);
    }
    if (fill is Map<String, dynamic>) {
      final List<dynamic> rawStops = (fill['stops'] as List<dynamic>?) ?? <dynamic>[];
      if (rawStops.length >= 2) {
        final List<double> stops = <double>[];
        final List<Color> colors = <Color>[];
        for (final dynamic s in rawStops) {
          final List<dynamic> pair = s as List<dynamic>;
          stops.add((pair[0] as num).toDouble());
          final Color c = _parseHex(pair[1].toString());
          colors.add(c.withValues(alpha: c.a * op));
        }
        if (fill['type'] == 'linear') {
          return Paint()
            ..shader = ui.Gradient.linear(
              Offset(((fill['x1'] as num?) ?? 0).toDouble(), ((fill['y1'] as num?) ?? bounds.top).toDouble()),
              Offset(((fill['x2'] as num?) ?? 0).toDouble(), ((fill['y2'] as num?) ?? bounds.bottom).toDouble()),
              colors,
              stops,
            );
        }
        return Paint()
          ..shader = ui.Gradient.radial(
            Offset(((fill['x1'] as num?) ?? 0).toDouble(), ((fill['y1'] as num?) ?? 0).toDouble()),
            ((fill['r'] as num?) ?? bounds.width / 2).toDouble(),
            colors,
            stops,
          );
      }
    }
    return null;
  }

  static ui.Path _parseSvgPath(String d) {
    final ui.Path p = ui.Path();
    final List<String> tokens = RegExp(r'[MLCZmlcz]|-?\d*\.?\d+')
        .allMatches(d)
        .map((Match m) => m.group(0)!)
        .toList();
    int i = 0;
    String cmd = '';
    while (i < tokens.length) {
      if (RegExp(r'^[MLCZmlcz]$').hasMatch(tokens[i])) {
        cmd = tokens[i++];
        if (cmd == 'Z' || cmd == 'z') {
          p.close();
        }
        continue;
      }
      if (cmd == 'M' && i + 1 < tokens.length) {
        p.moveTo(double.parse(tokens[i++]), double.parse(tokens[i++]));
        cmd = 'L';
      } else if (cmd == 'L' && i + 1 < tokens.length) {
        p.lineTo(double.parse(tokens[i++]), double.parse(tokens[i++]));
      } else if (cmd == 'C' && i + 5 < tokens.length) {
        p.cubicTo(
          double.parse(tokens[i++]),
          double.parse(tokens[i++]),
          double.parse(tokens[i++]),
          double.parse(tokens[i++]),
          double.parse(tokens[i++]),
          double.parse(tokens[i++]),
        );
      } else {
        i++;
      }
    }
    return p;
  }

  static Color _parseHex(String hex) {
    final String h = hex.replaceFirst('#', '');
    final int v = int.parse(h.length == 6 ? 'FF$h' : h, radix: 16);
    return Color(v);
  }

  static Map<String, Map<String, double>> _evalAnimTracks(
      Map<String, dynamic>? anim, double frame) {
    final Map<String, Map<String, double>> out = <String, Map<String, double>>{};
    if (anim == null) return out;
    final double dur = ((anim['duration'] as num?) ?? 0).toDouble();
    final double f = dur > 0 ? frame % dur : frame;
    for (final dynamic rawTr in (anim['tracks'] as List<dynamic>?) ?? <dynamic>[]) {
      final Map<String, dynamic> tr = rawTr as Map<String, dynamic>;
      out.putIfAbsent(tr['target'].toString(), () => <String, double>{})[
          tr['property'].toString()] = _evalTrack(
        (tr['keyframes'] as List<dynamic>).cast<Map<String, dynamic>>(),
        f,
      );
    }
    return out;
  }

  static double _evalTrack(List<Map<String, dynamic>> kfs, double f) {
    if (kfs.length == 1 || f <= (kfs.first['frame'] as num)) {
      return (kfs.first['value'] as num).toDouble();
    }
    if (f >= (kfs.last['frame'] as num)) {
      return (kfs.last['value'] as num).toDouble();
    }
    for (int i = 0; i < kfs.length - 1; i++) {
      final Map<String, dynamic> a = kfs[i];
      final Map<String, dynamic> b = kfs[i + 1];
      final double af = (a['frame'] as num).toDouble();
      final double bf = (b['frame'] as num).toDouble();
      if (f >= af && f <= bf) {
        final double t = bf <= af ? 0 : (f - af) / (bf - af);
        final String ease = (a['ease'] ?? 'linear').toString();
        final double e = ease == 'easeInOut'
            ? (t < 0.5 ? 4 * t * t * t : 1 - math.pow(-2 * t + 2, 3) / 2)
            : ease == 'spring'
                ? (1 - math.exp(-6 * t) * math.cos(10 * t))
                : t;
        return (a['value'] as num).toDouble() +
            ((b['value'] as num).toDouble() - (a['value'] as num).toDouble()) * e;
      }
    }
    return (kfs.last['value'] as num).toDouble();
  }

  @override
  bool shouldRepaint(covariant _RmxPainter oldDelegate) => true;
}
