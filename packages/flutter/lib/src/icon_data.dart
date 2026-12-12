import 'dart:ui' show Offset, Path;

/// One Haruicon icon: its line, its signal dot and how it moves.
///
/// All coordinates are on the 24 x 24 grid.
class HaruiconData {
  /// Creates icon data. [Path] is not const, so neither is this.
  HaruiconData({
    required this.name,
    required this.gesture,
    required this.dot,
    required this.origin,
    required this.path,
    this.loop,
  });

  /// Icon name, for example `bell` or `arrow-right`.
  final String name;

  /// Name of the animation in `haruiconAnimations` that hover, tap and the
  /// active state play. `draw` reveals the line; the rest move the body.
  final String gesture;

  /// Centre of the signal dot.
  final Offset dot;

  /// Pivot for the body transforms (rotate and scale). Usually the centre.
  final Offset origin;

  /// Extra motion while loading: `spin` or null.
  final String? loop;

  /// The line, as one path of one or more contours.
  final Path path;

  @override
  String toString() => 'HaruiconData($name)';
}
