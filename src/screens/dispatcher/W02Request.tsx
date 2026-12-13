import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { StatusBadge } from '../../components/StatusBadge';
import { assignAmbulance, closeRequest, confirmHospital, markUnfulfilled, verifyRequest } from '../../domain/engine';
import { travelSeconds } from '../../domain/geo';
import { suggestHospitals } from '../../domain/hospitals';
import { PRIORITY } from '../../domain/priority';
import { logAccess } from '../../domain/staff';
import { canTransition, isBeforePickup, isEnded } from '../../domain/states';
import { useNow } from '../../hooks';
import { formatPhone, useT } from '../../i18n';
import { useApp, type Action } from '../../store/store';
import { age, DISPATCHER, locationText } from './shared';

type Pending = { title: string; action: (reason: string) => Action };

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line px-4 py-3">
    <h3 className="mb-1.5 text-sm font-bold text-ink">{title}</h3>
    {children}
  </section>
);

const outlineBtn =
  'min-h-10 rounded-[10px] border border-primary bg-white px-3 text-sm font-semibold text-primary hover:bg-primary-container/35';
const dangerOutlineBtn =
  'min-h-10 rounded-[10px] border border-emergency/60 bg-white px-3 text-sm font-semibold text-emergency hover:bg-emergency/5';

