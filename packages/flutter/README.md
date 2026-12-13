# Haruicon for Flutter

Animated line icons with a signal dot. Each icon has five states and its own
gesture, drawn with a `CustomPainter` on a 24 x 24 grid. Paths and motion are
generated from the same source as the web package, so the two match.

## Install

Not on pub.dev yet. Use a path or git dependency:

```yaml
dependencies:
  haruicon:
    path: ../haruicon/packages/flutter
  # or
  # haruicon:
  #   git:
  #     url: <repository url>
  #     path: packages/flutter
```

Requires Flutter 3.19 or later.

## Usage

```dart
import 'package:haruicon/haruicon.dart';

HaruiconIcon(Haruicon.bell)                                  // hover or tap plays the gesture
HaruiconIcon(Haruicon.send, state: HaruiconState.loading)    // pulses until the state changes
HaruiconIcon(Haruicon.check, state: HaruiconState.success, successColor: Colors.green)
HaruiconIcon(Haruicon.all['arrow-right']!, size: 32, color: Colors.white)
HaruiconIcon(Haruicon.bell, variant: HaruiconVariant.duotone)
```

Options: `size` (default `IconTheme` size, else 24), `color` (line, default
`IconTheme` colour), `accent` (dot, default `#E4572E`), `successColor`,
`errorColor`, `variant` (`dot`, `outline`, `bold`, `filled`, `duotone`,
`glass`; default `dot`), `strokeWidth` (grid units, default 1.75, or 2.25 for bold), `trigger`
(`HaruiconTrigger.hover` or `.none`), `semanticLabel`.

To play the gesture from code:

```dart
final key = GlobalKey<HaruiconIconState>();
HaruiconIcon(Haruicon.heart, key: key);
key.currentState?.play();
```

## States

| State     | Motion                                                        | Dot colour     |
| --------- | ------------------------------------------------------------- | -------------- |
| `idle`    | Rest pose, no motion                                          | `accent`       |
| `active`  | The icon's gesture, once                                      | `accent`       |
| `loading` | Dot pulses; spinner icons also spin. Loops while loading      | `accent`       |
| `success` | Dot pops; the body settles, or the line redraws (draw icons)  | `successColor` |
| `error`   | The body shakes once                                          | `errorColor`   |

Changing the state plays that state's motion from the start. Every one-shot
motion ends exactly at the rest pose. With `trigger: HaruiconTrigger.hover`
(the default), mouse enter and pointer down play the gesture in the idle and
loading states.

## Styles

| Variant   | Look                                                        |
| --------- | ----------------------------------------------------------- |
| `dot`     | 1.75 lines with the accent signal dot (the default)         |
| `outline` | 1.75 lines, the whole drawing, no dot                       |
| `bold`    | 2.25 lines, no dot, for small sizes and busy screens        |
| `filled`  | Solid shape with the inner details cut out                  |
| `duotone` | Lines over the shape in the line colour at 22%              |
| `glass`   | Lines over a translucent `accent` tint with a light sheen   |

Only `dot` draws the signal dot. In the other styles, loading pulses the
whole icon and success and error turn the line `successColor` and
`errorColor`. Icons with no closed shape (arrows, menu) stay as lines in
every style.

## Gestures

Each icon has one: `swing`, `drop`, `rise`, `nudge`, `fly`, `spin`, `beat`,
`pop`, `wobble`, `tilt`, `blink` or `draw` (reveals the line). The full motion
table is exported as `haruiconAnimations`.

## Reduced motion

When `MediaQuery.disableAnimations` is on, icons skip all motion except a
120 ms dot fade on state changes, and `loading` shows a still dot at 55%
opacity.

## License

Code: MIT. Icon artwork: CC0 1.0.
