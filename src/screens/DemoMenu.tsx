import { Ambulance, Hospital, LayoutDashboard, Phone, RotateCcw, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AmbulanceMark } from '../components/AmbulanceMark';
import { Button } from '../components/Button';
import { LanguageSelect } from '../components/LanguageSelect';
import { isEnded } from '../domain/states';
import { formatPhone, useT, type MessageKey } from '../i18n';
import { useApp } from '../store/store';
import { useUi } from '../store/ui';

const ROLES: { to: string; label: MessageKey; hint: MessageKey; icon: LucideIcon; ready: boolean }[] = [
  { to: '/caller/welcome', label: 'menu.caller', hint: 'menu.callerHint', icon: Phone, ready: true },
  { to: '/driver', label: 'menu.driver', hint: 'menu.driverHint', icon: Ambulance, ready: false },
  { to: '/dispatcher', label: 'menu.dispatcher', hint: 'menu.dispatcherHint', icon: LayoutDashboard, ready: false },
  { to: '/hospital', label: 'menu.hospital', hint: 'menu.hospitalHint', icon: Hospital, ready: false },
];

export default function DemoMenu() {
  const t = useT();
  const { data, reset } = useApp();
  const setDraft = useUi((s) => s.setDraft);
  const [done, setDone] = useState(false);
  const messages = data.notifications.filter((n) => n.kind === 'tracking').reverse();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5 p-4">
      <header className="flex items-center gap-3">
        <AmbulanceMark size={52} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-muted">{t('app.name')}</p>
          <h1 className="text-2xl font-bold">{t('menu.title')}</h1>
        </div>
        <LanguageSelect />
      </header>

      <div className="rounded-card border border-warning/40 bg-warning/10 p-4">
        <p>{t('menu.intro')}</p>
        <p className="mt-2">{t('menu.auto')}</p>
      </div>

      <section>
        <h2 className="mb-2 text-xl font-bold">{t('menu.roles')}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ROLES.map(({ to, label, hint, icon: Icon, ready }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex h-full items-center gap-3 rounded-card border-2 border-transparent bg-white p-4 shadow-card hover:border-primary"
              >
                <Icon aria-hidden size={28} className="shrink-0 text-primary" />
                <span>
                  <span className="block text-xl font-semibold">{t(label)}</span>
                  <span className="block text-muted">{t(ready ? hint : 'menu.notReady')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-bold">{t('menu.messages')}</h2>
        {messages.length === 0 ? (
          <p className="rounded-card bg-white p-4 text-muted shadow-card">{t('menu.noMessages')}</p>
        ) : (
          <ul className="divide-y divide-line rounded-card bg-white shadow-card">
            {messages.map((message) => {
              const request = data.requests.find((r) => r.id === message.requestId);
              return (
                <li key={message.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                  <span className="font-semibold">{t('menu.smsTo', { phone: formatPhone(message.to) })}</span>
                  <Link
                    to={`/track/${message.token}`}
                    className="inline-flex min-h-12 items-center font-semibold text-primary underline"
                  >
                    {t(request && !isEnded(request.status) ? 'menu.smsOpen' : 'family.expired')}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Button
        variant="secondary"
        icon={<RotateCcw aria-hidden size={20} />}
        onClick={() => {
          reset();
          setDraft(null);
          setDone(true);
        }}
      >
        {t('menu.reset')}
      </Button>
      <p role="status" className="min-h-6 text-center font-semibold text-success">
        {done && t('menu.resetDone')}
      </p>
    </main>
  );
}
