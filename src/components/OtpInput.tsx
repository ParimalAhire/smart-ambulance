import { useState } from 'react';

type Props = { value: string; onChange: (code: string) => void; label: string; invalid?: boolean };

/** One real input over six boxes, so autofill and paste work. */
export function OtpInput({ value, onChange, label, invalid }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <label className="block">
      <span className="mb-2 block font-semibold">{label}</span>
      <span className="relative grid grid-cols-6 gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={`grid h-14 place-items-center rounded-card border-2 bg-white text-2xl font-bold ${
              invalid ? 'border-emergency' : 'border-line'
            } ${focused && i === Math.min(value.length, 5) ? 'ring-3 ring-primary' : ''}`}
          >
            {value[i] ?? ''}
          </span>
        ))}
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
