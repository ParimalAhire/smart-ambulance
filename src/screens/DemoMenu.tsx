import { Ambulance, Hospital, LayoutDashboard, Phone, RotateCcw, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AmbulanceMark } from '../components/AmbulanceMark';
import { Banner } from '../components/Banner';
import { Button } from '../components/Button';
import { LanguageSelect } from '../components/LanguageSelect';
import { isEnded } from '../domain/states';
import { formatPhone, useT, type MessageKey } from '../i18n';
import { useApp } from '../store/store';
import { useUi } from '../store/ui';

const ROLES: { to: string; label: MessageKey; hint: MessageKey; icon: LucideIcon }[] = [
  { to: '/caller/welcome', label: 'menu.caller', hint: 'menu.callerHint', icon: Phone },
  { to: '/driver', label: 'menu.driver', hint: 'menu.driverHint', icon: Ambulance },
  { to: '/dispatcher', label: 'menu.dispatcher', hint: 'menu.dispatcherHint', icon: LayoutDashboard },
  { to: '/hospital', label: 'menu.hospital', hint: 'menu.hospitalHint', icon: Hospital },
];

export default function DemoMenu() {
  const t = useT();
  const { data, reset } = useApp();
  const setDraft = useUi((s) => s.setDraft);
  const [done, setDone] = useState(false);
  const messages = data.notifications.filter((n) => n.kind === 'tracking').reverse();

  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3 sm:px-6">
          <AmbulanceMark size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted sm:text-sm">{t('app.name')}</p>
            <h1 className="truncate text-xl font-bold text-ink sm:text-2xl">{t('menu.title')}</h1>
          </div>
          <LanguageSelect />
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-5 p-4 sm:p-6">
        <Banner tone="warning">
          <span>{t('menu.intro')}</span>
          <span className="mt-1.5 block font-normal">{t('menu.auto')}</span>
        </Banner>

        <section>
          <h2 className="mb-3 text-lg font-bold text-ink">{t('menu.roles')}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {ROLES.map(({ to, label, hint, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex h-full items-center gap-3.5 rounded-[14px] border border-line bg-white p-4 shadow-card transition-colors hover:border-primary hover:bg-primary-container/20"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-container text-primary-dark">
                    <Icon aria-hidden size={24} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-ink">{t(label)}</span>
                    <span className="block text-sm text-muted">{t(hint)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold text-ink">{t('menu.messages')}</h2>
          {messages.length === 0 ? (
            <p className="rounded-[14px] border border-line bg-white p-4 text-sm text-muted shadow-card">{t('menu.noMessages')}</p>
          ) : (
            <ul className="divide-y divide-line rounded-[14px] border border-line bg-white shadow-card">
              {messages.map((message) => {
                const request = data.requests.find((r) => r.id === message.requestId);
                return (
                  <li key={message.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <span className="text-sm font-semibold text-ink sm:text-base">
                      {t('menu.smsTo', { phone: formatPhone(message.to) })}
                    </span>
                    <Link
                      to={`/track/${message.token}`}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4 hover:text-primary-dark sm:text-base"
                    >
                      {t(request && !isEnded(request.status) ? 'menu.smsOpen' : 'family.expired')}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <Button
            variant="secondary"
            className="sm:w-auto sm:px-6"
            icon={<RotateCcw aria-hidden size={18} />}
            onClick={() => {
              reset();
              setDraft(null);
              setDone(true);
            }}
          >
            {t('menu.reset')}
          </Button>
          <p role="status" className="min-h-6 text-sm font-semibold text-success">
            {done && t('menu.resetDone')}
          </p>
        </div>
      </main>
    </div>
  );
}
