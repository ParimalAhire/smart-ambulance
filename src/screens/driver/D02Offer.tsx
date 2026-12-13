import { TimerOff } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { CountdownRing } from '../../components/CountdownRing';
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

  const shell = 'mx-auto flex h-dvh w-full max-w-[390px] flex-col bg-white px-4 sm:border-x sm:border-line sm:shadow-card';

  if (expired)
    return (
      <div className={shell}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <TimerOff aria-hidden size={56} className="text-warning" />
          <p role="alert" className="text-2xl font-bold">
            {t('offer.expired')}
          </p>
        </div>
        <div className="pb-6">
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
    );

  const Icon = TYPE_ICONS[request.type];
  const km = ((distanceM(ambulance.position, request.location) * 1.3) / 1000).toFixed(1);
  const minutes = Math.ceil(travelSeconds(ambulance.position, request.location) / 60);

  return (
    <div className={shell}>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <h1 className="text-xl font-semibold text-muted">{t('offer.title')}</h1>
        <p className="flex items-center gap-3 text-3xl font-bold text-emergency">
          <Icon aria-hidden size={36} />
          {t(`type.${request.type}`)}
        </p>
        <dl className="grid w-full grid-cols-2 gap-3">
          {[
            ['offer.distance', t('unit.km', { n: km })],
            ['offer.eta', t('common.min', { n: minutes })],
          ].map(([label, value]) => (
            <div key={label} className="rounded-card bg-surface p-3">
              <dt className="text-muted">{t(label)}</dt>
              <dd className="text-3xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <CountdownRing remaining={Math.ceil(remaining)} total={total} tone="primary" />
      </div>
      <div className="flex flex-col gap-3 pb-6">
        {!online && <Banner tone="offline">{t('offline.message')}</Banner>}
        <Button size="lg" className="min-h-20 text-2xl" disabled={!online} onClick={() => answer(true)}>
          {t('offer.accept')}
        </Button>
        <Button variant="secondary" disabled={!online} onClick={() => answer(false)}>
          {t('offer.reject')}
        </Button>
      </div>
    </div>
  );
}
