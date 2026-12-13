import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'danger' | 'dangerOutline' | 'secondary' | 'link';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  danger: 'bg-emergency text-white hover:bg-emergency-dark',
  dangerOutline: 'border-2 border-emergency bg-white text-emergency hover:bg-emergency/5',
  secondary: 'border-2 border-line bg-white text-ink hover:border-primary',
  link: 'text-primary underline underline-offset-4',
};

export function buttonClass(variant: Variant = 'primary', size: 'md' | 'lg' = 'md') {
  return [
    'inline-flex w-full items-center justify-center gap-2 rounded-card px-4 text-center font-semibold',
    'disabled:opacity-45',
    size === 'lg' ? 'min-h-16 text-xl' : 'min-h-12 text-base',
    VARIANTS[variant],
  ].join(' ');
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg'; icon?: ReactNode };

export function Button({ variant, size, icon, children, className = '', type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
}