/** Persistent right-hand request details panel. Every override asks for a reason, which is logged. */
export default function W02Request({ id }: { id: number }) {
  const t = useT();
  const now = useNow();
  const { data, run } = useApp();
  const [pending, setPending] = useState<Pending | null>(null);
  const [reason, setReason] = useState('');
  const request = data.requests.find((r) => r.id === id);
  const hasPatient = !!request?.patient;

  useEffect(() => {
    if (hasPatient) run((d, ctx) => logAccess(d, ctx, DISPATCHER, id));
  }, [hasPatient, id, run]);

  if (!request) return null;

  const ambulance = data.ambulances.find((a) => a.id === request.ambulanceId);
  const free = data.ambulances
    .filter((a) => a.available && a.lockedBy === null)
    .sort((a, b) => travelSeconds(a.position, request.location) - travelSeconds(b.position, request.location));
  const hospital = data.hospitals.find((h) => h.id === request.hospitalId);
  const reply = data.hospitalAlerts.filter((a) => a.requestId === id).at(-1)?.response;
  const suitable = suggestHospitals(data.hospitals, request).map((h) => h.id);
  const canMoveHospital = request.status === 'picked_up' || request.status === 'going_to_hospital';
  const open = !isEnded(request.status);
  const messages = data.notifications.filter((n) => n.requestId === id);
  const timeline = data.audit.filter((e) => e.requestId === id);

  function ask(title: string, action: Pending['action']) {
    setReason('');
    setPending({ title, action });
  }

  function confirm(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) return;
    run(pending!.action(reason.trim()));
    setPending(null);
  }

  return (
    <aside
      aria-label={t('detail.request', { n: id })}
      className="flex min-h-0 flex-1 flex-col overflow-auto rounded-[12px] border border-line bg-white"
    >
      <header className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-line bg-white px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-ink">
            {t('detail.request', { n: id })} · {t(`type.${request.type}`)}
          </h2>
          <p className="text-xs font-semibold text-muted">
            {t('detail.priority', { n: PRIORITY[request.type] })} · {age(t, now - request.createdAt)}
          </p>
        </div>
        <Link
          to="/dispatcher"
          aria-label={t('detail.close')}
          className="grid size-10 shrink-0 place-items-center rounded-[8px] text-muted hover:bg-surface hover:text-ink"
        >
          <X aria-hidden size={20} />
        </Link>
      </header>

      <div className="flex flex-col gap-2.5 px-4 py-3 text-sm">
        <div>
          <StatusBadge status={request.status} />
        </div>
        <p>
          <span className="text-muted">{t('detail.caller')}: </span>
          <a href={`tel:+91${request.callerPhone}`} className="font-semibold text-primary underline underline-offset-2">
            {formatPhone(request.callerPhone)}
          </a>
        </p>
        <p className="text-xs text-muted">
          {t(request.enteredBy === 'caller' ? 'detail.enteredCaller' : 'detail.enteredDispatcher')}
        </p>
        {request.duplicate && !request.verified && <p className="font-semibold text-warning">{t('flag.duplicate')}</p>}
        {request.closeReason && (
          <p className="rounded-[8px] bg-surface px-2.5 py-1.5 text-ink">
            <span className="font-semibold">{t('reason.label')}: </span>
            {request.closeReason}
          </p>
        )}
        {open && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!request.verified && (
              <button type="button" className={outlineBtn} onClick={() => run((d, ctx) => verifyRequest(d, ctx, id, DISPATCHER))}>
                {t('detail.verify')}
              </button>
            )}
            {isBeforePickup(request.status) && (
              <button
                type="button"
                className={dangerOutlineBtn}
                onClick={() => ask(t('detail.closeRequest'), (why) => (d, ctx) => closeRequest(d, ctx, id, why, DISPATCHER))}
              >
                {t('detail.closeRequest')}
              </button>
            )}
            {canTransition(request.status, 'unfulfilled') && (
              <button
                type="button"
                className={dangerOutlineBtn}
                onClick={() => ask(t('detail.unfulfilled'), (why) => (d, ctx) => markUnfulfilled(d, ctx, id, why, DISPATCHER))}
              >
                {t('detail.unfulfilled')}
              </button>
            )}
          </div>
        )}
      </div>

      <Section title={t('detail.ambulance')}>
        {ambulance ? (
          <p className="text-sm">
            <strong className="text-ink">{ambulance.vehicle}</strong> · {t(ambulance.driverKey)} ·{' '}
            <span className={locationText(t, ambulance, now).old ? 'font-semibold text-warning' : 'text-muted'}>
              {locationText(t, ambulance, now).text}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted">{t('detail.noAmbulance')}</p>
        )}
        {open && isBeforePickup(request.status) && (
          <ul className="mt-2.5 flex flex-col gap-2">
            {free.length === 0 && <li className="text-sm text-muted">{t('detail.noFree')}</li>}
            {free.map((a, i) => {
              const location = locationText(t, a, now);
              const label = t(ambulance ? 'detail.reassign' : 'detail.assign');
              return (
                <li key={a.id} className="flex items-center gap-2.5 rounded-[10px] border border-line bg-surface p-2.5">
                  <p className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">
                      {a.vehicle} · {t(a.driverKey)}
                    </span>
                    <span className={`text-xs ${location.old ? 'font-semibold text-warning' : 'text-muted'}`}>
                      {t('common.min', { n: Math.ceil(travelSeconds(a.position, request.location) / 60) })} · {location.text}
                    </span>
                  </p>
                  <button
                    type="button"
                    className={
                      i === 0 && !ambulance
                        ? 'min-h-10 rounded-[10px] bg-primary px-3.5 text-sm font-semibold text-white hover:bg-primary-dark'
                        : outlineBtn
                    }
                    onClick={() =>
                      ask(`${label}: ${a.vehicle}`, (why) => (d, ctx) => assignAmbulance(d, ctx, id, a.id, why, DISPATCHER))
                    }
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section title={t('detail.hospital')}>
        {hospital ? (
          <p className="text-sm">
            <strong className="text-ink">{t(hospital.nameKey)}</strong>
            {reply && <span className={reply === 'accepted' ? 'text-success' : 'text-warning'}> · {t(`reply.${reply}`)}</span>}
          </p>
        ) : (
          <p className="text-sm text-muted">{t('detail.noHospital')}</p>
        )}
        {canMoveHospital && (
          <ul className="mt-2.5 flex flex-col gap-2">
            {data.hospitals
              .filter((h) => h.id !== request.hospitalId)
              .map((h) => (
                <li key={h.id} className="flex items-center gap-2.5 rounded-[10px] border border-line bg-surface p-2.5">
                  <p className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{t(h.nameKey)}</span>
                    <span className="text-xs text-muted">
                      {t('hosp.beds', { n: h.beds })} · {t('hosp.updated', { n: Math.round((now - h.updatedAt) / 60_000) })}
                    </span>
                    {!suitable.includes(h.id) && <span className="block text-xs font-semibold text-warning">{t('detail.lacks')}</span>}
                  </p>
                  <button
                    type="button"
                    className={outlineBtn}
                    onClick={() =>
                      ask(`${t('detail.changeHospital')}: ${t(h.nameKey)}`, (why) => (d, ctx) =>
                        confirmHospital(d, ctx, id, h.id, DISPATCHER, why),
                      )
                    }
                  >
                    {t('detail.useHospital')}
                  </button>
                </li>
              ))}
          </ul>
        )}
      </Section>

      <Section title={t('detail.patient')}>
        {request.patient ? (
          <p className="text-sm text-ink">
            {[request.patient.name, request.patient.age && t('ward.age', { n: request.patient.age }), request.patient.note]
              .filter(Boolean)
              .join(' · ')}
          </p>
        ) : (
          <p className="text-sm text-muted">{t('detail.noPatient')}</p>
        )}
      </Section>

      {messages.length > 0 && (
        <Section title={t('detail.messages')}>
          <ul className="space-y-1 text-xs">
            {messages.map((m) => (
              <li key={m.id} className="flex justify-between gap-3">
                <span className="text-ink">{t(`msg.${m.kind}`)}</span>
                <span className={m.status === 'failed' ? 'font-semibold text-emergency' : 'text-muted'}>
                  {m.status === 'failed' ? t('msg.failed', { n: m.attempts.length }) : t('msg.delivered')}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t('detail.timeline')}>
        <ol className="space-y-1.5 text-xs">
          {timeline.map((entry) => (
            <li key={entry.id} className="border-l-2 border-line py-0.5 pl-3">
              <span className="font-semibold text-ink">{t(`log.${entry.action}`)}</span>
              <span className="text-muted">
                {' · '}
                {t(entry.actor.nameKey ?? `role.${entry.actor.role}`)} · {age(t, now - entry.at)}
              </span>
              {entry.reason && <span className="mt-0.5 block text-ink">{entry.reason}</span>}
            </li>
          ))}
        </ol>
      </Section>

      {pending && (
        <Dialog title={pending.title} body={t('reason.hint')} onDismiss={() => setPending(null)}>
          <form onSubmit={confirm} className="flex flex-col gap-3">
            <Field label={t('reason.label')} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button type="submit" disabled={!reason.trim()}>
              {t('reason.confirm')}
            </Button>
            <Button variant="secondary" onClick={() => setPending(null)}>
              {t('common.back')}
            </Button>
          </form>
        </Dialog>
      )}
    </aside>
  );
}
