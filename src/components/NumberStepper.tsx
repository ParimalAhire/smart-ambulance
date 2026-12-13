import { Minus, Plus } from 'lucide-react';

type Props = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
};

/** Stops at zero. */
export function NumberStepper({ value, onChange, label, decreaseLabel, increaseLabel }: Props) {
  const button =
    'grid size-16 place-items-center rounded-[12px] border border-line bg-white text-ink shadow-card transition-colors hover:border-primary hover:bg-surface disabled:opacity-35';
  return (
    <div role="group" aria-label={label} className="flex items-center justify-center gap-6">
      <button type="button" aria-label={decreaseLabel} disabled={value <= 0} onClick={() => onChange(value - 1)} className={button}>
        <Minus aria-hidden size={26} />
      </button>
      <output aria-live="polite" className="min-w-20 text-center text-5xl font-bold tabular-nums text-ink sm:text-6xl">
        {value}
      </output>
      <button type="button" aria-label={increaseLabel} onClick={() => onChange(value + 1)} className={button}>
        <Plus aria-hidden size={26} />
      </button>
    </div>
  );
}
