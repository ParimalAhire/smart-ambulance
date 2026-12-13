import { useOutletContext } from 'react-router-dom';
import { NumberStepper } from '../../components/NumberStepper';
import { updateHospital } from '../../domain/staff';
import type { Facility, Hospital } from '../../domain/types';
import { useNow } from '../../hooks';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';

const FACILITIES: Facility[] = ['emergency', 'icu', 'trauma', 'cardiac', 'maternity'];

export default function H02Beds() {
  const t = useT();
  const now = useNow();
  const run = useApp((s) => s.run);
  const hospital = useOutletContext<Hospital>();
  const save = (change: { beds?: number; facilities?: Facility[] }) =>
    run((d, ctx) => updateHospital(d, ctx, hospital.id, change, { role: 'hospital', nameKey: 'name.nitin' }));

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <p role="status" className="text-center text-muted">
        {t('ward.updated', { n: Math.round((now - hospital.updatedAt) / 60_000) })}
      </p>
      <section className="rounded-card bg-white p-5 text-center shadow-card">
        <h2 className="mb-3 text-xl font-bold">{t('ward.beds')}</h2>
        <NumberStepper
          value={hospital.beds}
          onChange={(beds) => save({ beds })}
          label={t('ward.beds')}
          decreaseLabel={t('ward.removeBed')}
          increaseLabel={t('ward.addBed')}
        />
        <p className="mt-3 min-h-6 font-semibold text-warning">{hospital.beds === 0 && t('ward.zero')}</p>
      </section>

      <section className="rounded-card bg-white p-2 shadow-card">
        <h2 className="px-3 pt-2 text-xl font-bold">{t('ward.facilities')}</h2>
        {FACILITIES.map((facility) => {
          const on = hospital.facilities.includes(facility);
          return (
            <button
              key={facility}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() =>
                save({
                  facilities: on ? hospital.facilities.filter((f) => f !== facility) : [...hospital.facilities, facility],
                })
              }
              className="flex min-h-14 w-full items-center justify-between px-3 text-left font-semibold"
            >
              {t(`facility.${facility}`)}
              <span className={`flex h-8 w-14 items-center rounded-full p-1 ${on ? 'justify-end bg-success' : 'bg-muted'}`}>
                <span className="size-6 rounded-full bg-white" />
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
