import type { HaruiconVariant, IconDef } from './types';

/** Every style, in the order a picker should show them. */
export const variants: readonly HaruiconVariant[] = ['dot', 'outline', 'bold', 'filled', 'duotone', 'glass'];

/** The style used when none is given: the outline with the signal dot. */
export const defaultVariant: HaruiconVariant = 'dot';

/** Only the dot style draws the signal dot; the others show the whole drawing. */
export const hasDot = (variant: HaruiconVariant = defaultVariant): boolean => variant === 'dot';

/** Measurements shared by every style, on the 24 grid. */
export const variantStyle = {
  stroke: 1.75,
  boldStroke: 2.25,
  dotRadius: 1.5,
  knockout: 2.9,
  /** Opacity of the duotone tint. */
  duotone: 0.22,
  /** Opacity of a track, the faint guide behind the line. */
  track: 0.2,
  /** Clear space each side of a line that crosses a filled shape. */
  crossGap: 1.25,
} as const;

/** A plain description of an SVG element, turned into React elements or an SVG string. */
export interface SvgNode {
  tag: string;
  attrs: Record<string, string | number | undefined>;
  children?: SvgNode[];
}

export interface DrawOptions {
  variant?: HaruiconVariant;
  /** Line width. Default 1.75, or 2.25 for bold. */
  strokeWidth?: number;
  /** Unique suffix for ids, so many icons can share a page. */
  uid: string;
  /** Line colour. Default currentColor. */
  color?: string;
  /**
   * Accent colour. For live icons leave it out: the dot then follows the CSS variable
   * --haru-accent (and the state colours), and glass reads the same variable.
   */
  accent?: string;
}

