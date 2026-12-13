export type HaruiconState = 'idle' | 'active' | 'loading' | 'success' | 'error';

export type Gesture =
  | 'swing' | 'drop' | 'rise' | 'nudge' | 'fly' | 'spin'
  | 'beat' | 'pop' | 'wobble' | 'tilt' | 'blink' | 'draw' | 'back';

export interface IconDef {
  readonly name: string;
  readonly group: string;
  /** The states this icon was drawn for, in plain words. */
  readonly hint: string;
  /** What the icon does on hover, focus, tap and the active state. */
  readonly gesture: Gesture;
  /** SVG path data on a 24 x 24 grid. */
  readonly d: string;
  /** Centre of the signal dot. */
  readonly dot: readonly [number, number];
  /** Pivot for swing, tilt and wobble. Default is the centre. */
  readonly origin?: readonly [number, number];
  /** Extra motion while loading. */
  readonly loop?: 'spin';
  /**
   * What the signal dot stands for (a knob, a spoke, a bullet), drawn in every style except dot,
   * where the dot takes its place. Absent when the drawing is whole without the dot.
   */
  readonly part?: string;
  /** A faint guide behind the line in every style, like a loader's full circle. */
  readonly track?: string;
  /** Solid region for the filled, duotone and glass styles. Absent for pure line icons. */
  readonly area?: string;
  /** Lines inside the area. The filled style cuts them out of the solid shape. */
  readonly inner?: string;
  /** Lines that cross the area's edge. The filled style draws them with a gap around them. */
  readonly cross?: string;
}

/**
 * How the icon is drawn. Every style keeps the signal dot and the motion.
 * outline: lines. bold: heavier lines. filled: solid shapes with details cut out.
 * duotone: lines over a soft tint. glass: lines over a translucent accent tint with a sheen.
 */
export type HaruiconVariant = 'dot' | 'outline' | 'bold' | 'filled' | 'duotone' | 'glass';
