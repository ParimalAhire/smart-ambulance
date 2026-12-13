import { LayoutDashboard, LogOut, PhoneCall, ScrollText } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useT } from '../i18n';
import { AmbulanceMark } from './AmbulanceMark';
import { LanguageSelect } from './LanguageSelect';

const RAIL = [
  { to: '/dispatcher', label: 'nav.command', icon: LayoutDashboard },
  { to: '/dispatcher/phone', label: 'nav.phoneRequest', icon: PhoneCall },
  { to: '/dispatcher/logs', label: 'nav.logs', icon: ScrollText },
] as const;

export function DispatcherShell({ children, onSignOut }: { children: ReactNode; onSignOut: () => void }) {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col bg-surface md:h-dvh md:flex-row md:overflow-hidden">
      {/* Mobile top bar */}
      <header className="shrink-0 border-b border-line bg-white md:hidden">
        <div className="flex items-center gap-2 px-3 py-2">
          <Link to="/" aria-label={t('common.demoMenu')} className="grid size-11 shrink-0 place-items-center rounded-[10px]">
            <AmbulanceMark size={34} />
          </Link>
          <span className="min-w-0 flex-1 truncate text-base font-bold text-ink">{t('menu.dispatcher')}</span>
          <LanguageSelect />
          <button
            type="button"
            onClick={onSignOut}
            aria-label={t('profile.signOut')}
            className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-line text-muted hover:text-ink"
          >
            <LogOut aria-hidden size={18} />
          </button>
        </div>
        <nav aria-label={t('menu.dispatcher')} className="flex border-t border-line px-2">
          {RAIL.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-12 flex-1 items-center justify-center gap-1.5 border-b-3 px-2 text-xs font-semibold sm:text-sm ${
                  isActive ? 'border-primary text-primary-dark' : 'border-transparent text-muted'
                }`
              }
            >
              <Icon aria-hidden size={17} className="shrink-0" />
              <span className="truncate">{t(label)}</span>
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Desktop left navigation rail */}
      <nav
        aria-label={t('menu.dispatcher')}
        className="hidden w-24 shrink-0 flex-col items-stretch gap-1.5 border-r border-line bg-white p-2 md:flex"
      >
        <Link to="/" aria-label={t('common.demoMenu')} className="mb-2 grid place-items-center rounded-xl py-1.5 hover:bg-surface">
          <AmbulanceMark size={40} />
        </Link>
        {RAIL.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center gap-1 rounded-[12px] px-1.5 py-2 text-center text-xs leading-tight font-semibold transition-colors ${
                isActive ? 'bg-primary-container text-primary-dark' : 'text-muted hover:bg-surface hover:text-ink'
              }`
            }
          >
            <Icon aria-hidden size={22} />
            <span>{t(label)}</span>
          </NavLink>
        ))}
        <div className="mt-auto flex flex-col gap-2 pt-2 [&>select]:w-full">
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-[10px] py-1.5 text-center text-xs font-semibold text-muted hover:bg-surface hover:text-ink"
          >
            <LogOut aria-hidden size={20} />
            <span>{t('profile.signOut')}</span>
          </button>
          <LanguageSelect />
        </div>
      </nav>

      <main className="min-w-0 flex-1 overflow-y-auto md:overflow-hidden">{children}</main>
    </div>
  );
}
