import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rmx_flutter/rmx_flutter.dart';

class _TestRmxAssetBundle extends CachingAssetBundle {
  static const String _minimalScene = '''
{
  "rmx": "0.1",
  "artboard": { "width": 120, "height": 120, "fps": 60 },
  "nodes": [
    { "id": "bg", "type": "rect", "x": 10, "y": 10, "w": 100, "h": 100, "fill": "#2563EB" }
  ],
  "animations": {
    "idle": { "duration": 1.0, "loop": true, "tracks": [] }
  },
  "stateMachine": {
    "initial": "idle",
    "inputs": {},
    "states": { "idle": { "animation": "idle" } },
    "transitions": []
  }
}
''';

  @override
  Future<ByteData> load(String key) async {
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

  testWidgets('RmxPlayer mounts, loads scene, and ticks cleanly', (WidgetTester tester) async {
    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: DefaultAssetBundle(
          bundle: _TestRmxAssetBundle(),
          child: const RmxPlayer.asset(
            'examples/renance_keycap/scene.rmx.json',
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
}
