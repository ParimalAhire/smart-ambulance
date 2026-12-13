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
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link to="/" aria-label={t('common.demoMenu')}>
            <AmbulanceMark />
          </Link>
          <h1 className="flex-1 text-xl font-bold">{name}</h1>
          <LanguageSelect />
          <button type="button" onClick={onSignOut} className="flex min-h-12 items-center gap-2 px-2 font-semibold text-muted">
            <LogOut aria-hidden size={20} />
            {t('profile.signOut')}
          </button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-2 px-4">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-12 items-center gap-2 border-b-4 px-3 font-semibold ${
                  isActive ? 'border-primary text-primary-dark' : 'border-transparent text-muted'
                }`
              }
            >
              <Icon aria-hidden size={20} />
              {t(label)}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  );
}
