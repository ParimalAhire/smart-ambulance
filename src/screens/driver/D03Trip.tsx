import { CircleCheck, CirclePause, Hospital, MapPin, Navigation, Radio } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button, buttonClass } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { Dialog } from '../../components/Dialog';
import { MapView, type Marker } from '../../components/MapView';
import { PhoneShell } from '../../components/PhoneShell';
import { stepIndex } from '../../components/status';
import { StatusBadge } from '../../components/StatusBadge';
import { StatusStepper } from '../../components/StatusStepper';
import { distanceM, legEtaMinutes, legPosition, travelSeconds } from '../../domain/geo';
import { useNow } from '../../hooks';
import { useT, type MessageKey } from '../../i18n';
import { useUi } from '../../store/ui';
import { useDriver } from './useDriver';

/** What happened to the last offer, when it is no longer a current trip. */
function useLastNotice(): { id: number; key: MessageKey; tone: 'info' | 'warning' } | null {
  const { data, ambulance } = useDriver();
  const seen = useUi((s) => s.seenOffer);
  const offer = data.offers.filter((o) => o.ambulanceId === ambulance.id).at(-1);
  if (!offer || offer.id <= seen || offer.response === 'rejected' || offer.response === 'timeout') return null;
  const request = data.requests.find((r) => r.id === offer.requestId);
  if (!request) return null;
  if (request.status === 'cancelled') return { id: offer.id, key: 'offer.cancelled', tone: 'warning' };
  if (request.status === 'closed' && request.ambulanceId === ambulance.id)
    return { id: offer.id, key: 'trip.handedOver', tone: 'info' };
  if (request.ambulanceId !== ambulance.id) return { id: offer.id, key: 'offer.withdrawn', tone: 'warning' };
  return null;
}

