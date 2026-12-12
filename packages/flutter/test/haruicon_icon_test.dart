import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:haruicon/haruicon.dart';

Widget _host(Widget child, {bool disableAnimations = false}) {
  return MediaQuery(
    data: MediaQueryData(disableAnimations: disableAnimations),
    child: Directionality(
      textDirection: TextDirection.ltr,
      child: Center(child: child),
    ),
  );
}

void main() {
  group('motion data', () {
    test('every one-shot animation ends at rest', () {
      haruiconAnimations.forEach((String name, HaruiconAnimation a) {
        if (!a.loop) {
          final HaruiconPose end = a.sample(1.0);
          // A full turn (spin) is the same picture as no turn.
          final HaruiconPose normalized = HaruiconPose(
            tx: end.tx,
            ty: end.ty,
            r: end.r % 360.0,
            s: end.s,
            sx: end.sx,
            sy: end.sy,
            o: end.o,
            dash: end.dash,
          );
          expect(normalized, HaruiconPose.rest, reason: name);
        }
      });
    });

    test('easing applies per segment', () {
      final HaruiconAnimation swing = haruiconAnimations['swing']!;
      expect(swing.sample(0.2).r, closeTo(14.0, 1e-9));
      final double eased = haruiconCurve('out').transform(0.5);
      expect(swing.sample(0.1).r, closeTo(14.0 * eased, 1e-9));
    });

    test('every icon gesture exists', () {
      expect(Haruicon.all, hasLength(50));
      for (final HaruiconData icon in Haruicon.all.values) {
        expect(haruiconAnimations.containsKey(icon.gesture), isTrue,
            reason: icon.name);
      }
    });

    test('partialPath keeps the requested share of the length', () {
      final Path p = Path()
        ..moveTo(0, 0)
        ..lineTo(10, 0)
        ..moveTo(0, 5)
        ..lineTo(10, 5);
      double length(Path path) => path
          .computeMetrics()
          .fold(0.0, (double sum, m) => sum + m.length);
      expect(length(HaruiconPainter.partialPath(p, 0.25)), closeTo(5.0, 1e-3));
      expect(length(HaruiconPainter.partialPath(p, 0.75)), closeTo(15.0, 1e-3));
    });
  });

  testWidgets('every icon renders in every state', (WidgetTester tester) async {
    for (final HaruiconData icon in Haruicon.all.values) {
      for (final HaruiconState state in HaruiconState.values) {
        await tester.pumpWidget(_host(HaruiconIcon(icon, state: state)));
        await tester.pump(const Duration(milliseconds: 100));
        await tester.pump(const Duration(milliseconds: 500));
        expect(tester.takeException(), isNull,
            reason: '${icon.name} ${state.name}');
      }
      await tester.pumpWidget(const SizedBox());
    }
  });

  testWidgets('one-shot states settle, loading keeps looping',
      (WidgetTester tester) async {
    final HaruiconData icon = Haruicon.loader;
    for (final HaruiconState state in <HaruiconState>[
      HaruiconState.active,
      HaruiconState.success,
      HaruiconState.error,
    ]) {
      await tester.pumpWidget(_host(HaruiconIcon(icon)));
      await tester.pumpWidget(_host(HaruiconIcon(icon, state: state)));
      expect(tester.hasRunningAnimations, isTrue, reason: state.name);
      await tester.pump(const Duration(milliseconds: 600));
      await tester.pumpAndSettle();
      expect(tester.hasRunningAnimations, isFalse, reason: state.name);
    }

    await tester.pumpWidget(
        _host(HaruiconIcon(icon, state: HaruiconState.loading)));
    for (int i = 0; i < 10; i++) {
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.hasRunningAnimations, isTrue);
    }

    await tester.pumpWidget(_host(HaruiconIcon(icon)));
    await tester.pumpAndSettle();
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('play() runs the gesture once', (WidgetTester tester) async {
    final GlobalKey<HaruiconIconState> key = GlobalKey<HaruiconIconState>();
    await tester.pumpWidget(_host(HaruiconIcon(Haruicon.bell, key: key)));
    expect(tester.hasRunningAnimations, isFalse);
    key.currentState!.play();
    await tester.pump();
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pumpAndSettle();
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('tap plays the gesture with the hover trigger',
      (WidgetTester tester) async {
    await tester.pumpWidget(_host(HaruiconIcon(Haruicon.check)));
    await tester.tap(find.byType(HaruiconIcon));
    await tester.pump();
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpAndSettle();

    await tester.pumpWidget(_host(HaruiconIcon(
      Haruicon.heart,
      trigger: HaruiconTrigger.none,
    )));
    await tester.tap(find.byType(HaruiconIcon), warnIfMissed: false);
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('reduced motion: only a short dot fade, static loading',
      (WidgetTester tester) async {
    final HaruiconData icon = Haruicon.loader;
    await tester.pumpWidget(_host(HaruiconIcon(icon), disableAnimations: true));
    await tester.pumpWidget(_host(
      HaruiconIcon(icon, state: HaruiconState.success),
      disableAnimations: true,
    ));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pump(const Duration(milliseconds: 300));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);

    await tester.pumpWidget(_host(
      HaruiconIcon(icon, state: HaruiconState.loading),
      disableAnimations: true,
    ));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('semantic label is exposed', (WidgetTester tester) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(
        _host(HaruiconIcon(Haruicon.bell, semanticLabel: 'Notifications')));
    expect(find.bySemanticsLabel('Notifications'), findsOneWidget);
    handle.dispose();
  });
}
