import { defaultVariant, strokeFor, style, svgString, type Gesture, type HaruiconState, type HaruiconVariant, type IconDef } from '@haruicon/react';
import type { IconData } from '@/types';

export const ACCENT = style.accent;
export const STROKE = style.stroke;

/** How someone has styled an icon on the site. */
export interface IconLook {
  /** Line colour. null means currentColor. */
  color: string | null;
  accent: string;
  strokeWidth: number;
  size: number;
  variant: HaruiconVariant;
}

/** BellIcon, ArrowRightIcon: the component name the package exports for an icon. */
export function componentName(name: string): string {
  return `${name.replace(/(^|-)(\w)/g, (_m, _dash, c: string) => c.toUpperCase())}Icon`;
}

/** bell, arrowRight: the constant name in the Flutter package. */
export function flutterName(name: string): string {
  return name.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());
}

/** The icon as the package's IconDef, built from server data. */
export function toDef(icon: IconData): IconDef {
  return {
    name: icon.name,
    group: icon.group,
    hint: icon.hint,
    gesture: icon.gesture as Gesture,
    d: icon.d,
    dot: icon.dot,
    origin: icon.origin ?? undefined,
    loop: icon.loop === 'spin' ? 'spin' : undefined,
    part: icon.part ?? undefined,
    track: icon.track ?? undefined,
    area: icon.area ?? undefined,
    inner: icon.inner ?? undefined,
    cross: icon.cross ?? undefined,
  };
}

const num = (n: number) => String(+n.toFixed(3));

/** A static SVG file, the same markup as the package's toSvg, with every look option. */
export function svgFor(icon: IconData, look: Partial<IconLook> = {}): string {
  const { color = null, accent = ACCENT, variant = defaultVariant, strokeWidth = strokeFor(variant), size = 24 } = look;
  return svgString(toDef(icon), { variant, size, strokeWidth, accent, color: color ?? 'currentColor' });
}

/** The React snippet for an icon, with only the props that differ from the defaults. */
export function reactSnippet(icon: IconData, state: HaruiconState, look: IconLook): string {
  const component = componentName(icon.name);
  const props: string[] = [];
  if (look.variant !== defaultVariant) props.push(`variant="${look.variant}"`);
  if (state !== 'idle') props.push(`state="${state}"`);
  if (look.size !== 24) props.push(`size={${look.size}}`);
  if (look.strokeWidth !== strokeFor(look.variant)) props.push(`strokeWidth={${num(look.strokeWidth)}}`);
  if (look.accent.toLowerCase() !== ACCENT) props.push(`accent="${look.accent}"`);
  if (look.color) props.push(`style={{ color: '${look.color}' }}`);
  return `import { ${component} } from '@haruicon/react';\n\n<${component}${props.length ? ` ${props.join(' ')}` : ''} />`;
}

const dartColor = (hex: string) => `Color(0xFF${hex.replace('#', '').toUpperCase()})`;

/** The Flutter snippet for an icon. */
export function flutterSnippet(icon: IconData, state: HaruiconState, look: IconLook): string {
  const args = [`Haruicon.${flutterName(icon.name)}`];
  if (look.variant !== defaultVariant) args.push(`variant: HaruiconVariant.${look.variant}`);
  if (state !== 'idle') args.push(`state: HaruiconState.${state}`);
  if (look.size !== 24) args.push(`size: ${look.size}`);
  if (look.strokeWidth !== strokeFor(look.variant)) args.push(`strokeWidth: ${num(look.strokeWidth)}`);
  if (look.accent.toLowerCase() !== ACCENT) args.push(`accent: ${dartColor(look.accent)}`);
  if (look.color) args.push(`color: ${dartColor(look.color)}`);
  const call = args.length > 2 ? `HaruiconIcon(\n  ${args.join(',\n  ')},\n)` : `HaruiconIcon(${args.join(', ')})`;
  return `import 'package:haruicon/haruicon.dart';\n\n${call}`;
}

function download(filename: string, url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Start a download of a text file in the browser. */
export function downloadText(filename: string, text: string, type = 'image/svg+xml'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  download(filename, url);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Render an SVG string to a transparent PNG and download it. */
export async function downloadPng(filename: string, svg: string, size: number): Promise<void> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(size, size);
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.getContext('2d')?.drawImage(img, 0, 0, size, size);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    const png = URL.createObjectURL(blob);
    download(filename, png);
    setTimeout(() => URL.revokeObjectURL(png), 0);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** One-time setup for the React package. */
export const INSTALL_REACT = 'npm i @haruicon/react';

/** One-time setup for the Flutter package. */
export const INSTALL_FLUTTER = 'flutter pub add haruicon';

/** The import for one icon's component. */
export function importLine(name: string): string {
  return `import { ${componentName(name)} } from '@haruicon/react';`;
}

/** The planned CLI: copies one icon into a project. Not released yet. */
export function cliCommand(name: string): string {
  return `npx haruicon add ${name}`;
}
