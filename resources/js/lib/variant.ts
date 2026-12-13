import { defaultVariant, strokeFor, variants, type HaruiconVariant } from '@haruicon/react';
import { useState } from 'react';

const KEY = 'haruicon.style';

export const VARIANT_LABEL: Record<HaruiconVariant, string> = {
  dot: 'Dot',
  outline: 'Outline',
  bold: 'Bold',
  filled: 'Filled',
  duotone: 'Duotone',
  glass: 'Glass',
};

export const VARIANT_NOTE: Record<HaruiconVariant, string> = {
  dot: 'Lines with the accent signal dot that shows the state. The default.',
  outline: 'Clean 1.75 lines, the whole drawing, no dot.',
  bold: 'Heavier 2.25 lines, no dot. For small sizes and busy screens.',
  filled: 'Solid shapes with the details cut out. Line icons stay as lines.',
  duotone: 'Lines over a soft tint of the line colour.',
  glass: 'Lines over a translucent accent tint with a light sheen.',
};

function isVariant(v: unknown): v is HaruiconVariant {
  return typeof v === 'string' && (variants as readonly string[]).includes(v);
}

/** The style in the link, else the one picked last time, else dot. */
export function readVariant(q: URLSearchParams): HaruiconVariant {
  const fromUrl = q.get('style');
  if (isVariant(fromUrl)) return fromUrl;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isVariant(saved)) return saved;
  } catch {
    // Storage can be blocked; the default is fine.
  }
  return defaultVariant;
}

/**
 * The style picked on any page, remembered between pages and visits.
 * Changing it also moves the stroke to the new style's default when the stroke was at the old default.
 */
export function useVariant(initial: HaruiconVariant, stroke: number, setStroke: (n: number) => void) {
  const [variant, setVariantState] = useState<HaruiconVariant>(initial);
  function setVariant(next: HaruiconVariant) {
    if (stroke === strokeFor(variant)) setStroke(strokeFor(next));
    setVariantState(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Not remembered, still applied.
    }
  }
  return [variant, setVariant] as const;
}
