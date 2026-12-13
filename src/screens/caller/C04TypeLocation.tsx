import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, MapPin, Send, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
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
  { label: 'request.nudgeN', icon: ArrowUp, lat: STEP, lng: 0, place: 'top-1.5 left-1/2 -translate-x-1/2' },
  { label: 'request.nudgeW', icon: ArrowLeft, lat: 0, lng: -STEP, place: 'top-1/2 left-1.5 -translate-y-1/2' },
  { label: 'request.nudgeE', icon: ArrowRight, lat: 0, lng: STEP, place: 'top-1/2 right-1.5 -translate-y-1/2' },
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

  const sendButton = (
    <Button variant="danger" size="lg" icon={<Send aria-hidden size={20} />} disabled={!location} onClick={() => send(draft.type)}>
      {t('request.send')}
    </Button>
  );

  return (
    <PhoneShell title={t('request.title')} back="/caller" footer={sendButton} hideDesktopFooter>
      <div className="flex flex-1 flex-col gap-3 p-4 short:gap-2 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-6 md:p-6">
        <div className="flex flex-col gap-4 md:order-2">
          {location ? (
            <p className="flex items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-muted">
              <MapPin aria-hidden size={18} className="shrink-0 text-primary" />
              <span>{t('request.adjustPin')}</span>
            </p>
          ) : (
            <Banner tone="warning">{t('request.noLocation')}</Banner>
          )}

          <div className="relative h-52 shrink-0 overflow-hidden rounded-[14px] border border-line bg-white shadow-card short:h-40 md:h-[420px] md:flex-1">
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
                  className={`absolute z-[500] grid size-12 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-card hover:border-primary ${place}`}
                >
                  <Icon aria-hidden size={20} />
                </button>
              ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 md:order-1 md:rounded-[14px] md:border md:border-line md:bg-white md:p-5 md:shadow-card">
          <div role="group" aria-label={t('request.forWho')} className="grid shrink-0 grid-cols-2 rounded-[10px] border border-line bg-white p-1 md:bg-surface">
            {[true, false].map((self) => (
              <button
                key={String(self)}
                type="button"
                aria-pressed={forSelf === self}
                onClick={() => setDraft({ ...draft, forSelf: self })}
                className={`min-h-12 rounded-[8px] px-2 text-sm font-semibold transition-colors sm:text-base ${
                  forSelf === self ? 'bg-primary text-white shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                {t(self ? 'request.myself' : 'request.other')}
              </button>
            ))}
          </div>

          <section aria-labelledby="emergency-type-heading" className="flex flex-col gap-2">
            <h2 id="emergency-type-heading" className="text-base font-bold text-ink sm:text-lg">
              {t('request.what')}
            </h2>
            <div className="grid shrink-0 grid-cols-2 gap-2">
              {EMERGENCY_TYPES.map((type) => {
                const Icon = TYPE_ICONS[type];
                return (
                  <Chip
                    key={type}
                    selected={draft.type === type}
                    disabled={!location}
                    icon={<Icon aria-hidden size={22} className="shrink-0" />}
                    className={`short:min-h-12 ${type === 'other' ? 'col-span-2 justify-center' : ''}`}
                    onClick={() => send(type)}
                  >
                    {t(`type.${type}`)}
                  </Chip>
                );
              })}
            </div>
          </section>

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

          <div className="mt-auto hidden pt-2 md:block">{sendButton}</div>
        </div>
      </div>
    </PhoneShell>
  );
}
