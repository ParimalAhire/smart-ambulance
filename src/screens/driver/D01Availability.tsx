import { LocateFixed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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

  return (
    <PhoneShell
      title={t('nav.availability')}
      nav="driver"
      footer={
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
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
        <p className="text-xl font-semibold">{t(ambulance.driverKey)}</p>
        <p className="rounded-card bg-white px-6 py-3 text-2xl font-bold shadow-card">{ambulance.vehicle}</p>

        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-describedby="availability-note"
          disabled={onTrip || !online}
          onClick={() => run((d, ctx) => setAvailability(d, ctx, ambulance.id, !on, actor))}
          className="flex flex-col items-center gap-3 disabled:opacity-50"
        >
          <span className={`flex h-20 w-40 items-center rounded-full p-2 ${on ? 'justify-end bg-success' : 'bg-muted'}`}>
            <span className="size-16 rounded-full bg-white shadow-card" />
          </span>
          <span className={`text-3xl font-bold ${on ? 'text-success' : 'text-muted'}`}>
            {t(on ? 'driver.available' : 'driver.unavailable')}
          </span>
        </button>

        <p id="availability-note" className={onTrip ? 'font-semibold text-warning' : 'text-muted'}>
          {t(onTrip ? 'driver.duringTrip' : on ? 'driver.availableOn' : 'driver.availableOff')}
        </p>
        <p className="flex items-center gap-2 font-semibold text-success">
          <LocateFixed aria-hidden size={20} />
          {t('driver.locationOk')}
        </p>
      </div>
    </PhoneShell>
  );
}
