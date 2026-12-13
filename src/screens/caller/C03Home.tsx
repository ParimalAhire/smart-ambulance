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
    <PhoneShell title={t('app.name')} nav="caller" footer={<CallButton />} hideDesktopFooter>
      <div className="flex flex-1 flex-col gap-4 p-4 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-center md:gap-8 md:p-6">
        <div className="flex flex-col gap-3 md:order-2 md:self-center">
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
          <div
            className={`flex items-center gap-3 rounded-[14px] border bg-white px-4 py-3.5 shadow-card ${
              granted ? 'border-line' : 'border-warning/40'
            }`}
          >
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full ${
                granted ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
              }`}
            >
              {granted ? <MapPin aria-hidden size={20} /> : <MapPinOff aria-hidden size={20} />}
            </span>
            <p className={`text-sm font-semibold sm:text-base ${granted ? 'text-ink' : 'text-warning'}`}>
              {t(granted ? 'home.locationReady' : 'home.locationOff')}
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-end gap-6 pb-4 sm:justify-center md:order-1 md:rounded-[16px] md:border md:border-line md:bg-white md:p-8 md:shadow-card">
          <div className="flex flex-col items-center gap-5 text-center">
            <button
              type="button"
              onClick={start}
              aria-describedby="sos-hint"
              className="grid size-52 shrink-0 place-items-center rounded-full bg-emergency text-5xl font-bold tracking-wider text-white shadow-card ring-[14px] ring-emergency/15 transition-colors hover:bg-emergency-dark active:scale-[0.98] sm:size-56"
            >
              {t('home.sos')}
            </button>
            <p id="sos-hint" className="text-lg font-semibold text-ink sm:text-xl">
              {t('home.sosHint')}
            </p>
          </div>
          <div className="hidden w-full max-w-xs md:block">
            <CallButton size="lg" />
          </div>
        </div>
      </div>

      {!caller.consent && (
        <Dialog title={t('consent.title')} body={t('consent.body')} onDismiss={() => consent('denied')}>
          <Button size="lg" onClick={() => consent('granted')}>
            {t('consent.allow')}
          </Button>
          <Button variant="secondary" onClick={() => consent('denied')}>
            {t('consent.deny')}
          </Button>
        </Dialog>
      )}
    </PhoneShell>
  );
}
