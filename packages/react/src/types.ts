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
}
