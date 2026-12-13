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
    <div className="flex h-dvh bg-surface">
      <nav className="flex w-28 shrink-0 flex-col items-stretch gap-1 border-r border-line bg-white p-2">
        <Link to="/" aria-label={t('common.demoMenu')} className="mb-3 grid place-items-center py-1">
          <AmbulanceMark size={44} />
        </Link>
        {RAIL.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center gap-1 rounded-card px-1 text-center text-sm leading-tight font-semibold ${
                isActive ? 'bg-primary/10 text-primary-dark' : 'text-muted'
              }`
            }
          >
            <Icon aria-hidden size={24} />
            {t(label)}
          </NavLink>
        ))}
        <div className="mt-auto flex flex-col gap-1 [&>select]:w-full">
          <button type="button" onClick={onSignOut} className="flex min-h-14 flex-col items-center justify-center gap-1 text-center text-sm font-semibold text-muted">
            <LogOut aria-hidden size={22} />
            {t('profile.signOut')}
          </button>
          <LanguageSelect />
        </div>
      </nav>
      <main className="min-w-0 flex-1 overflow-auto">{children}</main>
    </div>
  );
}
