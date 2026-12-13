import { Info, TriangleAlert, WifiOff, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'error' | 'offline';

const TONES: Record<Tone, { box: string; icon: LucideIcon }> = {
  info: { box: 'border-primary/40 bg-primary/10 text-primary-dark', icon: Info },
  warning: { box: 'border-warning/40 bg-warning/10 text-warning', icon: TriangleAlert },
  error: { box: 'border-emergency/40 bg-emergency/10 text-emergency', icon: TriangleAlert },
  offline: { box: 'border-emergency/40 bg-emergency/10 text-emergency', icon: WifiOff },
};

export function Banner({ tone = 'info', children, action }: { tone?: Tone; children: ReactNode; action?: ReactNode }) {
  const { box, icon: Icon } = TONES[tone];
  return (
    <div role={tone === 'info' ? 'status' : 'alert'} className={`rounded-card border p-3 ${box}`}>
      <div className="flex gap-2">
        <Icon aria-hidden size={22} className="mt-0.5 shrink-0" />
        <p className="font-semibold">{children}</p>
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
