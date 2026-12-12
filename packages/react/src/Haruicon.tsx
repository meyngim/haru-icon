import * as React from 'react';
import { icons, style, type IconName } from './icons';
import type { IconDef, HaruiconState } from './types';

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
  /** Colour of the signal dot. Default is the CSS variable --haru-accent. */
  accent?: string;
  /** Line width on the 24 grid. Default 1.75. */
  strokeWidth?: number;
  /** Accessible name. Without it the icon is hidden from screen readers. */
  title?: string;
}

export type HaruiconProps = HaruiconOwnProps & Omit<React.SVGProps<SVGSVGElement>, keyof HaruiconOwnProps | 'ref' | 'children'>;

/** Draws one icon. Pure markup plus haruicon.css, so it works in React Server Components. */
export function renderHaruicon(def: IconDef, props: HaruiconProps, uid: string): React.ReactElement {
  const {
    state = 'idle', size = 24, trigger = 'hover', accent, strokeWidth = style.stroke,
    title, className, style: css, ...rest
  } = props;
  const [cx, cy] = def.dot;
  const maskId = `haru-k-${def.name}-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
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
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      style={{ ...vars, ...css } as React.CSSProperties}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff" />
        <circle cx={cx} cy={cy} r={style.knockout} fill="#000" />
      </mask>
      <g className="haru-b">
        <path
          className="haru-p"
          d={def.d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          mask={`url(#${maskId})`}
        />
        <circle className="haru-d" cx={cx} cy={cy} r={style.dotRadius} />
      </g>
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
}

/** A static SVG string, for downloads, emails and design tools. */
export function toSvg(name: IconName, opts: ToSvgOptions = {}): string {
  const def = icons[name];
  if (!def) throw new Error(`Haruicon: unknown icon "${name}"`);
  const { size = 24, accent = style.accent, strokeWidth = style.stroke, color = 'currentColor' } = opts;
  const [cx, cy] = def.dot;
  const id = `haru-k-${def.name}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${style.knockout}" fill="#000"/></mask><path d="${def.d}" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" mask="url(#${id})"/><circle cx="${cx}" cy="${cy}" r="${style.dotRadius}" fill="${accent}"/></svg>`;
}
