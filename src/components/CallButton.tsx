import { Phone } from 'lucide-react';
import { DISPATCHER_PHONE } from '../data/seed';
import { useT } from '../i18n';
import { buttonClass, type ButtonVariant } from './Button';

type Props = { phone?: string; label?: string; variant?: ButtonVariant; size?: 'md' | 'lg'; className?: string };

/** Without a phone number it calls the dispatcher. */
export function CallButton({ phone = DISPATCHER_PHONE, label, variant = 'secondary', size, className = '' }: Props) {
  const t = useT();
  return (
    <a href={`tel:+91${phone}`} className={`${buttonClass(variant, size)} ${className}`}>
      <Phone aria-hidden size={20} className="shrink-0" />
      {label ?? t('common.callDispatcher')}
    </a>
  );
}
