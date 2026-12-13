import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Send, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { MapView } from '../../components/MapView';
import { PhoneShell } from '../../components/PhoneShell';
import { EMERGENCY_TYPES, TYPE_ICONS } from '../../components/typeIcons';
import { isPhone, normalisePhone } from '../../domain/otp';
import type { EmergencyType } from '../../domain/types';
import { useT, type MessageKey } from '../../i18n';
import { useUi } from '../../store/ui';

const STEP = 0.0003; // about 30 m

const NUDGES: { label: MessageKey; icon: LucideIcon; lat: number; lng: number; place: string }[] = [
  { label: 'request.nudgeN', icon: ArrowUp, lat: STEP, lng: 0, place: 'top-1 left-1/2 -translate-x-1/2' },
  { label: 'request.nudgeW', icon: ArrowLeft, lat: 0, lng: -STEP, place: 'top-1/2 left-1 -translate-y-1/2' },
  { label: 'request.nudgeE', icon: ArrowRight, lat: 0, lng: STEP, place: 'top-1/2 right-1 -translate-y-1/2' },
  { label: 'request.nudgeS', icon: ArrowDown, lat: -STEP, lng: 0, place: 'bottom-6 left-1/2 -translate-x-1/2' },
];

export default function C04TypeLocation() {
  const t = useT();
  const navigate = useNavigate();
  const { draft, setDraft } = useUi();
  const [familyError, setFamilyError] = useState(false);
  if (!draft) return <Navigate to="/caller" replace />;

  const { forSelf, familyPhone, location } = draft;

  function send(type: EmergencyType) {
    const family = forSelf ? '' : normalisePhone(familyPhone);
    if (family && !isPhone(family)) return setFamilyError(true);
    setDraft({ ...draft!, type, familyPhone: family });
    navigate('/caller/countdown');
  }

  return (
    <PhoneShell
      title={t('request.title')}
      back="/caller"
      footer={
        <Button variant="danger" size="lg" icon={<Send aria-hidden />} disabled={!location} onClick={() => send(draft.type)}>
          {t('request.send')}
        </Button>
      }
    >
      <div className="flex flex-1 flex-col gap-3 px-4 pt-3 short:gap-2 short:pt-2">
        <div role="group" aria-label={t('request.forWho')} className="grid shrink-0 grid-cols-2 rounded-card border-2 border-line bg-white p-1">
          {[true, false].map((self) => (
            <button
              key={String(self)}
              type="button"
              aria-pressed={forSelf === self}
              onClick={() => setDraft({ ...draft, forSelf: self })}
              className={`min-h-12 rounded-lg px-1 font-semibold ${forSelf === self ? 'bg-primary text-white' : 'text-muted'}`}
            >
              {t(self ? 'request.myself' : 'request.other')}
            </button>
          ))}
        </div>

        {!forSelf && (
          <Field
            label={t('request.familyPhone')}
            hint={t('request.familyHint')}
            error={familyError ? t('auth.errPhone') : undefined}
            type="tel"
            inputMode="numeric"
            value={familyPhone}
            onChange={(e) => {
              setFamilyError(false);
              setDraft({ ...draft, familyPhone: e.target.value });
            }}
          />
        )}

        <div className="relative min-h-48 short:min-h-36 flex-1 shrink-0 overflow-hidden rounded-card border border-line">
          <MapView
            className="h-full"
            zoom={16}
            markers={
              location ? [{ id: 'pin', kind: 'pickup', position: location, label: t('map.pickup'), draggable: true }] : []
            }
            onPick={(position) => setDraft({ ...draft, location: position })}
          />
          {location &&
            NUDGES.map(({ label, icon: Icon, lat, lng, place }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={t(label)}
                  onClick={() => setDraft({ ...draft, location: { lat: location.lat + lat, lng: location.lng + lng } })}
                  className={`absolute z-[500] grid size-12 place-items-center rounded-full border border-line bg-white/95 shadow-card ${place}`}
                >
                  <Icon aria-hidden size={22} />
                </button>
              ))}
        </div>
        <p className={location ? 'text-sm text-muted short:hidden' : 'font-semibold text-warning'} role={location ? undefined : 'alert'}>
          {t(location ? 'request.adjustPin' : 'request.noLocation')}
        </p>

        <h2 className="text-xl font-bold short:text-base">{t('request.what')}</h2>
        <div className="grid shrink-0 grid-cols-2 gap-2">
          {EMERGENCY_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            return (
              <Chip
                key={type}
                selected={draft.type === type}
                disabled={!location}
                icon={<Icon aria-hidden size={24} className="shrink-0" />}
                className={`short:min-h-12 ${type === 'other' ? 'col-span-2 justify-center' : ''}`}
                onClick={() => send(type)}
              >
                {t(`type.${type}`)}
              </Chip>
            );
          })}
        </div>
      </div>
    </PhoneShell>
  );
}
