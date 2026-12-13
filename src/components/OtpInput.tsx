import { useState } from 'react';

type Props = { value: string; onChange: (code: string) => void; label: string; invalid?: boolean };

/** One real input over six boxes, so autofill and paste work. */
export function OtpInput({ value, onChange, label, invalid }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-ink">{label}</span>
      <span className="relative grid grid-cols-6 gap-2">
        {Array.from({ length: 6 }, (_, i) => {
          const active = focused && i === Math.min(value.length, 5);
          return (
            <span
              key={i}
              aria-hidden
              className={`grid h-14 place-items-center rounded-[10px] bg-white text-2xl font-bold tabular-nums transition-colors ${
                invalid
                  ? 'border-2 border-emergency'
                  : active
                    ? 'border-2 border-primary bg-primary-container/30 ring-3 ring-primary/20'
                    : 'border border-line'
              }`}
            >
              {value[i] ?? ''}
            </span>
          );
        })}
        <input
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-invalid={invalid}
          className="absolute inset-0 size-full opacity-0"
        />
      </span>
    </label>
  );
}
