import { icons, style, toSvg, type Gesture, type IconDef, type IconName } from '@haruicon/react';
import type { DrawableIcon } from '@/types';

/** BellIcon, ArrowRightIcon: the component name the package exports for an icon. */
export function componentName(name: string): string {
  return `${name.replace(/(^|-)(\w)/g, (_m, _dash, c: string) => c.toUpperCase())}Icon`;
}

/** bell, arrowRight: the constant name in the Flutter package. */
export function flutterName(name: string): string {
  return name.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());
}

export function isPackageIcon(name: string): name is IconName {
  return Object.prototype.hasOwnProperty.call(icons, name);
}

/** The icon as the package's IconDef, built from server data. */
export function toDef(icon: DrawableIcon): IconDef {
  return {
    name: icon.name,
    group: icon.group,
    hint: icon.hint,
    gesture: icon.gesture as Gesture,
    d: icon.d,
    dot: icon.dot,
    origin: icon.origin ?? undefined,
    loop: icon.loop === 'spin' ? 'spin' : undefined,
  };
}

/**
 * A static SVG file for an icon. Uses the package's toSvg when the icon is
 * in the package, and the same markup for newer icons that only the server has.
 */
export function svgFor(icon: DrawableIcon, accent: string = style.accent): string {
  if (isPackageIcon(icon.name)) {
    return toSvg(icon.name, { accent });
  }

  const [cx, cy] = icon.dot;
  const id = `haru-k-${icon.name}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${style.knockout}" fill="#000"/></mask><path d="${icon.d}" stroke="currentColor" stroke-width="${style.stroke}" stroke-linecap="round" stroke-linejoin="round" mask="url(#${id})"/><circle cx="${cx}" cy="${cy}" r="${style.dotRadius}" fill="${accent}"/></svg>`;
}

/** Start a download of a text file in the browser. */
export function downloadText(filename: string, text: string, type = 'image/svg+xml'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export const ACCENT = style.accent;
