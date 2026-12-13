import { BedDouble, CheckCircle2, Clock, Inbox, Settings2, Volume2, VolumeX, XCircle } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Button, buttonClass } from '../../components/Button';
import { MapView } from '../../components/MapView';
import { TYPE_ICONS } from '../../components/typeIcons';
import { config } from '../../config';
import { hospitalRespond } from '../../domain/engine';
import { legEtaMinutes, legPosition } from '../../domain/geo';
import { OLD_HOSPITAL_DATA_MS } from '../../domain/hospitals';
import { logAccess } from '../../domain/staff';
import { isEnded } from '../../domain/states';
import type { Actor, EmergencyRequest, Hospital, HospitalAlert } from '../../domain/types';
import { useNow } from '../../hooks';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';

const NITIN: Actor = { role: 'hospital', nameKey: 'name.nitin' };
const waiting = (a: HospitalAlert) => a.response === 'pending' || a.response === 'no_reply';

function AlertCard({ alert, request, hospital }: { alert: HospitalAlert; request: EmergencyRequest; hospital: Hospital }) {
  const t = useT();
  const now = useNow();
  const { data, run } = useApp();
  const ambulance = data.ambulances.find((a) => a.id === request.ambulanceId);
  const Icon = TYPE_ICONS[request.type];
  const left = Math.ceil((config.hospitalReplyMs - (now - alert.sentAt)) / 1000);
  const position = request.leg ? legPosition(request.leg, now) : hospital.location;
  const eta = request.leg ? legEtaMinutes(request.leg, now) : 0;
  const patient = request.patient;
  const details = [patient?.name, patient?.age && t('ward.age', { n: patient.age }), patient?.note].filter(Boolean);
  const isWaiting = waiting(alert);

  useEffect(() => {
    run((d, ctx) => logAccess(d, ctx, NITIN, request.id));
  }, [request.id, run]);

  const answer = (accept: boolean) => run((d, ctx) => hospitalRespond(d, ctx, alert.id, accept, NITIN));

  return (
    <article
      className={`overflow-hidden rounded-[14px] bg-white shadow-card ${
        isWaiting ? 'border-2 border-emergency' : 'border border-line'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emergency/10 text-emergency">
            <Icon aria-hidden size={22} />
          </span>
          <h3 className="truncate text-lg font-bold text-ink sm:text-xl">{t(`type.${request.type}`)}</h3>
        </div>

        {isWaiting ? (
          <span className="rounded-full bg-emergency px-3 py-1 text-xs font-semibold text-white">
            {t('ward.new')}
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold sm:text-sm ${
              alert.response === 'accepted'
                ? 'border-success/25 bg-success/10 text-success'
                : 'border-warning/25 bg-warning/10 text-warning'
            }`}
          >
            {alert.response === 'accepted' ? (
              <CheckCircle2 aria-hidden size={15} />
            ) : (
              <XCircle aria-hidden size={15} />
            )}
            <span>{t(`reply.${alert.response}`)}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3.5">
        <div className="min-w-0 space-y-1">
          <p className={`text-sm font-semibold sm:text-base ${details.length ? 'text-ink' : 'text-muted'}`}>
            {details.length ? details.join(' · ') : t('detail.noPatient')}
          </p>
          <p className="text-sm text-muted">
            {ambulance ? `${ambulance.vehicle} · ${t(ambulance.driverKey)}` : '—'}
          </p>
        </div>

        <div className="text-right">
          {eta > 0 ? (
            <>
              <span className="block text-xs font-semibold text-muted">{t('ward.eta')}</span>
              <span className="text-3xl font-bold whitespace-nowrap tabular-nums text-ink sm:text-4xl">
                {t('common.min', { n: eta })}
              </span>
            </>
          ) : (
            <span className="text-xl font-bold text-ink">{t('track.arriving')}</span>
          )}
        </div>
      </div>

      <div className="h-44 border-y border-line">
        <MapView
          className="h-full"
          markers={[
            { id: 'hospital', kind: 'hospital', position: hospital.location, label: t(hospital.nameKey) },
            { id: 'ambulance', kind: 'ambulance', position, label: t('map.ambulance') },
          ]}
          route={[position, hospital.location]}
        />
      </div>

      {isWaiting && (
        <div className="p-4">
          <p
            role="status"
            className={`mb-3 text-center text-sm font-semibold ${left > 0 ? 'text-ink' : 'text-warning'}`}
          >
            {left > 0 ? t('ward.replyIn', { n: left }) : t('ward.overdue')}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[2fr_1fr]">
            <Button size="lg" onClick={() => answer(true)}>
              {t('ward.accept')}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => answer(false)}>
              {t('ward.decline')}
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function H01Incoming() {
  const t = useT();
  const now = useNow();
  const hospital = useOutletContext<Hospital>();
  const data = useApp((s) => s.data);
  const { sound, setSound } = useUi();

  const cards = data.hospitalAlerts
    .filter((a) => a.hospitalId === hospital.id)
    .map((alert) => ({ alert, request: data.requests.find((r) => r.id === alert.requestId)! }))
    .filter(({ alert, request }) => !isEnded(request.status) && (request.hospitalId === hospital.id || alert.response === 'declined'))
    // Unanswered alerts are pinned first, newest at the top.
    .sort((a, b) => Number(waiting(b.alert)) - Number(waiting(a.alert)) || b.alert.sentAt - a.alert.sentAt);

  const updatedAgeMs = now - hospital.updatedAt;
  const stale = updatedAgeMs > OLD_HOSPITAL_DATA_MS;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(290px,1fr)]">
      {/* Main Incoming Patients workspace (~65%) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink sm:text-2xl">{t('nav.incoming')}</h2>
          <button
            type="button"
            aria-pressed={sound}
            onClick={() => setSound(!sound)}
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-white px-3.5 text-sm font-semibold text-ink hover:border-primary/50"
          >
            {sound ? <Volume2 aria-hidden size={18} className="text-primary" /> : <VolumeX aria-hidden size={18} className="text-muted" />}
            <span>{t(sound ? 'ward.soundOn' : 'ward.soundOff')}</span>
          </button>
        </div>

        {cards.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-[14px] border border-line bg-white py-16 text-center text-muted shadow-card">
            <Inbox aria-hidden size={40} />
            <p className="text-lg font-semibold text-ink">{t('ward.empty')}</p>
          </div>
        ) : (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {cards.map(({ alert, request }) => (
              <AlertCard key={alert.id} alert={alert} request={request} hospital={hospital} />
            ))}
          </div>
        )}
      </section>

      {/* Read-only Resource Availability Summary (~35%) */}
      <aside aria-labelledby="resource-summary-heading" className="flex flex-col gap-4 rounded-[14px] border border-line bg-white p-5 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="resource-summary-heading" className="text-lg font-bold text-ink">
              {t('ward.resourcesSummary')}
            </h2>
            <p className={`mt-1 inline-flex items-center gap-1.5 text-xs font-semibold ${stale ? 'text-warning' : 'text-muted'}`}>
              <Clock aria-hidden size={14} />
              <span>{t('ward.updated', { n: Math.round(updatedAgeMs / 60_000) })}</span>
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
              hospital.beds > 0
                ? 'border-success/25 bg-success/10 text-success'
                : 'border-warning/25 bg-warning/10 text-warning'
            }`}
          >
            {t(hospital.beds > 0 ? 'ward.statusAvailable' : 'ward.statusFull')}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-[12px] border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-primary-container text-primary-dark">
              <BedDouble aria-hidden size={22} />
            </span>
            <span className="text-sm font-semibold text-ink">{t('ward.beds')}</span>
          </div>
          <span className="text-3xl font-bold tabular-nums text-ink">{hospital.beds}</span>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-muted">{t('ward.facilities')}</h3>
          <ul className="flex flex-wrap gap-2">
            {hospital.facilities.map((facility) => (
              <li
                key={facility}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-primary/25 bg-primary-container/50 px-3 py-1.5 text-xs font-semibold text-primary-dark sm:text-sm"
              >
                <CheckCircle2 aria-hidden size={14} />
                <span>{t(`facility.${facility}`)}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link to="/hospital/beds" className={buttonClass('secondary')}>
          <Settings2 aria-hidden size={18} />
          <span>{t('ward.manageResources')}</span>
        </Link>
      </aside>
    </div>
  );
}
