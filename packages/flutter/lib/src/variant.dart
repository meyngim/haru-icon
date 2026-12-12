/// How a Haruicon icon is drawn. Every style keeps the signal dot and the
/// motion.
enum HaruiconVariant {
  /// Clean 1.75 lines. The default.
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

/// Clear space each side of a line that crosses a filled shape.
const double haruiconCrossGap = 1.25;

/// The default line width for [variant].
double haruiconStrokeFor(HaruiconVariant variant) =>
    variant == HaruiconVariant.bold ? haruiconBoldStrokeWidth : 1.75;
