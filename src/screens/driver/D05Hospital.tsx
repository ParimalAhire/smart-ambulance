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

  return (
    <PhoneShell
      title={t('trip.chooseHospital')}
      back="/driver"
      footer={
        selected ? (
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
        )
      }
    >
      <div className="flex flex-col gap-3 p-4">
        {!selected && <Banner tone="warning">{t('hosp.none')}</Banner>}
        {list.map((hospital) => {
          const age = now - hospital.updatedAt;
          const on = hospital.id === selected.id;
          return (
            <label
              key={hospital.id}
              className={`block cursor-pointer rounded-card border-2 bg-white p-4 shadow-card has-focus-visible:outline-3 has-focus-visible:outline-primary ${
                on ? 'border-primary' : 'border-transparent'
              }`}
            >
              <input type="radio" name="hospital" className="sr-only" checked={on} onChange={() => setChosen(hospital.id)} />
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-xl font-bold">{t(hospital.nameKey)}</span>
                <span className="shrink-0 text-xl font-bold text-primary-dark">
                  {t('common.min', { n: Math.ceil(travelSeconds(request.location, hospital.location) / 60) })}
                </span>
              </span>
              <span className="mt-1 block">
                {t('hosp.beds', { n: hospital.beds })} · {t(`facility.${REQUIRED_FACILITY[request.type]}`)}
              </span>
              <span className={`block ${age > OLD_HOSPITAL_DATA_MS ? 'font-semibold text-warning' : 'text-muted'}`}>
                {t('hosp.updated', { n: Math.round(age / 60_000) })}
              </span>
            </label>
          );
        })}
      </div>
    </PhoneShell>
  );
}
