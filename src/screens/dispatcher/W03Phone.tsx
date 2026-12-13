import { MapPin } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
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
    <form onSubmit={create} noValidate className="grid h-full grid-cols-1 gap-4 p-4 md:grid-cols-[24rem_minmax(0,1fr)] lg:p-6">
      <div className="flex flex-col gap-4 rounded-[14px] border border-line bg-white p-4 shadow-card sm:p-5">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">{t('phone.title')}</h1>
        <Field
          label={t('phone.number')}
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={tried && !isPhone(number) ? t('auth.errPhone') : undefined}
        />
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-ink">{t('phone.type')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {EMERGENCY_TYPES.map((option) => {
              const Icon = TYPE_ICONS[option];
              return (
                <Chip
                  key={option}
                  selected={type === option}
                  icon={<Icon aria-hidden size={20} className="shrink-0" />}
                  className={option === 'other' ? 'col-span-2 justify-center' : ''}
                  onClick={() => setType(option)}
                >
                  {t(`type.${option}`)}
                </Chip>
              );
            })}
          </div>
        </fieldset>
        {tried && !location && <Banner tone="error">{t('phone.errPin')}</Banner>}
        <Button type="submit" size="lg" className="mt-auto">
          {t('phone.create')}
        </Button>
      </div>

      <div className="flex min-h-72 flex-col gap-2 md:min-h-0">
        <p className="flex items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-2 text-sm font-semibold text-ink">
          <MapPin aria-hidden size={18} className="shrink-0 text-primary" />
          <span>{t('phone.where')}</span>
        </p>
        <MapView
          className="min-h-64 flex-1 overflow-hidden rounded-[14px] border border-line bg-white shadow-card"
          zoom={14}
          markers={location ? [{ id: 'pin', kind: 'pickup', position: location, label: t('map.pickup'), draggable: true }] : []}
          onPick={setLocation}
        />
      </div>
    </form>
  );
}