const round = { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;

/** The default line width for a style. */
export function strokeFor(variant: HaruiconVariant = defaultVariant): number {
  return variant === 'bold' ? variantStyle.boldStroke : variantStyle.stroke;
}

/**
 * The inside of one icon's <svg>, in the given style: masks and gradients, then the body
 * (.haru-b) holding the fill, the line (.haru-p) and, in the dot style, the dot (.haru-d) that
 * the motion CSS animates. The dot style opens the line around the dot; the other styles draw
 * the whole line with no dot.
 */
export function iconNodes(def: IconDef, o: DrawOptions): SvgNode[] {
  const variant = o.variant ?? defaultVariant;
  const dot = hasDot(variant);
  const sw = o.strokeWidth ?? strokeFor(variant);
  const color = o.color ?? 'currentColor';
  const [cx, cy] = def.dot;
  const id = (k: string) => `haru-${k}-${def.name}-${o.uid}`;
  const area = variant === 'filled' || variant === 'duotone' || variant === 'glass' ? def.area : undefined;
  const solid = variant === 'filled' && !!area;
  const tint = o.accent ?? 'var(--haru-accent, #e4572e)';

  const knock: SvgNode[] = dot ? [{ tag: 'circle', attrs: { cx, cy, r: variantStyle.knockout, fill: '#000' } }] : [];
  const maskOf = (key: string, cuts: SvgNode[]): SvgNode => ({
    tag: 'mask',
    attrs: { id: id(key), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 24, height: 24 },
    children: [{ tag: 'rect', attrs: { width: 24, height: 24, fill: '#fff' } }, ...knock, ...cuts],
  });

  const cuts: SvgNode[] = [];
  if (solid && def.inner) cuts.push({ tag: 'path', attrs: { d: def.inner, stroke: '#000', 'stroke-width': sw, ...round } });
  if (solid && def.cross) cuts.push({ tag: 'path', attrs: { d: def.cross, stroke: '#000', 'stroke-width': sw + 2 * variantStyle.crossGap, ...round } });
  // A mask only when something is cut: the dot's gap, or the details of a filled shape.
  const masked = dot || cuts.length > 0;
  const crossMasked = solid && !!def.cross && dot;
  const defs: SvgNode[] = masked ? [maskOf('k', cuts)] : [];
  if (crossMasked) defs.push(maskOf('c', []));

  const fill: SvgNode[] = [];
  if (area && variant === 'filled') {
    fill.push({ tag: 'path', attrs: { d: area, fill: color, stroke: color, 'stroke-width': sw, 'stroke-linejoin': 'round' } });
  } else if (area && variant === 'duotone') {
    fill.push({ tag: 'path', attrs: { d: area, fill: color, 'fill-opacity': variantStyle.duotone } });
  } else if (area && variant === 'glass') {
    defs.push(
      {
        tag: 'linearGradient',
        attrs: { id: id('g'), x1: 0, y1: 0, x2: 1, y2: 1 },
        children: [
          { tag: 'stop', attrs: { offset: 0, 'stop-color': tint, 'stop-opacity': 0.5 } },
          { tag: 'stop', attrs: { offset: 1, 'stop-color': tint, 'stop-opacity': 0.1 } },
        ],
      },
      {
        tag: 'linearGradient',
        attrs: { id: id('s'), x1: 0, y1: 0, x2: 0, y2: 1 },
        children: [
          { tag: 'stop', attrs: { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0.55 } },
          { tag: 'stop', attrs: { offset: 0.5, 'stop-color': '#fff', 'stop-opacity': 0 } },
        ],
      },
    );
    fill.push({ tag: 'path', attrs: { d: area, fill: `url(#${id('g')})` } }, { tag: 'path', attrs: { d: area, fill: `url(#${id('s')})` } });
  }

  const body: SvgNode[] = [
    {
      tag: 'g',
      attrs: { mask: masked ? `url(#${id('k')})` : undefined },
      children: [
        ...fill,
        // A faint guide behind the line (a loader's full circle). It never animates on its own.
        ...(def.track ? [{ tag: 'path', attrs: { d: def.track, stroke: color, 'stroke-opacity': variantStyle.track, 'stroke-width': sw, ...round } }] : []),
        // Without the dot, the drawing includes the part the dot stood for.
        { tag: 'path', attrs: { class: 'haru-p', d: !dot && def.part ? `${def.d} ${def.part}` : def.d, pathLength: 1, stroke: color, 'stroke-width': sw, ...round } },
      ],
    },
  ];
  if (solid && def.cross) {
    body.push({ tag: 'path', attrs: { d: def.cross, stroke: color, 'stroke-width': sw, mask: crossMasked ? `url(#${id('c')})` : undefined, ...round } });
  }
  if (dot) body.push({ tag: 'circle', attrs: { class: 'haru-d', cx, cy, r: variantStyle.dotRadius, fill: o.accent } });

  return [...defs, { tag: 'g', attrs: { class: 'haru-b' }, children: body }];
}

const esc = (v: string | number) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** SVG markup for nodes. */
export function nodesToString(nodes: SvgNode[]): string {
  return nodes
    .map((n) => {
      const attrs = Object.entries(n.attrs)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => ` ${k}="${esc(v as string | number)}"`)
        .join('');
      return n.children?.length ? `<${n.tag}${attrs}>${nodesToString(n.children)}</${n.tag}>` : `<${n.tag}${attrs}/>`;
    })
    .join('');
}

export interface SvgStringOptions {
  variant?: HaruiconVariant;
  size?: number;
  strokeWidth?: number;
  /** Line colour. Default currentColor. */
  color?: string;
  /** Dot and glass colour. Default #e4572e. */
  accent?: string;
}

/** A standalone SVG file for any icon definition, in any style. */
export function svgString(def: IconDef, opts: SvgStringOptions = {}): string {
  const { size = 24, accent = '#e4572e', ...rest } = opts;
  const inner = nodesToString(iconNodes(def, { ...rest, accent, uid: (rest.variant ?? defaultVariant) === defaultVariant ? 'svg' : rest.variant! }).map((n) => stripClass(n)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">${inner}</svg>`;
}

/** Static files do not need the motion classes or pathLength. */
function stripClass(n: SvgNode): SvgNode {
  const { class: _c, pathLength: _p, ...attrs } = n.attrs;
  return { ...n, attrs, children: n.children?.map(stripClass) };
}
