import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { MapView } from '../../components/MapView';
import { EMERGENCY_TYPES, TYPE_ICONS } from '../../components/typeIcons';
import { createRequest } from '../../domain/engine';
import { isPhone, normalisePhone } from '../../domain/otp';
import type { EmergencyType, LatLng } from '../../domain/types';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { DISPATCHER } from './shared';

export default function W03Phone() {
  const t = useT();
  const navigate = useNavigate();
  const run = useApp((s) => s.run);
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<EmergencyType>('other');
  const [location, setLocation] = useState<LatLng | null>(null);
  const [tried, setTried] = useState(false);
  const number = normalisePhone(phone);

  function create(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!isPhone(number) || !location) return;
    const next = run((d, ctx) =>
      createRequest(
        d,
        ctx,
        // The dispatcher cannot know who the caller's contact is, so no SMS goes to one.
        { type, location, callerPhone: number, forSelf: false, enteredBy: 'dispatcher' },
        DISPATCHER,
      ),
    );
    navigate(`/dispatcher/request/${next.nextRequestId - 1}`);
  }

  return (
    <form onSubmit={create} noValidate className="grid h-full grid-cols-1 gap-4 p-4 md:grid-cols-[24rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-4 rounded-card bg-white p-4 shadow-card">
        <h1 className="text-2xl font-bold">{t('phone.title')}</h1>
        <Field
          label={t('phone.number')}
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={tried && !isPhone(number) ? t('auth.errPhone') : undefined}
        />
        <fieldset>
          <legend className="mb-1 font-semibold">{t('phone.type')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {EMERGENCY_TYPES.map((option) => {
              const Icon = TYPE_ICONS[option];
              return (
                <Chip
                  key={option}
                  selected={type === option}
                  icon={<Icon aria-hidden size={22} className="shrink-0" />}
                  className={option === 'other' ? 'col-span-2 justify-center' : ''}
                  onClick={() => setType(option)}
                >
                  {t(`type.${option}`)}
                </Chip>
              );
            })}
          </div>
        </fieldset>
        {tried && !location && (
          <p role="alert" className="font-semibold text-emergency">
            {t('phone.errPin')}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-auto">
          {t('phone.create')}
        </Button>
      </div>
      <div className="flex min-h-96 flex-col gap-2">
        <p className="font-semibold">{t('phone.where')}</p>
        <MapView
          className="flex-1 overflow-hidden rounded-card shadow-card"
          zoom={14}
          markers={location ? [{ id: 'pin', kind: 'pickup', position: location, label: t('map.pickup'), draggable: true }] : []}
          onPick={setLocation}
        />
      </div>
    </form>
  );
}
