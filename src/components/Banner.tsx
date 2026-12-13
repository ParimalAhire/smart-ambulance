import { Info, TriangleAlert, WifiOff, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'error' | 'offline';

const TONES: Record<Tone, { box: string; icon: LucideIcon }> = {
  info: { box: 'border-info/30 bg-info/10 text-info', icon: Info },
  warning: { box: 'border-warning/30 bg-warning/10 text-warning', icon: TriangleAlert },
  error: { box: 'border-emergency/30 bg-emergency/10 text-emergency', icon: TriangleAlert },
  offline: { box: 'border-emergency/30 bg-emergency/10 text-emergency', icon: WifiOff },
};

export function Banner({ tone = 'info', children, action }: { tone?: Tone; children: ReactNode; action?: ReactNode }) {
  const { box, icon: Icon } = TONES[tone];
  return (
    <div role={tone === 'info' ? 'status' : 'alert'} className={`rounded-[12px] border p-3.5 ${box}`}>
      <div className="flex items-start gap-2.5">
        <Icon aria-hidden size={20} className="mt-0.5 shrink-0" />
        <p className="text-sm leading-snug font-semibold sm:text-base">{children}</p>
      </div>
      {action && <div className="mt-2.5">{action}</div>}
    </div>
  );
}
