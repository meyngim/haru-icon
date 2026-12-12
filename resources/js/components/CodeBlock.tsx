import CopyButton from '@/components/CopyButton';

interface Props {
  code: string;
  label?: string;
}

export default function CodeBlock({ code, label }: Props) {
  return (
    <div className="relative">
      <pre className="code pr-24 whitespace-pre-wrap [overflow-wrap:anywhere]">
        <code>{code}</code>
      </pre>
      <div className="absolute top-2.5 right-2.5">
        <CopyButton text={code} label={label ?? 'Copy'} className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700" />
      </div>
    </div>
  );
}
