import { MapPin, TimerOff } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { CountdownRing } from '../../components/CountdownRing';
import { MapView } from '../../components/MapView';
import { TYPE_ICONS } from '../../components/typeIcons';
import { config } from '../../config';
import { respondToOffer } from '../../domain/engine';
import { distanceM, travelSeconds } from '../../domain/geo';
import type { Ambulance, Offer } from '../../domain/types';
import { useNow, useOnline } from '../../hooks';
import { useT } from '../../i18n';
import { beep } from '../../sound';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';

/** Full screen offer with the time left to answer. */
export default function D02Offer({ offer, ambulance }: { offer: Offer; ambulance: Ambulance }) {
  const t = useT();
  const navigate = useNavigate();
  const online = useOnline();
  const now = useNow(250);
  const { data, run } = useApp();
  const setSeenOffer = useUi((s) => s.setSeenOffer);
  const request = data.requests.find((r) => r.id === offer.requestId)!;
  const total = config.offerTimeoutMs / 1000;
  const remaining = Math.max(0, total - (now - offer.sentAt) / 1000);
  const expired = offer.response === 'timeout' || remaining === 0;

  useEffect(() => {
    beep();
    navigator.vibrate?.([300, 150, 300]);
  }, [offer.id]);

  function answer(accept: boolean) {
    const actor = { role: 'driver' as const, nameKey: ambulance.driverKey };
    run((d, ctx) => respondToOffer(d, ctx, request.id, ambulance.id, accept, actor));
    setSeenOffer(offer.id);
    navigate('/driver');
  }

  if (expired) {
    return (
      <div className="app-shell bg-surface px-4 py-6">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between gap-6">
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-[16px] border border-line bg-white p-6 text-center shadow-card">
            <span className="grid size-16 place-items-center rounded-full bg-warning/10 text-warning">
              <TimerOff aria-hidden size={36} />
            </span>
            <p role="alert" className="text-2xl font-bold text-ink">
              {t('offer.expired')}
            </p>
          </div>
          <div className="pb-[env(safe-area-inset-bottom)]">
            <Button
              size="lg"
              onClick={() => {
                setSeenOffer(offer.id);
                navigate('/driver/availability');
              }}
            >
              {t('offer.backToAvailability')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const Icon = TYPE_ICONS[request.type];
  const km = ((distanceM(ambulance.position, request.location) * 1.3) / 1000).toFixed(1);
  const minutes = Math.ceil(travelSeconds(ambulance.position, request.location) / 60);

  return (
    <div className="app-shell app-shell-locked bg-surface">
      <header className="shrink-0 border-b border-line bg-white px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-emergency uppercase">{t('offer.title')}</p>
            <h1 className="flex items-center gap-2 text-xl font-bold text-ink sm:text-2xl">
              <Icon aria-hidden size={24} className="shrink-0 text-emergency" />
              <span>{t(`type.${request.type}`)}</span>
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm font-semibold text-ink">
            <MapPin aria-hidden size={16} className="text-emergency" />
            <span>{t('map.pickup')}</span>
          </span>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 overflow-y-auto p-4 md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-6 md:p-6">
        <div className="h-44 shrink-0 overflow-hidden rounded-[14px] border border-line bg-white shadow-card short:h-32 md:order-2 md:h-full md:min-h-[420px]">
          <MapView
            className="h-full"
            markers={[
              { id: 'pickup', kind: 'pickup', position: request.location, label: t('map.pickup') },
              { id: 'ambulance', kind: 'ambulance', position: ambulance.position, label: t('map.ambulance') },
            ]}
            route={[ambulance.position, request.location]}
          />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 rounded-[14px] border border-line bg-white p-4 shadow-card md:order-1 md:p-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <dl className="grid w-full grid-cols-2 gap-3">
              {[
                ['offer.distance', t('unit.km', { n: km })],
                ['offer.eta', t('common.min', { n: minutes })],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[12px] border border-line bg-surface p-3">
                  <dt className="text-xs font-semibold text-muted sm:text-sm">{t(label)}</dt>
                  <dd className="mt-0.5 text-2xl font-bold tabular-nums text-ink sm:text-3xl">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="scale-90 sm:scale-100">
              <CountdownRing remaining={Math.ceil(remaining)} total={total} tone="primary" />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pb-[env(safe-area-inset-bottom)] md:pb-0">
            {!online && <Banner tone="offline">{t('offline.message')}</Banner>}
            <Button size="lg" className="min-h-16 text-xl" disabled={!online} onClick={() => answer(true)}>
              {t('offer.accept')}
            </Button>
            <Button variant="secondary" size="md" disabled={!online} onClick={() => answer(false)}>
              {t('offer.reject')}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
