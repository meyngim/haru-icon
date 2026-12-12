import 'dart:math' as math;

import 'package:flutter/rendering.dart';

import 'motion_types.dart';

/// Radius of the signal dot on the 24 grid.
const double haruiconDotRadius = 1.5;

/// Radius of the gap the dot knocks out of the line, on the 24 grid.
const double haruiconKnockoutRadius = 2.9;

/// Default line width on the 24 grid.
const double haruiconStrokeWidth = 1.75;

/// Default signal dot colour.
const Color haruiconAccent = Color(0xFFE4572E);

// The line layer is bounded generously so that rotated or scaled bodies are
// never clipped (the web version draws with overflow: visible).
const Rect _layerBounds = Rect.fromLTWH(-12.0, -12.0, 48.0, 48.0);

/// Paints one Haruicon icon in a given pose.
///
/// Everything is drawn in 24-grid units; the canvas is scaled to fit [Size].
class HaruiconPainter extends CustomPainter {
  /// Creates a painter. [body], [dotPose] and [pathPose] default to rest.
  HaruiconPainter({
    required this.path,
    required this.dot,
    required this.origin,
    required this.color,
    required this.dotColor,
    this.strokeWidth = haruiconStrokeWidth,
    this.body = HaruiconPose.rest,
    this.dotPose = HaruiconPose.rest,
    this.pathPose = HaruiconPose.rest,
  });

  /// The line, in grid units.
  final Path path;

  /// Centre of the signal dot.
  final Offset dot;

  /// Pivot of the body transform.
  final Offset origin;

  /// Line colour.
  final Color color;

  /// Signal dot colour.
  final Color dotColor;

  /// Line width in grid units.
  final double strokeWidth;

  /// Transform of the line and the dot together, about [origin].
  final HaruiconPose body;

  /// Transform (about its own centre) and opacity of the dot.
  final HaruiconPose dotPose;

  /// Reveal of the line: [HaruiconPose.dash] is the fraction hidden.
  final HaruiconPose pathPose;

  @override
  void paint(Canvas canvas, Size size) {
    final double k = size.shortestSide / 24.0;
    if (k <= 0.0) {
      return;
    }
    canvas.save();
    canvas.translate((size.width - 24.0 * k) / 2.0, (size.height - 24.0 * k) / 2.0);
    canvas.scale(k);

    // Body: translate, rotate, scale about the origin (CSS transform-origin).
    canvas.translate(origin.dx + body.tx, origin.dy + body.ty);
    if (body.r != 0.0) {
      canvas.rotate(body.r * math.pi / 180.0);
    }
    canvas.scale(body.scaleX, body.scaleY);
    canvas.translate(-origin.dx, -origin.dy);

    // Line layer, with a gap knocked out around the dot.
    final double visible = 1.0 - pathPose.dash.clamp(0.0, 1.0).toDouble();
    final double lineAlpha = body.o;
    if (visible > 0.0 && lineAlpha > 0.0) {
      final Paint line = Paint()
        ..isAntiAlias = true
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..color = scaleAlpha(color, lineAlpha);
      canvas.saveLayer(_layerBounds, Paint());
      canvas.drawPath(visible >= 1.0 ? path : partialPath(path, visible), line);
      canvas.drawCircle(
        dot,
        haruiconKnockoutRadius,
        Paint()..blendMode = BlendMode.clear,
      );
      canvas.restore();
    }

    // Signal dot, scaled about its own centre.
    final double dotAlpha = body.o * dotPose.o;
    if (dotAlpha > 0.0) {
      canvas.save();
      canvas.translate(dot.dx + dotPose.tx, dot.dy + dotPose.ty);
      if (dotPose.r != 0.0) {
        canvas.rotate(dotPose.r * math.pi / 180.0);
      }
      canvas.scale(dotPose.scaleX, dotPose.scaleY);
      canvas.drawCircle(
        Offset.zero,
        haruiconDotRadius,
        Paint()
          ..isAntiAlias = true
          ..style = PaintingStyle.fill
          ..color = scaleAlpha(dotColor, dotAlpha),
      );
      canvas.restore();
    }

    canvas.restore();
  }

  @override
  bool shouldRepaint(HaruiconPainter oldDelegate) {
    return oldDelegate.path != path ||
        oldDelegate.dot != dot ||
        oldDelegate.origin != origin ||
        oldDelegate.color != color ||
        oldDelegate.dotColor != dotColor ||
        oldDelegate.strokeWidth != strokeWidth ||
        oldDelegate.body != body ||
        oldDelegate.dotPose != dotPose ||
        oldDelegate.pathPose != pathPose;
  }

  /// The first [fraction] (0 to 1) of [source]'s total length, measured
  /// across all contours in drawing order.
  static Path partialPath(Path source, double fraction) {
    final metrics = source.computeMetrics().toList(growable: false);
    double total = 0.0;
    for (final m in metrics) {
      total += m.length;
    }
    double remaining = total * fraction.clamp(0.0, 1.0).toDouble();
    final Path out = Path();
    for (final m in metrics) {
      if (remaining <= 0.0) {
        break;
      }
      final double take = math.min(m.length, remaining);
      out.addPath(m.extractPath(0.0, take), Offset.zero);
      remaining -= take;
    }
    return out;
  }

  /// [c] with its alpha multiplied by [factor] (0 to 1).
  static Color scaleAlpha(Color c, double factor) {
    if (factor >= 1.0) {
      return c;
    }
    return Color.lerp(c.withAlpha(0), c, factor.clamp(0.0, 1.0).toDouble())!;
  }
}
