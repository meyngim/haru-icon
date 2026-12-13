/// How a Haruicon icon is drawn. Every style keeps the motion.
///
/// Only [dot] draws the signal dot. The other styles show the whole drawing;
/// there, loading pulses the whole icon and success and error tint the line.
enum HaruiconVariant {
  /// 1.75 lines with the accent signal dot. The default.
  dot,

  /// Clean 1.75 lines, no dot.
  outline,

  /// Heavier 2.25 lines.
  bold,

  /// Solid shapes with the details cut out. Line icons stay as lines.
  filled,

  /// Lines over a soft tint of the line colour.
  duotone,

  /// Lines over a translucent accent tint with a light sheen.
  glass,
}

/// Line width of the bold style, on the 24 grid.
const double haruiconBoldStrokeWidth = 2.25;

/// Opacity of the duotone tint.
const double haruiconDuotoneOpacity = 0.22;

/// Opacity of a track, the faint guide behind the line.
const double haruiconTrackOpacity = 0.2;

/// Clear space each side of a line that crosses a filled shape.
const double haruiconCrossGap = 1.25;

/// Whether [variant] draws the signal dot.
bool haruiconHasDot(HaruiconVariant variant) => variant == HaruiconVariant.dot;

/// The default line width for [variant].
double haruiconStrokeFor(HaruiconVariant variant) =>
    variant == HaruiconVariant.bold ? haruiconBoldStrokeWidth : 1.75;
