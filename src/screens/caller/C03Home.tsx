import { MapPin, MapPinOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button, buttonClass } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { Dialog } from '../../components/Dialog';
import { PhoneShell } from '../../components/PhoneShell';
import { CENTRE } from '../../data/seed';
import { setLocationConsent } from '../../domain/accounts';
import { isEnded } from '../../domain/states';
import { useOnline } from '../../hooks';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';
import { useCaller } from './useCaller';

export default function C03Home() {
  const t = useT();
  const navigate = useNavigate();
  const online = useOnline();
  const caller = useCaller()!;
  const { data, run } = useApp();
  const setDraft = useUi((s) => s.setDraft);
  const active = data.requests.some((r) => r.callerPhone === caller.phone && !isEnded(r.status));
  const granted = caller.consent === 'granted';
  const consent = (answer: 'granted' | 'denied') => run((d) => setLocationConsent(d, answer));

  function start() {
    // Location is simulated: the phone is taken to be at the centre of the sample area.
    setDraft({ type: 'other', forSelf: true, familyPhone: '', location: granted ? CENTRE : null });
    navigate('/caller/request');
  }

  return (
    <PhoneShell title={t('app.name')} nav="caller" footer={<CallButton />}>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {!online && <Banner tone="offline">{t('offline.message')}</Banner>}
        {active && (
          <Banner
            tone="info"
            action={
              <Link to="/caller/track" className={buttonClass('primary')}>
                {t('home.viewTracking')}
              </Link>
            }
          >
            {t('home.activeRequest')}
          </Banner>
        )}
        <p
          className={`flex items-center justify-center gap-2 self-center rounded-full px-4 py-2 text-center font-semibold ${
            granted ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
          }`}
        >
          {granted ? (
            <MapPin aria-hidden size={20} className="shrink-0" />
          ) : (
            <MapPinOff aria-hidden size={20} className="shrink-0" />
          )}
          {t(granted ? 'home.locationReady' : 'home.locationOff')}
        </p>

        <div className="flex flex-1 flex-col items-center justify-center gap-8 py-4">
          <button
            type="button"
            onClick={start}
            aria-describedby="sos-hint"
            className="grid size-60 shrink-0 place-items-center rounded-full bg-emergency text-6xl font-bold tracking-wide text-white shadow-card ring-[18px] ring-emergency/15 hover:bg-emergency-dark active:scale-95"
          >
            {t('home.sos')}
          </button>
          <p id="sos-hint" className="text-center text-xl font-semibold">
            {t('home.sosHint')}
          </p>
        </div>
      </div>

      {!caller.consent && (
        <Dialog title={t('consent.title')} body={t('consent.body')} onDismiss={() => consent('denied')}>
          <Button onClick={() => consent('granted')}>{t('consent.allow')}</Button>
          <Button variant="secondary" onClick={() => consent('denied')}>
            {t('consent.deny')}
          </Button>
        </Dialog>
      )}
    </PhoneShell>
  );
}
