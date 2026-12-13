import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, ...rest }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="shrink-0">
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`min-h-12 w-full rounded-card border-2 bg-white px-3 text-lg ${error ? 'border-emergency' : 'border-line'}`}
        {...rest}
      />
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`mt-1 ${error ? 'font-semibold text-emergency' : 'text-muted'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
