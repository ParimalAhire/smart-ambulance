import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; icon?: ReactNode };

export function Chip({ selected = false, icon, children, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`flex min-h-14 items-center gap-2 rounded-card border-2 px-3 text-left leading-tight font-semibold disabled:opacity-45 ${
        selected ? 'border-primary bg-primary/10 text-primary-dark' : 'border-line bg-white text-ink'
      } ${className}`}
      {...rest}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}
