import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; icon?: ReactNode };

export function Chip({ selected = false, icon, children, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`flex min-h-12 items-center gap-2.5 rounded-[12px] px-3.5 py-2 text-left text-sm leading-tight font-semibold transition-colors disabled:opacity-45 sm:min-h-14 sm:text-base ${
        selected
          ? 'border-2 border-primary bg-primary-container text-primary-dark shadow-xs'
          : 'border border-line bg-white text-ink hover:border-primary/50 hover:bg-surface'
      } ${className}`}
      {...rest}
    >
      {icon}
      <span className="min-w-0">{children}</span>
    </button>
  );
}
