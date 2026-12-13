import { Phone } from 'lucide-react';
import { DISPATCHER_PHONE } from '../data/seed';
import { useT } from '../i18n';
import { buttonClass } from './Button';

type Props = { phone?: string; label?: string; variant?: 'primary' | 'secondary' | 'danger'; size?: 'md' | 'lg' };

/** Without a phone number it calls the dispatcher. */
export function CallButton({ phone = DISPATCHER_PHONE, label, variant = 'secondary', size }: Props) {
  const t = useT();
  return (
    <a href={`tel:+91${phone}`} className={buttonClass(variant, size)}>
      <Phone aria-hidden size={22} />
      {label ?? t('common.callDispatcher')}
    </a>
  );
}
