import { ChevronLeft, House, MapPin, Navigation, Power, UserRound, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useT, type MessageKey } from '../i18n';
import { AmbulanceMark } from './AmbulanceMark';
import { LanguageSelect } from './LanguageSelect';

type Item = { to: string; label: MessageKey; icon: LucideIcon };

const NAV: Record<'caller' | 'driver', Item[]> = {
  caller: [
    { to: '/caller', label: 'nav.home', icon: House },
    { to: '/caller/track', label: 'nav.track', icon: MapPin },
    { to: '/caller/profile', label: 'nav.profile', icon: UserRound },
  ],
  driver: [
    { to: '/driver', label: 'nav.trip', icon: Navigation },
    { to: '/driver/availability', label: 'nav.availability', icon: Power },
  ],
};

type Props = {
  title: string;
  children: ReactNode;
  /** The main action, fixed near the bottom on mobile. */
  footer?: ReactNode;
  /** Hide the bottom footer bar on md+ when the desktop layout embeds the action inline. */
  hideDesktopFooter?: boolean;
  nav?: 'caller' | 'driver';
  back?: string;
};

export function PhoneShell({ title, children, footer, hideDesktopFooter = false, nav, back }: Props) {
  const t = useT();
  return (
    <div className="app-shell app-shell-locked bg-surface">
      <header className="shrink-0 border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2.5 px-3 py-2 sm:px-6 sm:py-2.5">
          {back ? (
            <Link
              to={back}
              aria-label={t('common.back')}
              className="grid size-12 shrink-0 place-items-center rounded-[10px] text-ink hover:bg-surface"
            >
              <ChevronLeft aria-hidden size={26} />
            </Link>
          ) : (
            <Link
              to="/"
              aria-label={t('common.demoMenu')}
              className="grid size-12 shrink-0 place-items-center rounded-[10px] hover:bg-surface"
            >
              <AmbulanceMark size={38} />
            </Link>
          )}
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-ink sm:text-xl">{title}</h1>

          {nav && (
            <nav aria-label={t('app.name')} className="hidden items-center gap-1 md:flex">
              {NAV[nav].map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3.5 text-sm font-semibold transition-colors ${
                      isActive ? 'bg-primary-container text-primary-dark' : 'text-muted hover:bg-surface hover:text-ink'
                    }`
                  }
                >
                  <Icon aria-hidden size={18} />
                  <span>{t(label)}</span>
                </NavLink>
              ))}
            </nav>
          )}

          <LanguageSelect />
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-y-auto md:overflow-visible">
        {children}
      </main>

      {footer && (
        <div
          className={`shrink-0 border-t border-line bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:bg-transparent md:border-t-0 md:px-6 md:py-4 ${
            hideDesktopFooter ? 'md:hidden' : ''
          }`}
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">{footer}</div>
        </div>
      )}

      {nav && (
        <nav className="flex shrink-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {NAV[nav].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 border-t-3 px-1 text-xs font-semibold sm:text-sm ${
                  isActive ? 'border-primary bg-primary-container/30 text-primary-dark' : 'border-transparent text-muted'
                }`
              }
            >
              <Icon aria-hidden size={22} />
              <span className="max-w-full truncate">{t(label)}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
