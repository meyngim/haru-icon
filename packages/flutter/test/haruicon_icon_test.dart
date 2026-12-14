import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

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
      // Every approved icon in icons/icons.json, however many there are.
      final Map<String, dynamic> data = jsonDecode(
          File('../../icons/icons.json').readAsStringSync()) as Map<String, dynamic>;
      expect(Haruicon.all, hasLength((data['icons'] as List<dynamic>).length));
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

  group('styles', () {
    // Paints an icon at 10 px per grid unit and returns its pixels.
    Future<ByteData> paint(HaruiconData icon, HaruiconVariant v) async {
      final ui.PictureRecorder recorder = ui.PictureRecorder();
      HaruiconPainter(
        path: icon.path,
        dot: icon.dot,
        origin: icon.origin,
        color: const Color(0xFF000000),
        dotColor: haruiconAccent,
        strokeWidth: haruiconStrokeFor(v),
        variant: v,
        area: icon.area,
        inner: icon.inner,
        cross: icon.cross,
        track: icon.track,
      ).paint(Canvas(recorder), const Size(240, 240));
      final ui.Image image = await recorder.endRecording().toImage(240, 240);
      return (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!;
    }

    int alpha(ByteData pixels, double x, double y) =>
        pixels.getUint8((((y * 10).round() * 240) + (x * 10).round()) * 4 + 3);

    testWidgets('filled, duotone and glass fill the solid shape',
        (WidgetTester tester) async {
      await tester.runAsync(() async {
        // Inside the heart's left lobe, away from its outline.
        const double x = 7.5, y = 9.5;
        final HaruiconData heart = Haruicon.heart;
        expect(heart.area, isNotNull);
        expect(alpha(await paint(heart, HaruiconVariant.outline), x, y), 0);
        expect(alpha(await paint(heart, HaruiconVariant.filled), x, y), 255);
        final int duo = alpha(await paint(heart, HaruiconVariant.duotone), x, y);
        expect(duo, inInclusiveRange(40, 70));
        final int glass = alpha(await paint(heart, HaruiconVariant.glass), x, y);
        expect(glass, inExclusiveRange(0, 255));
      });
    });

    testWidgets('filled cuts the inner details out', (WidgetTester tester) async {
      await tester.runAsync(() async {
        // On the tick inside the check icon's circle.
        final HaruiconData check = Haruicon.check;
        expect(check.inner, isNotNull);
        expect(alpha(await paint(check, HaruiconVariant.outline), 10.7, 15.2), 255);
        expect(alpha(await paint(check, HaruiconVariant.filled), 10.7, 15.2), 0);
        // Elsewhere inside the circle is solid.
        expect(alpha(await paint(check, HaruiconVariant.filled), 12, 6.5), 255);
      });
    });

    testWidgets('line icons draw as lines in every style',
        (WidgetTester tester) async {
      await tester.runAsync(() async {
        final HaruiconData arrow = Haruicon.arrowRight;
        expect(arrow.area, isNull);
        final ByteData outline = await paint(arrow, HaruiconVariant.outline);
        final ByteData filled = await paint(arrow, HaruiconVariant.filled);
        expect(filled.buffer.asUint8List(), outline.buffer.asUint8List());
      });
    });

    testWidgets('only the dot style draws the dot and its gap',
        (WidgetTester tester) async {
      await tester.runAsync(() async {
        // The check icon's dot sits on its circle.
        final HaruiconData check = Haruicon.check;
        final double x = check.dot.dx, y = check.dot.dy;
        int red(ByteData p) =>
            p.getUint8((((y * 10).round() * 240) + (x * 10).round()) * 4);
        final ByteData dot = await paint(check, HaruiconVariant.dot);
        final ByteData outline = await paint(check, HaruiconVariant.outline);
        expect(red(dot), 0xE4);
        // Outline: the circle's line runs through, black and unbroken.
        expect(alpha(outline, x, y), 255);
        expect(red(outline), 0);
      });
    });

    testWidgets('without the dot, the part it stood for is drawn',
        (WidgetTester tester) async {
      await tester.runAsync(() async {
        // Settings: the dot stands in for the top spoke.
        final HaruiconData gear = Haruicon.settings;
        expect(gear.part, isNotNull);
        Future<ByteData> draw(HaruiconVariant v) async {
          final ui.PictureRecorder recorder = ui.PictureRecorder();
          HaruiconPainter(
            path: Path.from(gear.path)
              ..addPath(
                  haruiconHasDot(v) ? Path() : gear.part!, Offset.zero),
            dot: gear.dot,
            origin: gear.origin,
            color: const Color(0xFF000000),
            dotColor: haruiconAccent,
            variant: v,
          ).paint(Canvas(recorder), const Size(240, 240));
          final ui.Image image =
              await recorder.endRecording().toImage(240, 240);
          return (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!;
        }

        int red(ByteData p) => p.getUint8(((32 * 240) + 120) * 4);
        expect(alpha(await draw(HaruiconVariant.outline), 12, 3.2), 255);
        expect(red(await draw(HaruiconVariant.outline)), 0);
        expect(red(await draw(HaruiconVariant.dot)), 0xE4);
      });
    });

    testWidgets('the loader shows a faint track in every style',
        (WidgetTester tester) async {
      await tester.runAsync(() async {
        // In the gap of the loader's arc: only the track is there.
        final HaruiconData loader = Haruicon.loader;
        expect(loader.track, isNotNull);
        for (final HaruiconVariant v in HaruiconVariant.values) {
          final ByteData p = await paint(loader, v);
          expect(alpha(p, 3.5, 8.9), inInclusiveRange(30, 70), reason: v.name);
          // The arc itself stays solid.
          expect(alpha(p, 21, 12), 255, reason: v.name);
        }
      });
    });

    testWidgets('the widget draws the part in every style but dot',
        (WidgetTester tester) async {
      for (final HaruiconVariant v in HaruiconVariant.values) {
        await tester.pumpWidget(
            _host(HaruiconIcon(Haruicon.settings, variant: v)));
        expect(tester.takeException(), isNull, reason: v.name);
      }
    });

    testWidgets('loading pulses the whole icon without the dot',
        (WidgetTester tester) async {
      await tester.pumpWidget(_host(HaruiconIcon(
        Haruicon.bell,
        variant: HaruiconVariant.outline,
        state: HaruiconState.loading,
      )));
      for (int i = 0; i < 4; i++) {
        await tester.pump(const Duration(milliseconds: 300));
        expect(tester.hasRunningAnimations, isTrue);
      }
    });

    testWidgets('every icon renders in every style', (WidgetTester tester) async {
      for (final HaruiconData icon in Haruicon.all.values) {
        for (final HaruiconVariant v in HaruiconVariant.values) {
          await tester.pumpWidget(_host(HaruiconIcon(
            icon,
            variant: v,
            state: HaruiconState.success,
          )));
          await tester.pump(const Duration(milliseconds: 500));
          expect(tester.takeException(), isNull, reason: '${icon.name} ${v.name}');
        }
      }
    });
  });
}
