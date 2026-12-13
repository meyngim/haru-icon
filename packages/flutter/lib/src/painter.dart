import 'dart:math' as math;

import 'package:flutter/rendering.dart';

import 'motion_types.dart';
import 'variant.dart';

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
    this.variant = HaruiconVariant.dot,
    this.area,
    this.inner,
    this.cross,
    this.track,
    this.tint = haruiconAccent,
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

  /// Style: dot, outline, bold, filled, duotone or glass. Only dot draws the
  /// signal dot and the gap around it.
  final HaruiconVariant variant;

  /// Solid region for filled, duotone and glass. Null for line icons.
  final Path? area;

  /// Lines the filled style cuts out of [area].
  final Path? inner;

  /// Lines the filled style draws with a gap where they cross [area].
  final Path? cross;

  /// Faint guide behind the line, in every style. Not revealed by [pathPose].
  final Path? track;

  /// Colour of the glass tint (the accent).
  final Color tint;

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
    canvas.translate(
        (size.width - 24.0 * k) / 2.0, (size.height - 24.0 * k) / 2.0);
    canvas.scale(k);

    // Body: translate, rotate, scale about the origin (CSS transform-origin).
    canvas.translate(origin.dx + body.tx, origin.dy + body.ty);
    if (body.r != 0.0) {
      canvas.rotate(body.r * math.pi / 180.0);
    }
    canvas.scale(body.scaleX, body.scaleY);
    canvas.translate(-origin.dx, -origin.dy);

    // Line layer, with a gap knocked out around the dot in the dot style.
    final double visible = 1.0 - pathPose.dash.clamp(0.0, 1.0).toDouble();
    final double lineAlpha = body.o;
    final bool hasDot = haruiconHasDot(variant);
    final Path? solid = variant == HaruiconVariant.filled ||
            variant == HaruiconVariant.duotone ||
            variant == HaruiconVariant.glass
        ? area
        : null;
    final bool filled = variant == HaruiconVariant.filled && solid != null;
    if (lineAlpha > 0.0 && (visible > 0.0 || solid != null || track != null)) {
      final Color ink = scaleAlpha(color, lineAlpha);
      final Paint line = Paint()
        ..isAntiAlias = true
        ..style = PaintingStyle.stroke
        ..strokeWidth = strokeWidth
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..color = ink;
      canvas.saveLayer(_layerBounds, Paint());
      if (solid != null) {
        _paintArea(canvas, solid, ink, lineAlpha);
      }
      if (track != null) {
        canvas.drawPath(
          track!,
          Paint()
            ..isAntiAlias = true
            ..style = PaintingStyle.stroke
            ..strokeWidth = strokeWidth
            ..strokeCap = StrokeCap.round
            ..strokeJoin = StrokeJoin.round
            ..color = scaleAlpha(ink, haruiconTrackOpacity),
        );
      }
      if (visible > 0.0) {
        canvas.drawPath(
            visible >= 1.0 ? path : partialPath(path, visible), line);
      }
      final Paint clear = Paint()
        ..isAntiAlias = true
        ..blendMode = BlendMode.clear;
      if (hasDot) {
        canvas.drawCircle(dot, haruiconKnockoutRadius, clear);
      }
      if (filled) {
        final Paint cut = Paint()
          ..isAntiAlias = true
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..blendMode = BlendMode.clear;
        if (inner != null) {
          canvas.drawPath(inner!, cut..strokeWidth = strokeWidth);
        }
        if (cross != null) {
          canvas.drawPath(
            cross!,
            cut..strokeWidth = strokeWidth + 2.0 * haruiconCrossGap,
          );
        }
      }
      canvas.restore();

      // Crossing lines go on top of the gap cut for them.
      if (filled && cross != null && visible > 0.0) {
        canvas.saveLayer(_layerBounds, Paint());
        canvas.drawPath(cross!, line);
        if (hasDot) {
          canvas.drawCircle(
            dot,
            haruiconKnockoutRadius,
            Paint()
              ..isAntiAlias = true
              ..blendMode = BlendMode.clear,
          );
        }
        canvas.restore();
      }
    }

    // Signal dot, scaled about its own centre.
    final double dotAlpha = hasDot ? body.o * dotPose.o : 0.0;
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

  void _paintArea(Canvas canvas, Path solid, Color ink, double alpha) {
    switch (variant) {
      case HaruiconVariant.filled:
        canvas.drawPath(
          solid,
          Paint()
            ..isAntiAlias = true
            ..style = PaintingStyle.fill
            ..color = ink,
        );
        canvas.drawPath(
          solid,
          Paint()
            ..isAntiAlias = true
            ..style = PaintingStyle.stroke
            ..strokeWidth = strokeWidth
            ..strokeJoin = StrokeJoin.round
            ..color = ink,
        );
      case HaruiconVariant.duotone:
        canvas.drawPath(
          solid,
          Paint()
            ..isAntiAlias = true
            ..color = scaleAlpha(ink, haruiconDuotoneOpacity),
        );
      case HaruiconVariant.glass:
        final Rect box = solid.getBounds();
        canvas.drawPath(
          solid,
          Paint()
            ..isAntiAlias = true
            ..shader = LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: <Color>[
                scaleAlpha(tint, 0.5 * alpha),
                scaleAlpha(tint, 0.1 * alpha),
              ],
            ).createShader(box),
        );
        canvas.drawPath(
          solid,
          Paint()
            ..isAntiAlias = true
            ..shader = LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: <Color>[
                scaleAlpha(const Color(0xFFFFFFFF), 0.55 * alpha),
                const Color(0x00FFFFFF),
              ],
              stops: const <double>[0.0, 0.5],
            ).createShader(box),
        );
      case HaruiconVariant.dot:
      case HaruiconVariant.outline:
      case HaruiconVariant.bold:
        break;
    }
  }

  @override
  bool shouldRepaint(HaruiconPainter oldDelegate) {
    return oldDelegate.path != path ||
        oldDelegate.dot != dot ||
        oldDelegate.origin != origin ||
        oldDelegate.color != color ||
        oldDelegate.dotColor != dotColor ||
        oldDelegate.strokeWidth != strokeWidth ||
        oldDelegate.variant != variant ||
        oldDelegate.area != area ||
        oldDelegate.inner != inner ||
        oldDelegate.cross != cross ||
        oldDelegate.track != track ||
        oldDelegate.tint != tint ||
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
