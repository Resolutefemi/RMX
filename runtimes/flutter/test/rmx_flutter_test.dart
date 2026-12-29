import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rmx_flutter/rmx_flutter.dart';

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

  testWidgets('RmxPlayer mounts cleanly with SizedBox placeholder', (WidgetTester tester) async {
    await tester.pumpWidget(
      const Directionality(
        textDirection: TextDirection.ltr,
        child: RmxPlayer.asset(
          'examples/renance_keycap/scene.rmx.json',
          width: 120,
          height: 120,
        ),
      ),
    );
    expect(find.byType(RmxPlayer), findsOneWidget);
  });
}
