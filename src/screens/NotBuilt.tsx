import { Hammer } from 'lucide-react';
import { useT } from '../i18n';

export default function NotBuilt() {
  const t = useT();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center text-muted">
      <Hammer aria-hidden size={40} />
      <p className="text-xl font-semibold">{t('menu.notReady')}</p>
    </div>
  );
}
