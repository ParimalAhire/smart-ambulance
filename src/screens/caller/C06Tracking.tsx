import { Clock, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button, buttonClass } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { MapView, type Marker } from '../../components/MapView';
import { PhoneShell } from '../../components/PhoneShell';
import { locationFreshness, stepIndex } from '../../components/status';
import { StatusBadge } from '../../components/StatusBadge';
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
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          {request && <StatusBadge status={request.status} />}
          <p className="text-xl font-semibold text-ink">{t(outcome ?? 'track.empty')}</p>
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
  const freshness = assigned ? locationFreshness(t, assigned, now) : null;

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

  const statusAndEta = (
    <div className="flex flex-col items-center gap-2 text-center">
      <StatusBadge status={request.status} />
      {request.status === 'reached_patient' ? (
        <p className="text-2xl font-bold text-ink">{t('track.arrived')}</p>
      ) : eta !== null ? (
        <p>
          {eta > 0 ? (
            <>
              <span className="block text-sm text-muted">{t(toHospital ? 'track.etaHospital' : 'track.eta')}</span>
              <span className="text-4xl font-bold tabular-nums text-ink sm:text-[42px]">{t('common.min', { n: eta })}</span>
            </>
          ) : (
            <span className="text-2xl font-bold text-ink">{t('track.arriving')}</span>
          )}
        </p>
      ) : null}
      {toHospital && <p className="text-base font-semibold text-ink sm:text-lg">{t(hospital.nameKey)}</p>}
    </div>
  );

  return (
    <PhoneShell title={t('track.title')} nav="caller">
      <div className="flex flex-1 flex-col gap-3 p-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-6 md:p-6">
        <div className="flex flex-col gap-3 md:order-2">
          <div className="rounded-[14px] border border-line bg-white px-4 py-3 shadow-card md:hidden">{statusAndEta}</div>

          <div className="relative h-48 shrink-0 overflow-hidden rounded-[14px] border border-line bg-white shadow-card short:h-40 md:h-full md:min-h-[440px]">
            <MapView className="h-full" topInset={76} markers={markers} route={position ? [position, destination] : undefined} />
            {assigned && notice && notice.id > seenNotice && (
              <div
                role="status"
                className={`absolute inset-x-2 top-2 z-[600] flex items-center gap-2 rounded-[12px] border border-line border-l-4 bg-white py-1.5 pr-1.5 pl-3 shadow-card ${
                  notice.kind === 'changed' ? 'border-l-warning' : 'border-l-primary'
                }`}
              >
                <p className="min-w-0 flex-1 text-sm leading-snug font-semibold text-ink">
                  {t(notice.kind === 'changed' ? 'track.changed' : 'track.accepted')}
                </p>
                <button
                  type="button"
                  aria-label={t(notice.kind === 'changed' ? 'track.viewEta' : 'common.ok')}
                  onClick={() => setSeenNotice(notice.id)}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-surface"
                >
                  <X aria-hidden size={18} />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 md:order-1 md:rounded-[14px] md:border md:border-line md:bg-white md:p-5 md:shadow-card">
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

          <div className="hidden rounded-[12px] border border-line bg-surface p-4 md:block">{statusAndEta}</div>

          {assigned && (
            <div className="flex flex-col gap-3 rounded-[14px] border border-line bg-white p-3.5 shadow-card md:bg-surface md:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div>
                  <span className="block text-xs font-semibold text-muted">{t('track.vehicle')}</span>
                  <span className="text-lg font-bold whitespace-nowrap text-ink">{assigned.vehicle}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-muted">{t('track.driver')}</span>
                  <span className="text-lg font-semibold text-ink">{t(assigned.driverKey)}</span>
                </div>
              </div>
              {freshness && (
                <p className={`flex items-center gap-1.5 text-sm ${freshness.old ? 'font-semibold text-warning' : 'text-muted'}`}>
                  <Clock aria-hidden size={15} className="shrink-0" />
                  <span>{freshness.text}</span>
                </p>
              )}
              <CallButton phone={assigned.driverPhone} label={t('track.callDriver')} variant="primary" />
            </div>
          )}

          <div className="rounded-[14px] border border-line bg-white p-3.5 shadow-card md:bg-surface md:shadow-none">
            <StatusStepper current={stepIndex(request.status)} />
          </div>

          <div className="mt-auto flex flex-col gap-2 pt-1">
            {!assigned && <CallButton />}
            {assigned && <CallButton variant="secondary" />}
            {isBeforePickup(request.status) && (
              <Button variant="dangerOutline" onClick={() => setConfirming(true)}>
                {t('track.cancel')}
              </Button>
            )}
          </div>
        </div>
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
