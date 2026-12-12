import { renderHaruicon, type HaruiconProps } from '@haruicon/react';
import { useId, useMemo } from 'react';
import { toDef } from '@/lib/icons';
import type { IconData } from '@/types';

/** Draws an icon from server data, with the package's markup and motion. */
export default function IconGlyph({ icon, ...props }: HaruiconProps & { icon: IconData }) {
  const uid = useId();
  const def = useMemo(() => toDef(icon), [icon]);
  return renderHaruicon(def, props, uid);
}
