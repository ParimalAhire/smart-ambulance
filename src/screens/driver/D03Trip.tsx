import { CircleCheck, CirclePause, Hospital, MapPin, Navigation, Radio } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button, buttonClass } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { Dialog } from '../../components/Dialog';
import { MapView, type Marker } from '../../components/MapView';
import { PhoneShell } from '../../components/PhoneShell';
import { StatusBadge } from '../../components/StatusBadge';
import { stepIndex } from '../../components/status';
import { StatusStepper } from '../../components/StatusStepper';
import { distanceM, legPosition } from '../../domain/geo';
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
    return (
      <PhoneShell
        title={t('trip.title')}
        nav="driver"
        footer={
          <Link to="/driver/availability" className={buttonClass(ambulance.available ? 'secondary' : 'primary', 'lg')}>
            {t('driver.goAvailability')}
          </Link>
        }
      >
        <div className="flex flex-1 flex-col gap-3 p-4">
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
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Icon aria-hidden size={56} className={ambulance.available ? 'text-primary' : 'text-muted'} />
            <p className="text-2xl font-bold">{t(ambulance.available ? 'driver.waiting' : 'driver.unavailable')}</p>
            <p className="text-muted">{t(ambulance.available ? 'driver.waitingHint' : 'driver.availableOff')}</p>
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

  return (
    <PhoneShell
      title={t('trip.title')}
      nav="driver"
      footer={
        step && (
          <Button size="lg" onClick={step.run}>
            {t(step.label)}
          </Button>
        )
      }
    >
      <MapView className="h-[34%] min-h-40 shrink-0 short:h-28 short:min-h-28" markers={markers} route={[position, destination]} />
      <div className="flex flex-col gap-3 bg-white px-4 py-3 short:gap-2 short:py-2">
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
        <div className="self-center">
          <StatusBadge status={status} />
        </div>

        <div className="flex items-center gap-3 rounded-card bg-surface p-3">
          <Place aria-hidden size={28} className={toHospital ? 'text-success' : 'text-emergency'} />
          <p className="min-w-0 flex-1">
            <span className="block text-xl font-bold">{t(toHospital ? hospital.nameKey : 'map.pickup')}</span>
            <span className="text-muted">
              {t('unit.km', { n: km })} · {t(`type.${request.type}`)}
            </span>
          </p>
          <a
            href={`https://www.openstreetmap.org/directions?route=${position.lat},${position.lng};${destination.lat},${destination.lng}`}
            target="_blank"
            rel="noreferrer"
            aria-label={t('trip.directions')}
            title={t('trip.directions')}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white"
          >
            <Navigation aria-hidden size={22} />
          </a>
        </div>
        {toHospital && reply && (
          <p className={`text-center font-semibold ${reply === 'accepted' ? 'text-success' : 'text-warning'}`}>
            {t(`reply.${reply}`)}
          </p>
        )}

        <CallButton phone={request.callerPhone} label={t('trip.callCaller')} />
        {atPatient && (
          <Link to="/driver/patient" className={buttonClass('secondary')}>
            {t('trip.patientDetails')}
          </Link>
        )}
        <StatusStepper current={stepIndex(status)} />
        <div className="flex justify-center gap-2">
          {toHospital && reply !== 'declined' && (
            <Link to="/driver/hospital" className={buttonClass('link')}>
              {t('trip.changeHospital')}
            </Link>
          )}
          <Button variant="link" className="text-muted" onClick={() => setReporting(true)}>
            {t('trip.breakdown')}
          </Button>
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
