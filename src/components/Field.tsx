import { AlertCircle } from 'lucide-react';
import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, className = '', ...rest }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="shrink-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={note ? `${id}-note` : undefined}
        className={`min-h-12 w-full rounded-[10px] bg-white px-3.5 text-base text-ink transition-colors placeholder:text-muted/70 ${
          error ? 'border-2 border-emergency' : 'border border-line focus:border-primary'
        } ${className}`}
        {...rest}
      />
      {note && (
        <p
          id={`${id}-note`}
          role={error ? 'alert' : undefined}
          className={`mt-1.5 flex items-start gap-1.5 text-sm ${error ? 'font-semibold text-emergency' : 'text-muted'}`}
        >
          {error && <AlertCircle aria-hidden size={16} className="mt-0.5 shrink-0" />}
          <span>{note}</span>
        </p>
      )}
    </div>
  );
}
