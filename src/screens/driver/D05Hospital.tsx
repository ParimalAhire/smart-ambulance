import { BedDouble, Check, Clock, Star } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { PhoneShell } from '../../components/PhoneShell';
import { travelSeconds } from '../../domain/geo';
import { OLD_HOSPITAL_DATA_MS, REQUIRED_FACILITY, suggestHospitals } from '../../domain/hospitals';
import { useNow } from '../../hooks';
import { useT } from '../../i18n';
import { useDriver } from './useDriver';

export default function D05Hospital() {
  const t = useT();
  const now = useNow();
  const navigate = useNavigate();
  const { data, request, act } = useDriver();
  const [chosen, setChosen] = useState<string>();

  if (!request || !['picked_up', 'going_to_hospital'].includes(request.status)) return <Navigate to="/driver" replace />;

  const list = suggestHospitals(data.hospitals, request);
  const selected = list.find((h) => h.id === chosen) ?? list[0];

  const actionButton = selected ? (
    <Button
      size="lg"
      onClick={() => {
        act({ kind: 'hospital', id: request.id, hospitalId: selected.id });
        navigate('/driver');
      }}
    >
      {t('hosp.confirm')}
    </Button>
  ) : (
    <CallButton size="lg" variant="primary" />
  );

  return (
    <PhoneShell title={t('trip.chooseHospital')} back="/driver" footer={actionButton} hideDesktopFooter>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 p-4 sm:p-6">
        {!selected && <Banner tone="warning">{t('hosp.none')}</Banner>}

        <div className="flex flex-col gap-3">
          {list.map((hospital, index) => {
            const age = now - hospital.updatedAt;
            const stale = age > OLD_HOSPITAL_DATA_MS;
            const on = hospital.id === selected.id;
            const recommended = index === 0;
            const mins = Math.ceil(travelSeconds(request.location, hospital.location) / 60);
            return (
              <label
                key={hospital.id}
                className={`block cursor-pointer rounded-[14px] p-4 shadow-card transition-colors has-focus-visible:outline-3 has-focus-visible:outline-primary ${
                  on
                    ? 'border-2 border-primary bg-primary-container/35'
                    : recommended
                      ? 'border border-primary/40 bg-primary-container/20 hover:border-primary'
                      : 'border border-line bg-white hover:border-primary/50'
                }`}
              >
                <input type="radio" name="hospital" className="sr-only" checked={on} onChange={() => setChosen(hospital.id)} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {recommended && (
                      <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-white">
                        <Star aria-hidden size={12} />
                        <span>{t('hosp.recommended')}</span>
                      </span>
                    )}
                    <span className="block text-lg font-bold text-ink sm:text-xl">{t(hospital.nameKey)}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-lg font-bold tabular-nums text-primary-dark sm:text-xl">
                      {t('common.min', { n: mins })}
                    </span>
                    <span
                      aria-hidden
                      className={`grid size-6 place-items-center rounded-full border ${
                        on ? 'border-primary bg-primary text-white' : 'border-line bg-white'
                      }`}
                    >
                      {on && <Check size={14} />}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <BedDouble aria-hidden size={16} className="text-success" />
                    <span>{t('hosp.beds', { n: hospital.beds })}</span>
                  </span>
                  <span className="rounded-md border border-line bg-white px-2 py-0.5 text-xs font-semibold text-ink">
                    {t(`facility.${REQUIRED_FACILITY[request.type]}`)}
                  </span>
                  <span className={`inline-flex items-center gap-1 ${stale ? 'font-semibold text-warning' : 'text-muted'}`}>
                    <Clock aria-hidden size={14} />
                    <span>{t('hosp.updated', { n: Math.round(age / 60_000) })}</span>
                  </span>
                </div>
              </label>
            );
          })}
        </div>

        <div className="mt-2 hidden md:block">{actionButton}</div>
      </div>
    </PhoneShell>
  );
}
