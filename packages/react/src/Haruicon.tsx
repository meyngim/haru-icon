import * as React from 'react';
import { icons, style, type IconName } from './icons';
import type { IconDef, HaruiconState, HaruiconVariant } from './types';
import { defaultVariant, iconNodes, strokeFor, svgString, type SvgNode } from './variants';

export interface HaruiconOwnProps {
  /** What the icon shows right now. Changing it plays that state's motion once. */
  state?: HaruiconState;
  /** Width and height in px. Default 24. */
  size?: number | string;
  /**
   * What plays the gesture besides the active state.
   * hover: hovering the icon. group: hovering or focusing a parent with class "haru-group".
   * none: only the state prop.
   */
  trigger?: 'hover' | 'group' | 'none';
  /** Colour of the signal dot and the glass tint. Default is the CSS variable --haru-accent. */
  accent?: string;
  /** Line width on the 24 grid. Default 1.75, or 2.25 for bold. */
  strokeWidth?: number;
  /**
   * Style: dot (default: the outline with the signal dot), outline, bold, filled, duotone or glass.
   * Only dot draws the dot; the others show the whole drawing, with loading as a pulse of the
   * whole icon and success and error as the line colour (--haru-success, --haru-error).
   * Line icons with no solid shape draw as lines in filled, duotone and glass.
   */
  variant?: HaruiconVariant;
  /** Accessible name. Without it the icon is hidden from screen readers. */
  title?: string;
}

export type HaruiconProps = HaruiconOwnProps & Omit<React.SVGProps<SVGSVGElement>, keyof HaruiconOwnProps | 'ref' | 'children'>;

const camel = (k: string) => (k === 'class' ? 'className' : k.startsWith('data-') ? k : k.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase()));

function toReact(n: SvgNode, key: number): React.ReactElement {
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(n.attrs)) {
    if (v === undefined) continue;
    // stop-color goes through CSS so that var(--haru-accent) works.
    if (k === 'stop-color') props.style = { stopColor: v };
    else props[camel(k)] = v;
  }
  return React.createElement(n.tag, props, ...(n.children ?? []).map(toReact));
}

/** Draws one icon. Pure markup plus haruicon.css, so it works in React Server Components. */
export function renderHaruicon(def: IconDef, props: HaruiconProps, uid: string): React.ReactElement {
  const {
    state = 'idle', size = 24, trigger = 'hover', accent, variant = defaultVariant, strokeWidth = strokeFor(variant),
    title, className, style: css, ...rest
  } = props;
  const vars: Record<string, string> = {};
  if (def.origin) vars['--haru-o'] = `${def.origin[0]}px ${def.origin[1]}px`;
  if (accent) vars['--haru-accent'] = accent;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className ? `haru ${className}` : 'haru'}
      data-icon={def.name}
      data-state={state}
      data-g={def.gesture}
      data-trigger={trigger}
      data-loop={def.loop}
      data-variant={variant === defaultVariant ? undefined : variant}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      style={{ ...vars, ...css } as React.CSSProperties}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {iconNodes(def, { variant, strokeWidth, uid: uid.replace(/[^a-zA-Z0-9_-]/g, '') }).map(toReact)}
    </svg>
  );
}

export type HaruiconComponent = ((props: HaruiconProps) => React.ReactElement) & { displayName?: string; icon: IconDef };

/** Makes a component for one icon definition. */
export function createHaruicon(def: IconDef): HaruiconComponent {
  const C = ((props: HaruiconProps) => renderHaruicon(def, props, React.useId())) as HaruiconComponent;
  C.displayName = def.name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
  C.icon = def;
  return C;
}

/** Any icon by name: <Haruicon name="bell" state="active" />. */
export function Haruicon({ name, ...props }: HaruiconProps & { name: IconName }): React.ReactElement {
  const uid = React.useId();
  const def = icons[name];
  if (!def) throw new Error(`Haruicon: unknown icon "${name}"`);
  return renderHaruicon(def, props, uid);
}

export interface ToSvgOptions {
  size?: number;
  accent?: string;
  strokeWidth?: number;
  /** Line colour. Default currentColor. */
  color?: string;
  /** Style. Default dot. */
  variant?: HaruiconVariant;
}

/** A static SVG string, for downloads, emails and design tools. */
export function toSvg(name: IconName, opts: ToSvgOptions = {}): string {
  const def = icons[name];
  if (!def) throw new Error(`Haruicon: unknown icon "${name}"`);
  return svgString(def, { ...opts, accent: opts.accent ?? style.accent });
}
