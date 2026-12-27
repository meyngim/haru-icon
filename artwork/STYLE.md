# Haruicon artwork style

Every icon follows these rules, so 50 or 5,000 icons read as one family. `npm run icons:lint` checks the measurable ones; a person checks the rest on /icons with the local **Review** filter.

## Grid

- 24 x 24 grid, `viewBox="0 0 24 24"`.
- **Live area 2 to 22.** Line centres stay inside it, so the stroke ends at least 1.1px from the edge. Never past 1 or 23.
- Snap points to 0.25 where you can. Prefer 0°, 45° and 90° lines.

## Line

- **Stroke 1.5**, round caps, round joins. One weight for every icon; size changes scale it.
- Outline style is strokes only: no fills.
- **Gaps of at least 2.5 between line centres** (0.75 of clear space). Smaller gaps merge at 16px.
- **For Bold, keep 3 between line centres.** Bold draws 2.0 lines, so a 2.5 gap leaves only 0.5 of clear space. The lint warns below 3, counting the part the dot stands for.
- Small details (a key, a bullet) are a zero-length line, like `M12 7.6 V7.61`, which draws a round dot the width of the stroke.

## Soft corners

- Radius **2** for shapes 12px and up, **1.5** for smaller shapes, **1** for tiny ones.
- Sharp corners only where the object is sharp (a star point, an arrow head).

## Keylines

Base shapes so a round icon and a square icon look the same size:

| Shape | Size | Use |
| --- | --- | --- |
| Circle | diameter 18 (r 9 at 12,12) | round objects |
| Square | 16 x 16 (4 to 20), radius 2 | square objects |
| Portrait | 14 x 18 (5 to 19, 3 to 21), radius 2 | phones, files, doors |
| Landscape | 18 x 14 (3 to 21, 5 to 19), radius 2 | screens, cards, mail |

Most icons span 16 to 20px in their longest direction.

## The signal dot

Haruicon's signature, shown in the `dot` style. Every drawing has one dot, `<circle id="dot" r="1.5">`, in the accent colour. It marks the part that changes with state: the light that turns on, the badge that appears, the point the motion comes from.

- It sits **on a line** (the line opens around it with a 2.9px cut-out) or **stands clear** of every line by at least 3.8px (the cut-out plus half the stroke). Never in between: the cut-out would nick the line on one side.
- Favour the top-right of the drawing, on a corner or an end point, unless the object has a natural spot (a map pin's centre, a slider knob, the base of a wifi signal).
- Its cut-out should remove less than about 9px of line.

### When the dot is part of the object

Only the `dot` style draws the dot, so every other style shows the drawing without it. A dot standing clear of every line must say what happens there, or `npm run icons:lint` fails:

- **It stands for part of the object** (a knob, a bullet, a node, a flame, a light): draw that part as `<path id="part" d="…"/>` or `<circle id="part" …/>`. The `dot` style leaves it out (the dot takes its place); every other style draws it as part of the line, and filled, duotone and glass fill it. Lines that met the dot end at the part's edge.
- **It is a badge on a whole drawing** (a notification, a status light): mark it `<circle id="dot" data-badge="true" …/>`. The other styles simply leave it off.

A line that stops just short of the dot, hidden under it, is also an error: in the styles without the dot the line would end in mid-air.

Small round parts (a bullet, a button) under 1.1px radius are drawn solid in every style, including bold.

## Styles

Every icon is drawn once, as the outline with its signal dot. The six styles are derived from it at build time, so one name works in every style. Only `dot` shows the signal dot; the others leave it out and close the gap around it, so the whole drawing shows:

| Style | How it is drawn |
| --- | --- |
| `dot` | The drawing, 1.5 stroke, with the signal dot. The default. |
| `outline` | The drawing, 1.5 stroke, no dot. |
| `bold` | The drawing, 2.0 stroke, no dot. |
| `filled` | The closed outer shape filled; lines inside it are cut out of the fill, lines that cross its edge are cut with a gap and redrawn. |
| `duotone` | The outline over the shape filled with the line colour at 22%. |
| `glass` | The outline over an accent tint (50% to 10%) with a white sheen at the top. |

The build finds the outer shape from the closed subpaths. When the outline is open (a bell's mouth, a pin's tip, a user's shoulders), draw the shape to fill as `<path id="area" d="…" fill="none" stroke="none"/>`. It is never stroked, so keep it on the outline's centre line. Icons with no closed shape at all (arrows, menu, loader) stay as lines in every style. Check every style on /icons (**Review: Drafts**) at 24px before approving: details inside a small shape should still read when cut out of the fill.

A **track** is a faint guide behind the line, like the full circle under the loader's arc: `<circle id="track" …/>` or `<path id="track" d="…"/>`. Every style draws it in the line colour at 20% opacity; it never moves on its own (the draw gesture reveals only the line). Use it only where the gap in the drawing is the point, so the icon still reads when it is still.

## Motion pivot

Icons that swing, tilt or wobble rotate around `data-origin="x y"` on the `<svg>` (default 12 12). Put it where the object would hang or rest: the top of a bell, the hinge of a lid.

## File format

`artwork/outline/<name>.svg`, names in lower-case words joined by hyphens:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
     stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <rect x="3" y="5.5" width="18" height="13" rx="2"/>
  <path d="M3 8.2 L12 14 L21 8.2"/>
  <circle id="dot" cx="20.6" cy="5.9" r="1.5" fill="#e4572e" stroke="none"/>
</svg>
```

Allowed shapes: `path`, `line`, `polyline`, `polygon`, `circle`, `ellipse`, `rect` (with `rx`). No transforms, no groups with transforms. Files open as-is in Figma and Illustrator.

Each icon also needs an entry in `artwork/catalog.json`: category, search tags, hint (the states it is drawn for), gesture, and status (`draft`, `approved`, `needs-work`). Only approved icons go to the site and the packages.
