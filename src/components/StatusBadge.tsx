import type { RequestStatus } from '../domain/types';
import { useT } from '../i18n';
import { STATUS_DISPLAY, type Tone } from './status';

const TONES: Record<Tone, string> = {
  warning: 'border-warning/25 bg-warning/10 text-warning',
  primary: 'border-primary/25 bg-primary-container text-primary-dark',
  info: 'border-info/25 bg-info/10 text-info',
  success: 'border-success/25 bg-success/10 text-success',
  emergency: 'border-emergency/25 bg-emergency/10 text-emergency',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const t = useT();
  const { label, icon: Icon, tone } = STATUS_DISPLAY[status];
  return (
    <p
      role="status"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold sm:text-base ${TONES[tone]}`}
    >
      <Icon aria-hidden size={18} className="shrink-0" />
      <span>{t(label)}</span>
    </p>
  );
}
