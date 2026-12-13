import { BedDouble, LogOut, Siren } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useT } from '../i18n';
import { AmbulanceMark } from './AmbulanceMark';
import { LanguageSelect } from './LanguageSelect';

const TABS = [
  { to: '/hospital', label: 'nav.incoming', icon: Siren },
  { to: '/hospital/beds', label: 'nav.beds', icon: BedDouble },
] as const;

type Props = { name: string; onSignOut: () => void; children: ReactNode };

export function HospitalShell({ name, onSignOut, children }: Props) {
  const t = useT();
  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2.5 px-4 py-3 sm:px-6">
          <Link to="/" aria-label={t('common.demoMenu')} className="rounded-xl">
            <AmbulanceMark size={40} />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-ink sm:text-xl">{name}</h1>
          <div className="flex items-center gap-2">
            <LanguageSelect />
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-line bg-white px-3 text-sm font-semibold text-muted hover:border-primary/50 hover:text-ink"
            >
              <LogOut aria-hidden size={18} />
              <span className="hidden sm:inline">{t('profile.signOut')}</span>
            </button>
          </div>
        </div>
        <nav aria-label={name} className="mx-auto flex max-w-7xl gap-2 px-4 sm:px-6">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-12 items-center gap-2 border-b-3 px-3 text-sm font-semibold transition-colors sm:text-base ${
                  isActive ? 'border-primary text-primary-dark' : 'border-transparent text-muted hover:text-ink'
                }`
              }
            >
              <Icon aria-hidden size={18} className="shrink-0" />
              <span>{t(label)}</span>
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
