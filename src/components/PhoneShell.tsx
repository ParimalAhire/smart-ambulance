import { ChevronLeft, House, Navigation, Power, UserRound, MapPin, type LucideIcon } from 'lucide-react';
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
  /** The main action, fixed near the bottom. */
  footer?: ReactNode;
  nav?: 'caller' | 'driver';
  back?: string;
};

export function PhoneShell({ title, children, footer, nav, back }: Props) {
  const t = useT();
  return (
    <div className="mx-auto flex h-dvh w-full max-w-[390px] flex-col bg-surface sm:border-x sm:border-line sm:shadow-card">
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-white px-3 py-2">
        {back ? (
          <Link to={back} aria-label={t('common.back')} className="grid size-12 shrink-0 place-items-center">
            <ChevronLeft aria-hidden size={28} />
          </Link>
        ) : (
          <Link to="/" aria-label={t('common.demoMenu')} className="grid size-12 shrink-0 place-items-center">
            <AmbulanceMark />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 text-lg leading-tight font-bold">{title}</h1>
        <LanguageSelect />
      </header>

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>

      {footer && <div className="flex shrink-0 flex-col gap-2 px-4 pt-2 pb-3">{footer}</div>}

      {nav && (
        <nav className="flex shrink-0 border-t border-line bg-white">
          {NAV[nav].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 border-t-4 text-sm font-semibold ${
                  isActive ? 'border-primary text-primary-dark' : 'border-transparent text-muted'
                }`
              }
            >
              <Icon aria-hidden size={24} />
              {t(label)}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
