import { X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button, buttonClass } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { MapView, type Marker } from '../../components/MapView';
import { PhoneShell } from '../../components/PhoneShell';
import { StatusBadge } from '../../components/StatusBadge';
import { stepIndex } from '../../components/status';
import { StatusStepper } from '../../components/StatusStepper';
import { cancelRequest, findAmbulance } from '../../domain/engine';
import { legEtaMinutes, legPosition, travelSeconds } from '../../domain/geo';
import { isBeforePickup, isEnded } from '../../domain/states';
import type { AppData, EmergencyRequest } from '../../domain/types';
import { useNow, useOnline } from '../../hooks';
import { useT, type MessageKey } from '../../i18n';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';
import C07CancelDialog from './C07CancelDialog';
import { useCaller } from './useCaller';

const OUTCOME: Partial<Record<EmergencyRequest['status'], MessageKey>> = {
  closed: 'track.done',
  cancelled: 'track.cancelled',
  patient_not_found: 'track.notFound',
  unfulfilled: 'track.unfulfilled',
};

/** The newest active request of this caller, otherwise the newest one. */
function currentRequest(data: AppData, phone: string) {
  const mine = data.requests.filter((r) => r.callerPhone === phone);
  return mine.filter((r) => !isEnded(r.status)).at(-1) ?? mine.at(-1);
}

