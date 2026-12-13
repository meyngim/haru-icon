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
    this.part,
    this.track,
    this.area,
    this.inner,
    this.cross,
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

  /// What the signal dot stands for (a knob, a spoke, a bullet), drawn in
  /// every style except dot, where the dot takes its place. Null when the
  /// drawing is whole without the dot.
  final Path? part;

  /// A faint guide behind the line in every style, like a loader's full
  /// circle. Null for most icons.
  final Path? track;

  /// Solid region for the filled, duotone and glass styles. Null for line
  /// icons, which draw as lines in every style.
  final Path? area;

  /// Lines inside [area]. The filled style cuts them out of the solid shape.
  final Path? inner;

  /// Lines that cross the edge of [area]. The filled style draws them with a
  /// gap around them so they stay visible.
  final Path? cross;

  @override
  String toString() => 'HaruiconData($name)';
}
