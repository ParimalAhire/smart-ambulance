import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'danger' | 'dangerOutline' | 'secondary' | 'success' | 'link';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white shadow-card hover:bg-primary-dark',
  danger: 'bg-emergency text-white shadow-card hover:bg-emergency-dark',
  dangerOutline: 'border border-emergency bg-white text-emergency hover:bg-emergency/5',
  secondary: 'border border-line bg-white text-ink shadow-xs hover:border-primary hover:bg-surface',
  success: 'bg-success text-white shadow-card hover:opacity-95',
  link: 'text-primary underline underline-offset-4 hover:text-primary-dark',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: 'md' | 'lg' = 'md') {
  return [
    'inline-flex w-full items-center justify-center gap-2 rounded-[10px] px-4 text-center font-semibold transition-colors',
    'disabled:opacity-45',
    size === 'lg' ? 'min-h-14 text-lg' : 'min-h-12 text-base',
    VARIANTS[variant],
  ].join(' ');
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  icon?: ReactNode;
};

export function Button({ variant, size, icon, children, className = '', type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  );
}