export default function C06Tracking() {
  const t = useT();
  const now = useNow();
  const online = useOnline();
  const caller = useCaller()!;
  const { data, run } = useApp();
  const { seenNotice, setSeenNotice } = useUi();
  const [confirming, setConfirming] = useState(false);
  const request = currentRequest(data, caller.phone);

  if (!request || isEnded(request.status)) {
    const outcome = request && OUTCOME[request.status];
    const failed = request?.status === 'unfulfilled';
    return (
      <PhoneShell
        title={t('track.title')}
        nav="caller"
        footer={
          <>
            {failed && <CallButton variant="danger" size="lg" />}
            <Link to="/caller" className={buttonClass(failed ? 'secondary' : 'primary', 'lg')}>
              {t(request ? 'track.newRequest' : 'track.goHome')}
            </Link>
          </>
        }
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          {request && <StatusBadge status={request.status} />}
          <p className="text-xl font-semibold">{t(outcome ?? 'track.empty')}</p>
        </div>
      </PhoneShell>
    );
  }

  const ambulance = findAmbulance(data, request.ambulanceId);
  const hospital = data.hospitals.find((h) => h.id === request.hospitalId);
  // Ambulance details are shown only once a driver has accepted.
  const assigned = ambulance && !['requested', 'offered'].includes(request.status) ? ambulance : undefined;
  const position = assigned && (request.leg ? legPosition(request.leg, now) : assigned.position);
  const toHospital = request.status === 'going_to_hospital' && !!hospital;

  let eta: number | null = null;
  if (request.leg) eta = legEtaMinutes(request.leg, now);
  else if (request.status === 'accepted' && position) eta = Math.ceil(travelSeconds(position, request.location) / 60);

  const destination = toHospital ? hospital.location : request.location;
  const markers: Marker[] = [
    toHospital
      ? { id: 'hospital', kind: 'hospital', position: hospital.location, label: t(hospital.nameKey) }
      : { id: 'pickup', kind: 'pickup', position: request.location, label: t('track.you') },
  ];
  if (position) markers.push({ id: 'ambulance', kind: 'ambulance', position, label: t('map.ambulance') });

  // Messages sent to the caller when an ambulance accepts or is changed.
  const notice = data.notifications
    .filter((n) => n.requestId === request.id && (n.kind === 'accepted' || n.kind === 'changed'))
    .at(-1);
  const alerted = (kind: string) =>
    data.dispatcherAlerts.some((a) => a.requestId === request.id && a.kind === kind && !a.resolved);
  const busy = alerted('no_ambulance');

  return (
    <PhoneShell title={t('track.title')} nav="caller">
      <div className="relative h-[34%] min-h-44 shrink-0 short:h-36 short:min-h-36">
        <MapView className="h-full" topInset={84} markers={markers} route={position ? [position, destination] : undefined} />
        {/* The notification sits over the map, so the sheet keeps its place. */}
        {assigned && notice && notice.id > seenNotice && (
          <div
            role="status"
            className={`absolute inset-x-2 top-2 z-[600] flex items-center gap-2 rounded-card border-l-4 bg-white py-1 pr-1 pl-3 shadow-card ${
              notice.kind === 'changed' ? 'border-warning' : 'border-primary'
            }`}
          >
            <p className="min-w-0 flex-1 py-1 leading-snug font-semibold">
              {t(notice.kind === 'changed' ? 'track.changed' : 'track.accepted')}
            </p>
            <button
              type="button"
              aria-label={t(notice.kind === 'changed' ? 'track.viewEta' : 'common.ok')}
              onClick={() => setSeenNotice(notice.id)}
              className="grid size-12 shrink-0 place-items-center rounded-full text-muted"
            >
              <X aria-hidden />
            </button>
          </div>
        )}
      </div>

      <div className="relative flex flex-1 flex-col gap-3 rounded-t-2xl bg-white px-4 py-3 shadow-card short:gap-2 short:py-2">
        {!online && (
          <Banner tone="offline" action={<CallButton />}>
            {t('offline.message')}
          </Banner>
        )}
        {alerted('cancel_after_pickup') && (
          <Banner tone="error" action={<CallButton />}>
            {t('track.cancelRefused')}
          </Banner>
        )}
        {busy && (
          <Banner tone="warning" action={<CallButton />}>
            {t('track.busy')}
          </Banner>
        )}
        {!busy && request.ambulanceChanged && !assigned && <Banner tone="warning">{t('track.changedFinding')}</Banner>}
        <div className="self-center">
          <StatusBadge status={request.status} />
        </div>

        {request.status === 'reached_patient' ? (
          <p className="text-center text-2xl font-bold">{t('track.arrived')}</p>
        ) : eta !== null ? (
          <p className="text-center short:flex short:items-baseline short:justify-center short:gap-2">
            {eta > 0 ? (
              <>
                <span className="block text-muted">{t(toHospital ? 'track.etaHospital' : 'track.eta')}</span>
                <span className="text-4xl font-bold tabular-nums">{t('common.min', { n: eta })}</span>
              </>
            ) : (
              <span className="text-2xl font-bold">{t('track.arriving')}</span>
            )}
          </p>
        ) : null}

        {toHospital && <p className="text-center text-xl font-semibold">{t(hospital.nameKey)}</p>}

        {assigned && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-card bg-surface px-3 py-2 short:py-0.5">
              <p>
                <span className="block text-sm text-muted">{t('track.vehicle')}</span>
                <span className="text-xl font-bold whitespace-nowrap">{assigned.vehicle}</span>
              </p>
              <p>
                <span className="block text-sm text-muted">{t('track.driver')}</span>
                <span className="text-xl font-semibold">{t(assigned.driverKey)}</span>
              </p>
            </div>
            <CallButton phone={assigned.driverPhone} label={t('track.callDriver')} variant="primary" />
          </>
        )}

        <StatusStepper current={stepIndex(request.status)} />

        {isBeforePickup(request.status) && (
          <Button variant="dangerOutline" className="mt-auto shrink-0" onClick={() => setConfirming(true)}>
            {t('track.cancel')}
          </Button>
        )}
      </div>

      {confirming && (
        <C07CancelDialog
          onKeep={() => setConfirming(false)}
          onConfirm={() => {
            run((d, ctx) => cancelRequest(d, ctx, request.id, { role: 'caller' }));
            setConfirming(false);
          }}
        />
      )}
    </PhoneShell>
  );
}
