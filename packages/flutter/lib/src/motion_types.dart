import 'dart:math' as math;

import 'package:flutter/animation.dart';

import 'motion.g.dart';

/// One keyframe. [t] runs from 0 to 1 over the animation's duration.
///
/// A key left out takes its rest value: tx 0, ty 0, r 0, s 1, sx 1, sy 1,
/// o 1, dash 0.
class HaruiconFrame {
  /// Creates a keyframe at [t].
  const HaruiconFrame(
    this.t, {
    this.tx,
    this.ty,
    this.r,
    this.s,
    this.sx,
    this.sy,
    this.o,
    this.dash,
  });

  /// Position in the animation, 0 to 1.
  final double t;

  /// Translation in grid units.
  final double? tx, ty;

  /// Rotation in degrees.
  final double? r;

  /// Uniform scale, multiplied into [sx] and [sy].
  final double? s;

  /// Scale per axis.
  final double? sx, sy;

  /// Opacity.
  final double? o;

  /// Fraction of the line hidden: 1 hidden, 0 fully drawn.
  final double? dash;

  /// This keyframe with every missing key set to its rest value.
  HaruiconPose get pose => HaruiconPose(
        tx: tx ?? 0.0,
        ty: ty ?? 0.0,
        r: r ?? 0.0,
        s: s ?? 1.0,
        sx: sx ?? 1.0,
        sy: sy ?? 1.0,
        o: o ?? 1.0,
        dash: dash ?? 0.0,
      );
}

/// Resolved values of an animation at one moment.
class HaruiconPose {
  /// Creates a pose. The defaults are the rest pose.
  const HaruiconPose({
    this.tx = 0.0,
    this.ty = 0.0,
    this.r = 0.0,
    this.s = 1.0,
    this.sx = 1.0,
    this.sy = 1.0,
    this.o = 1.0,
    this.dash = 0.0,
  });

  /// The rest pose: no transform, fully opaque, fully drawn.
  static const HaruiconPose rest = HaruiconPose();

  /// Translation in grid units.
  final double tx, ty;

  /// Rotation in degrees.
  final double r;

  /// Uniform scale.
  final double s;

  /// Scale per axis.
  final double sx, sy;

  /// Opacity.
  final double o;

  /// Fraction of the line hidden.
  final double dash;

  /// Horizontal scale including [s].
  double get scaleX => sx * s;

  /// Vertical scale including [s].
  double get scaleY => sy * s;

  /// Linear interpolation between two poses.
  static HaruiconPose lerp(HaruiconPose a, HaruiconPose b, double k) {
    double mix(double x, double y) => x + (y - x) * k;
    return HaruiconPose(
      tx: mix(a.tx, b.tx),
      ty: mix(a.ty, b.ty),
      r: mix(a.r, b.r),
      s: mix(a.s, b.s),
      sx: mix(a.sx, b.sx),
      sy: mix(a.sy, b.sy),
      o: mix(a.o, b.o),
      dash: mix(a.dash, b.dash),
    );
  }

  @override
  bool operator ==(Object other) =>
      other is HaruiconPose &&
      other.tx == tx &&
      other.ty == ty &&
      other.r == r &&
      other.s == s &&
      other.sx == sx &&
      other.sy == sy &&
      other.o == o &&
      other.dash == dash;

  @override
  int get hashCode => Object.hash(tx, ty, r, s, sx, sy, o, dash);

  @override
  String toString() =>
      'HaruiconPose(tx: $tx, ty: $ty, r: $r, s: $s, sx: $sx, sy: $sy, o: $o, dash: $dash)';
}

/// One named animation from the motion source.
class HaruiconAnimation {
  /// Creates an animation.
  const HaruiconAnimation({
    required this.target,
    required this.ms,
    required this.ease,
    required this.frames,
    this.loop = false,
  });

  /// What it moves: `body` (line and dot together), `dot` or `path`.
  final String target;

  /// Duration of one run in milliseconds.
  final int ms;

  /// Key into [haruiconEasings], applied to each segment between keyframes.
  final String ease;

  /// Whether it repeats.
  final bool loop;

  /// Keyframes, in order of [HaruiconFrame.t].
  final List<HaruiconFrame> frames;

  /// Duration of one run.
  Duration get duration => Duration(milliseconds: ms);

  /// The easing curve for each segment.
  Curve get curve => haruiconCurve(ease);

  /// The pose at [t] (0 to 1). Like CSS keyframes, the easing applies to
  /// each segment between two keyframes, not to the whole run.
  HaruiconPose sample(double t) {
    if (frames.isEmpty) {
      return HaruiconPose.rest;
    }
    final double x = t.isNaN ? 0.0 : math.min(1.0, math.max(0.0, t));
    if (x <= frames.first.t) {
      return frames.first.pose;
    }
    if (x >= frames.last.t) {
      return frames.last.pose;
    }
    for (int i = 0; i < frames.length - 1; i++) {
      final HaruiconFrame a = frames[i];
      final HaruiconFrame b = frames[i + 1];
      if (x <= b.t) {
        final double span = b.t - a.t;
        if (span <= 0.0) {
          return b.pose;
        }
        final double p = math.min(1.0, math.max(0.0, (x - a.t) / span));
        return HaruiconPose.lerp(a.pose, b.pose, curve.transform(p));
      }
    }
    return frames.last.pose;
  }
}

final Map<String, Curve> _curves = <String, Curve>{};

/// The cubic-bezier curve named [ease] in [haruiconEasings].
/// Unknown names fall back to linear.
Curve haruiconCurve(String ease) {
  return _curves.putIfAbsent(ease, () {
    final List<double>? p = haruiconEasings[ease];
    if (p == null || p.length != 4) {
      return Curves.linear;
    }
    return Cubic(p[0], p[1], p[2], p[3]);
  });
}
