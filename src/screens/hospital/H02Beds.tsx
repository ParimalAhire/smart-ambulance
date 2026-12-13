import { AlertTriangle, Clock } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { NumberStepper } from '../../components/NumberStepper';
import { OLD_HOSPITAL_DATA_MS } from '../../domain/hospitals';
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

  const updatedAgeMs = now - hospital.updatedAt;
  const stale = updatedAgeMs > OLD_HOSPITAL_DATA_MS;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">{t('nav.beds')}</h2>
        <p role="status" className={`inline-flex items-center gap-1.5 text-sm font-semibold ${stale ? 'text-warning' : 'text-muted'}`}>
          <Clock aria-hidden size={16} />
          <span>{t('ward.updated', { n: Math.round(updatedAgeMs / 60_000) })}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col justify-between rounded-[14px] border border-line bg-white p-6 text-center shadow-card">
          <h3 className="mb-4 text-lg font-bold text-ink">{t('ward.beds')}</h3>
          <NumberStepper
            value={hospital.beds}
            onChange={(beds) => save({ beds })}
            label={t('ward.beds')}
            decreaseLabel={t('ward.removeBed')}
            increaseLabel={t('ward.addBed')}
          />
          <p className="mt-4 flex min-h-6 items-center justify-center gap-1.5 text-sm font-semibold text-warning">
            {hospital.beds === 0 && (
              <>
                <AlertTriangle aria-hidden size={16} className="shrink-0" />
                <span>{t('ward.zero')}</span>
              </>
            )}
          </p>
        </section>

        <section className="rounded-[14px] border border-line bg-white p-4 shadow-card sm:p-5">
          <h3 className="mb-3 text-lg font-bold text-ink">{t('ward.facilities')}</h3>
          <div className="divide-y divide-line">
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
                  className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left text-base font-semibold text-ink hover:text-primary-dark"
                >
                  <span>{t(`facility.${facility}`)}</span>
                  <span
                    className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors ${
                      on ? 'justify-end bg-success' : 'bg-neutral'
                    }`}
                  >
                    <span className="size-6 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