export default function D03Trip() {
  const t = useT();
  const now = useNow();
  const navigate = useNavigate();
  const { data, ambulance, request, online, act } = useDriver();
  const setSeenOffer = useUi((s) => s.setSeenOffer);
  const notice = useLastNotice();
  const [reporting, setReporting] = useState(false);

  const offlineBanner = !online && <Banner tone="offline">{t('trip.offline')}</Banner>;

  if (!request) {
    const Icon = notice?.key === 'trip.handedOver' ? CircleCheck : ambulance.available ? Radio : CirclePause;
    const goAvailabilityBtn = (
      <Link to="/driver/availability" className={buttonClass(ambulance.available ? 'secondary' : 'primary', 'lg')}>
        {t('driver.goAvailability')}
      </Link>
    );
    return (
      <PhoneShell title={t('trip.title')} nav="driver" footer={goAvailabilityBtn} hideDesktopFooter>
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 p-4 sm:p-6">
          {offlineBanner}
          {notice && (
            <Banner
              tone={notice.tone}
              action={
                <Button variant="secondary" onClick={() => setSeenOffer(notice.id)}>
                  {t('common.ok')}
                </Button>
              }
            >
              {t(notice.key)}
            </Banner>
          )}
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-[14px] border border-line bg-white p-6 text-center shadow-card">
            <span
              className={`grid size-16 place-items-center rounded-full ${
                ambulance.available ? 'bg-primary-container text-primary-dark' : 'bg-surface text-muted'
              }`}
            >
              <Icon aria-hidden size={32} />
            </span>
            <p className="text-2xl font-bold text-ink">{t(ambulance.available ? 'driver.waiting' : 'driver.unavailable')}</p>
            <p className="text-sm text-muted sm:text-base">{t(ambulance.available ? 'driver.waitingHint' : 'driver.availableOff')}</p>
            <div className="hidden w-full max-w-xs pt-2 md:block">{goAvailabilityBtn}</div>
          </div>
        </div>
      </PhoneShell>
    );
  }

  const { id, status } = request;
  const hospital = data.hospitals.find((h) => h.id === request.hospitalId);
  const toHospital = status === 'going_to_hospital' && !!hospital;
  const position = request.leg ? legPosition(request.leg, now) : ambulance.position;
  const destination = toHospital ? hospital.location : request.location;
  const km = ((distanceM(position, destination) * 1.3) / 1000).toFixed(1);
  const eta = request.leg ? legEtaMinutes(request.leg, now) : Math.ceil(travelSeconds(position, destination) / 60);
  const reply = data.hospitalAlerts.filter((a) => a.requestId === id).at(-1)?.response;
  const atPatient = status === 'reached_patient' || status === 'picked_up';

  const markers: Marker[] = [
    toHospital
      ? { id: 'hospital', kind: 'hospital', position: destination, label: t(hospital.nameKey) }
      : { id: 'pickup', kind: 'pickup', position: destination, label: t('map.pickup') },
    { id: 'ambulance', kind: 'ambulance', position, label: t('map.ambulance') },
  ];

  // Exactly one "next step" for each status.
  const next: Partial<Record<typeof status, { label: MessageKey; run: () => void }>> = {
    accepted: { label: 'trip.start', run: () => act({ kind: 'start', id }) },
    en_route: { label: 'trip.arrived', run: () => act({ kind: 'reach', id }) },
    reached_patient: { label: 'trip.onBoard', run: () => act({ kind: 'pickUp', id }) },
    picked_up: { label: 'trip.chooseHospital', run: () => navigate('/driver/hospital') },
    going_to_hospital: { label: 'trip.handOver', run: () => act({ kind: 'handOver', id }) },
  };
  const step = next[status];
  const Place = toHospital ? Hospital : MapPin;

  const primaryAction = step ? (
    <Button size="lg" className="min-h-14" onClick={step.run}>
      {t(step.label)}
    </Button>
  ) : null;

  return (
    <PhoneShell title={t('trip.title')} nav="driver" footer={primaryAction} hideDesktopFooter>
      <div className="flex flex-1 flex-col gap-3 p-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-6 md:p-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-line bg-white px-4 py-3 shadow-card">
            <StatusBadge status={status} />
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-semibold text-muted">{t('offer.eta')}</span>
              <span className="text-xl font-bold tabular-nums text-ink">{t('common.min', { n: eta })}</span>
            </div>
          </div>

          <div className="h-52 shrink-0 overflow-hidden rounded-[14px] border border-line bg-white shadow-card short:h-36 md:h-full md:min-h-[420px]">
            <MapView className="h-full" markers={markers} route={[position, destination]} />
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 rounded-[14px] border border-line bg-white p-4 shadow-card">
          {offlineBanner}
          {reply === 'declined' && toHospital && (
            <Banner
              tone="warning"
              action={
                <Link to="/driver/hospital" className={buttonClass('secondary')}>
                  {t('trip.changeHospital')}
                </Link>
              }
            >
              {t('trip.declined')}
            </Banner>
          )}

          <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface p-3.5">
            <Place aria-hidden size={26} className={toHospital ? 'shrink-0 text-success' : 'shrink-0 text-emergency'} />
            <p className="min-w-0 flex-1">
              <span className="block truncate text-lg font-bold text-ink">{t(toHospital ? hospital.nameKey : 'map.pickup')}</span>
              <span className="text-sm text-muted">
                {t('unit.km', { n: km })} · {t(`type.${request.type}`)}
              </span>
            </p>
            <a
              href={`https://www.openstreetmap.org/directions?route=${position.lat},${position.lng};${destination.lat},${destination.lng}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t('trip.directions')}
              title={t('trip.directions')}
              className="grid size-12 shrink-0 place-items-center rounded-[10px] bg-primary text-white shadow-xs hover:bg-primary-dark"
            >
              <Navigation aria-hidden size={20} />
            </a>
          </div>

          {toHospital && reply && (
            <p
              role="status"
              className={`rounded-[10px] border px-3 py-2 text-center text-sm font-semibold ${
                reply === 'accepted'
                  ? 'border-success/25 bg-success/10 text-success'
                  : 'border-warning/25 bg-warning/10 text-warning'
              }`}
            >
              {t(`reply.${reply}`)}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <CallButton phone={request.callerPhone} label={t('trip.callCaller')} />
            {atPatient && (
              <Link to="/driver/patient" className={buttonClass('secondary')}>
                {t('trip.patientDetails')}
              </Link>
            )}
          </div>

          <div className="rounded-[12px] border border-line bg-surface p-3.5">
            <StatusStepper current={stepIndex(status)} />
          </div>

          <div className="mt-auto flex flex-col gap-2 pt-1">
            {primaryAction && <div className="hidden md:block">{primaryAction}</div>}
            <div className="flex flex-wrap justify-center gap-3">
              {toHospital && reply !== 'declined' && (
                <Link to="/driver/hospital" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
                  {t('trip.changeHospital')}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setReporting(true)}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
              >
                {t('trip.breakdown')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {reporting && (
        <Dialog title={t('trip.breakdownTitle')} body={t('trip.breakdownBody')} onDismiss={() => setReporting(false)}>
          <Button autoFocus onClick={() => setReporting(false)}>
            {t('common.back')}
          </Button>
          <Button
            variant="dangerOutline"
            onClick={() => {
              act({ kind: 'breakdown', id });
              setReporting(false);
            }}
          >
            {t('trip.breakdown')}
          </Button>
        </Dialog>
      )}
    </PhoneShell>
  );
}
