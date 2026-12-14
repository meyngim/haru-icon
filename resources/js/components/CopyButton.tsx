import { Haruicon } from '@haruicon/react';
import { useEffect, useRef, useState } from 'react';

interface Props {
  text: string;
  label?: string;
  className?: string;
  /** Show only the icon; the label is still read out. */
  iconOnly?: boolean;
}

/** Copies text. The icon turns into a check that plays its success motion. */
export default function CopyButton({ text, label = 'Copy', className = 'btn-secondary', iconOnly = false }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button type="button" onClick={copy} className={`haru-group ${className}`} title={iconOnly ? label : undefined}>
      {copied ? (
        <Haruicon name="check" state="success" size={16} trigger="none" />
      ) : (
        <Haruicon name="copy" size={16} trigger="group" />
      )}
      <span aria-live="polite" className={iconOnly ? 'sr-only' : undefined}>
        {copied ? 'Copied' : label}
      </span>
    </button>
  );
}
