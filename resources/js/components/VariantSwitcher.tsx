import { Haruicon, variants, type HaruiconVariant } from '@haruicon/react';
import { VARIANT_LABEL, VARIANT_NOTE } from '@/lib/variant';

interface Props {
  value: HaruiconVariant;
  onChange: (variant: HaruiconVariant) => void;
  accent?: string;
  className?: string;
}

/** One button per style, each with a small preview of it. */
export default function VariantSwitcher({ value, onChange, accent, className = '' }: Props) {
  return (
    <div role="group" aria-label="Style" className={`flex flex-wrap gap-1.5 ${className}`}>
      {variants.map((v) => (
        <button
          key={v}
          type="button"
          className="chip haru-group inline-flex items-center gap-1.5"
          aria-pressed={value === v}
          title={VARIANT_NOTE[v]}
          onClick={() => onChange(v)}
        >
          <Haruicon name="heart" variant={v} size={16} trigger="group" accent={accent} />
          {VARIANT_LABEL[v]}
        </button>
      ))}
    </div>
  );
}
