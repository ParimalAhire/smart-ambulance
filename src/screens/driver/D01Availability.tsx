import { Ambulance as AmbulanceIcon, LocateFixed, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { PhoneShell } from '../../components/PhoneShell';
import { setAvailability } from '../../domain/engine';
import { signOutStaff } from '../../domain/staff';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { useDriver } from './useDriver';

export default function D01Availability() {
  const t = useT();
  const navigate = useNavigate();
  const run = useApp((s) => s.run);
  const { ambulance, online } = useDriver();
  const actor = { role: 'driver' as const, nameKey: ambulance.driverKey };
  const onTrip = ambulance.lockedBy !== null;
  const on = ambulance.available;

  const signOutBtn = (
    <Button
      variant="secondary"
      disabled={onTrip}
      onClick={() => {
        run((d, ctx) => signOutStaff(d, ctx, 'driver', actor));
        navigate('/');
      }}
    >
      {t('profile.signOut')}
    </Button>
  );

  return (
    <PhoneShell title={t('nav.availability')} nav="driver" footer={signOutBtn} hideDesktopFooter>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4 sm:p-6">
        {!online && <Banner tone="offline">{t('offline.message')}</Banner>}

        <section className="flex items-center gap-4 rounded-[14px] border border-line bg-white p-4 shadow-card">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-container text-primary-dark">
            <AmbulanceIcon aria-hidden size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted">{t('driver.idLabel')}</p>
            <p className="truncate text-lg font-bold text-ink">{t(ambulance.driverKey)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-muted">{t('driver.vehicle')}</p>
            <p className="text-lg font-bold whitespace-nowrap text-ink">{ambulance.vehicle}</p>
          </div>
        </section>

        <section className="flex flex-1 flex-col items-center justify-center gap-5 rounded-[14px] border border-line bg-white p-6 text-center shadow-card">
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-describedby="availability-note"
            disabled={onTrip || !online}
            onClick={() => run((d, ctx) => setAvailability(d, ctx, ambulance.id, !on, actor))}
            className="flex flex-col items-center gap-4 rounded-[16px] p-2 transition-opacity disabled:opacity-55"
          >
            <span
              className={`flex h-20 w-40 items-center rounded-full p-2 transition-colors ${
                on ? 'justify-end bg-success' : 'bg-neutral'
              }`}
            >
              <span className="size-16 rounded-full bg-white shadow-card" />
            </span>
            <span className={`text-3xl font-bold ${on ? 'text-success' : 'text-neutral'}`}>
              {t(on ? 'driver.available' : 'driver.unavailable')}
            </span>
          </button>

          <p
            id="availability-note"
            className={`flex items-center justify-center gap-2 text-sm font-semibold sm:text-base ${
              onTrip ? 'text-warning' : 'text-muted'
            }`}
          >
            {onTrip && <ShieldAlert aria-hidden size={18} className="shrink-0" />}
            <span>{t(onTrip ? 'driver.duringTrip' : on ? 'driver.availableOn' : 'driver.availableOff')}</span>
          </p>
        </section>

        <div className="flex items-center gap-3 rounded-[14px] border border-line bg-white px-4 py-3.5 shadow-card">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success/10 text-success">
            <LocateFixed aria-hidden size={20} />
          </span>
          <p className="text-sm font-semibold text-ink sm:text-base">{t('driver.locationOk')}</p>
        </div>

        <div className="hidden md:block">{signOutBtn}</div>
      </div>
    </PhoneShell>
  );
}
