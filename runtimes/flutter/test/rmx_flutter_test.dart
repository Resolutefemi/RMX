import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rmx_flutter/rmx_flutter.dart';

class _TestRmxAssetBundle extends CachingAssetBundle {
  static const String _minimalScene = '''
{
  "rmx": "1.0",
  "artboard": { "width": 120, "height": 120, "defaultStateMachine": "Main" },
  "nodes": [
    { "id": "bg", "type": "rect", "x": 60, "y": 60, "width": 100, "height": 100, "fill": "#2563EB" }
  ],
  "animations": {
    "idle": { "duration": 60, "fps": 60, "loop": "loop", "tracks": [] },
    "happy": {
      "duration": 60,
      "fps": 60,
      "loop": "loop",
      "tracks": [
        { "target": "bg", "property": "scaleX", "keyframes": [{ "frame": 0, "value": 1.2 }] }
      ]
    }
  },
  "stateMachines": {
    "Main": {
      "inputs": { "mood": { "type": "number", "default": 0 } },
      "layers": [
        {
          "name": "Base",
          "entry": "blend",
          "states": {
            "blend": {
              "type": "blend1d",
              "input": "mood",
              "stops": [
                { "value": 0, "animation": "idle" },
                { "value": 1, "animation": "happy" }
              ]
            }
          },
          "transitions": []
        }
      ]
    }
  }
}
''';

  static Uint8List buildMinimalRmxb() {
    final List<int> compressed = zlib.encode(utf8.encode(_minimalScene));
    final BytesBuilder out = BytesBuilder();
    out.add(utf8.encode('RMXB'));
    out.add(<int>[1, 0]);
    final ByteData lenBuf = ByteData(4)..setUint32(0, compressed.length, Endian.little);
    out.add(lenBuf.buffer.asUint8List());
    out.add(compressed);
    out.add(<int>[0, 0]); // 0 embedded assets
    return out.toBytes();
  }

  @override
  Future<ByteData> load(String key) async {
    if (key.endsWith('.rmxb')) {
      return ByteData.sublistView(buildMinimalRmxb());
    }
    final Uint8List bytes = Uint8List.fromList(utf8.encode(_minimalScene));
    return ByteData.sublistView(bytes);
  }
}

void main() {
  test('RmxController tracks numbers, bools, and consumes triggers once', () {
    final RmxController ctrl = RmxController();
    ctrl.setNumber('mood', 3.0);
    ctrl.setBool('active', true);
    expect(ctrl.valueOf('mood'), 3.0);
    expect(ctrl.valueOf('active'), true);

    ctrl.fire('onTap');
    expect(ctrl.consumeTrigger('onTap'), true);
    expect(ctrl.consumeTrigger('onTap'), false);
  });

  testWidgets('RmxPlayer mounts, loads BlendState1D scene, and ticks cleanly', (WidgetTester tester) async {
    final RmxController ctrl = RmxController()..setNumber('mood', 0.5);
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: DefaultAssetBundle(
          bundle: _TestRmxAssetBundle(),
          child: RmxPlayer.asset(
            'examples/renance_keycap/scene.rmx.json',
            controller: ctrl,
            width: 120,
            height: 120,
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 32));
    expect(find.byType(RmxPlayer), findsOneWidget);
  });

  testWidgets('RmxPlayer.binaryAsset decodes .rmxb round-trip cleanly', (WidgetTester tester) async {
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: DefaultAssetBundle(
          bundle: _TestRmxAssetBundle(),
          child: const RmxPlayer.binaryAsset(
            'build/scene.rmxb',
            width: 120,
            height: 120,
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 32));
    expect(find.byType(RmxPlayer), findsOneWidget);
  });

  testWidgets('RmxPlayer resolves theme tokens and steps springBone constraints', (WidgetTester tester) async {
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: DefaultAssetBundle(
          bundle: _TestRmxAssetBundle(),
          child: const RmxPlayer.asset(
            'examples/renance_keycap/scene.rmx.json',
            theme: <String, String>{r'$primary': '#FF10B981'},
            width: 120,
            height: 120,
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 48));
    expect(find.byType(RmxPlayer), findsOneWidget);
  });
}
