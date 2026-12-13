import type { RequestStatus } from '../domain/types';
import { useT } from '../i18n';
import { STATUS_DISPLAY, type Tone } from './status';

const TONES: Record<Tone, string> = {
  warning: 'bg-warning/10 text-warning',
  primary: 'bg-primary/10 text-primary-dark',
  success: 'bg-success/10 text-success',
  emergency: 'bg-emergency/10 text-emergency',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const t = useT();
  const { label, icon: Icon, tone } = STATUS_DISPLAY[status];
  return (
    <p role="status" className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-semibold ${TONES[tone]}`}>
      <Icon aria-hidden size={20} className="shrink-0" />
      {t(label)}
    </p>
  );
}
