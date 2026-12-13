import { BadgeCheck, Copy, Phone, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapView, type Marker } from '../../components/MapView';
import { STATUS_DISPLAY } from '../../components/status';
import { TYPE_ICONS } from '../../components/typeIcons';
import { legPosition } from '../../domain/geo';
import { byPriority } from '../../domain/priority';
import { resolveAlert } from '../../domain/staff';
import { isBeforePickup, isEnded } from '../../domain/states';
import type { AppData, DispatcherAlert, EmergencyRequest } from '../../domain/types';
import { useNow } from '../../hooks';
import { useT, type MessageKey } from '../../i18n';
import { useApp } from '../../store/store';
import { age, ambulanceState, DISPATCHER, locationText } from './shared';
import W02Request from './W02Request';

const TONE_TEXT = { warning: 'text-warning', primary: 'text-primary-dark', success: 'text-success', emergency: 'text-emergency' };

function flags(data: AppData, request: EmergencyRequest) {
  const list: { key: MessageKey; icon: typeof Copy; tone: string }[] = [];
  const open = (kind: DispatcherAlert['kind']) =>
    data.dispatcherAlerts.some((a) => a.requestId === request.id && a.kind === kind && !a.resolved);
  const lastOffer = data.offers.filter((o) => o.requestId === request.id).at(-1);
  const warn = (key: MessageKey) => list.push({ key, icon: TriangleAlert, tone: 'text-warning' });

  if (request.verified) list.push({ key: 'flag.verified', icon: BadgeCheck, tone: 'text-success' });
  else if (request.duplicate) list.push({ key: 'flag.duplicate', icon: Copy, tone: 'text-warning' });
  if (lastOffer?.response === 'timeout' && isBeforePickup(request.status)) warn('flag.timedOut');
  for (const kind of ['no_ambulance', 'hospital_no_reply', 'hospital_declined', 'no_hospital'] as const)
    if (open(kind)) warn(`alert.${kind}`);
  return list;
}

export default function W01Command() {
  const t = useT();
  const now = useNow();
  const navigate = useNavigate();
  const { data, run } = useApp();
  const selected = Number(useParams().id) || undefined;
  const [showAll, setShowAll] = useState(false);

  const queue = data.requests.filter((r) => !isEnded(r.status)).sort(byPriority);
  const alerts = data.dispatcherAlerts.filter((a) => !a.resolved).sort((a, b) => b.at - a.at);
  const count = (test: (r: EmergencyRequest) => boolean) => queue.filter(test).length;
  const counts: [MessageKey, number][] = [
    ['cmd.waiting', count((r) => r.status === 'requested')],
    ['cmd.offered', count((r) => r.status === 'offered')],
    ['cmd.onTrip', count((r) => !['requested', 'offered'].includes(r.status))],
    ['cmd.free', data.ambulances.filter((a) => a.available && a.lockedBy === null).length],
  ];

  // One number per request, the same in the queue, map, alerts and detail panel. After pickup it moves with the ambulance.
  const markers: Marker[] = [];
  const numbered = new Map<string, number>();
  queue.forEach((r) => {
    if (isBeforePickup(r.status))
      markers.push({ id: `r${r.id}`, kind: 'pickup', position: r.location, number: r.id, label: t('detail.request', { n: r.id }) });
    else if (r.ambulanceId) numbered.set(r.ambulanceId, r.id);
  });
  for (const a of data.ambulances) {
    const request = queue.find((r) => r.ambulanceId === a.id);
    markers.push({
      id: a.id,
      kind: 'ambulance',
      position: request?.leg ? legPosition(request.leg, now) : a.position,
      number: numbered.get(a.id),
      muted: !a.available && a.lockedBy === null,
      label: `${a.vehicle}, ${t(ambulanceState(a))}, ${locationText(t, a, now).text}`,
    });
  }

  return (
    <div className="relative flex h-full flex-col gap-3 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">{t('nav.command')}</h1>
        <dl className="flex gap-2">
          {counts.map(([label, n]) => (
            <div key={label} className="flex items-center gap-2 rounded-card bg-white px-3 py-2 shadow-card">
              <dd className="text-2xl font-bold tabular-nums">{n}</dd>
              <dt className="text-sm font-semibold text-muted">{t(label)}</dt>
            </div>
          ))}
        </dl>
      </header>

      <section aria-label={t('cmd.alerts')} className="shrink-0 rounded-card bg-white shadow-card">
        {alerts.length === 0 && <p className="px-4 py-2 text-muted">{t('cmd.noAlerts')}</p>}
        <ul className={`divide-y divide-line ${showAll ? 'max-h-60 overflow-auto' : ''}`}>
          {(showAll ? alerts : alerts.slice(0, 3)).map((alert) => (
            <li key={alert.id} className="flex items-center gap-3 px-4 py-1">
              <TriangleAlert aria-hidden size={20} className="shrink-0 text-emergency" />
              <p className="min-w-0 flex-1">
                <strong>{t(`alert.${alert.kind}`)}</strong>
                <span className="text-muted">
                  {' · '}
                  {t('detail.request', { n: alert.requestId })} · {age(t, now - alert.at)}
                </span>
              </p>
              {alert.kind !== 'no_ambulance' && (
                <button
                  type="button"
                  onClick={() => run((d, ctx) => resolveAlert(d, ctx, alert.id, DISPATCHER))}
                  className="min-h-12 px-2 font-semibold text-muted underline"
                >
                  {t('cmd.handled')}
                </button>
              )}
              <Link to={`/dispatcher/request/${alert.requestId}`} className="inline-flex min-h-12 items-center px-2 font-semibold text-primary underline">
                {t('cmd.open')}
              </Link>
            </li>
          ))}
        </ul>
        {alerts.length > 3 && (
          <button type="button" onClick={() => setShowAll(!showAll)} className="min-h-12 w-full border-t border-line font-semibold text-primary">
            {showAll ? t('cmd.showLess') : t('cmd.viewAll', { n: alerts.length })}
          </button>
        )}
      </section>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className="flex min-h-64 flex-col overflow-auto rounded-card bg-white shadow-card">
          <h2 className="px-4 pt-3 pb-1 text-xl font-bold">{t('cmd.queue')}</h2>
          {queue.length === 0 ? (
            <p className="p-4 text-muted">{t('cmd.empty')}</p>
          ) : (
            <table className="w-full text-left">
              <thead className="text-sm text-muted">
                <tr>
                  {(['col.no', 'col.type', 'col.status', 'col.age', 'col.ambulance'] as const).map((c) => (
                    <th key={c} scope="col" className="px-3 py-2 font-semibold">
                      {t(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {queue.map((request) => {
                  const TypeIcon = TYPE_ICONS[request.type];
                  const { icon: StatusIcon, label, tone } = STATUS_DISPLAY[request.status];
                  const ambulance = data.ambulances.find((a) => a.id === request.ambulanceId);
                  return (
                    <tr
                      key={request.id}
                      onClick={() => navigate(`/dispatcher/request/${request.id}`)}
                      className={`cursor-pointer border-t border-line align-top hover:bg-primary/5 ${selected === request.id ? 'bg-primary/10' : ''}`}
                    >
                      <td className="px-3 py-3">
                        <Link
                          to={`/dispatcher/request/${request.id}`}
                          aria-label={t('detail.request', { n: request.id })}
                          className="grid size-8 place-items-center rounded-full bg-ink font-bold text-white"
                        >
                          {request.id}
                        </Link>
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        <span className="flex items-center gap-2">
                          <TypeIcon aria-hidden size={20} className="shrink-0" />
                          {t(`type.${request.type}`)}
                        </span>
                        {flags(data, request).map(({ key, icon: Icon, tone: flagTone }) => (
                          <span key={key} className={`mt-1 flex items-center gap-1 text-sm ${flagTone}`}>
                            <Icon aria-hidden size={14} className="shrink-0" />
                            {t(key)}
                          </span>
                        ))}
                      </td>
                      <td className={`px-3 py-3 font-semibold ${TONE_TEXT[tone]}`}>
                        <span className="flex items-center gap-2">
                          <StatusIcon aria-hidden size={20} className="shrink-0" />
                          {t(label)}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap tabular-nums">{age(t, now - request.createdAt)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{ambulance?.vehicle ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <div className="flex min-h-0 flex-col gap-3">
          <MapView className="min-h-64 flex-1 overflow-hidden rounded-card shadow-card" markers={markers} zoom={13} />
          <section className="shrink-0 rounded-card bg-white shadow-card">
            <h2 className="sr-only">{t('cmd.ambulances')}</h2>
            <ul className="divide-y divide-line">
              {data.ambulances.map((a) => {
                const location = locationText(t, a, now);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-3 py-1">
                    <span className="font-semibold whitespace-nowrap">{a.vehicle}</span>
                    <span className="text-muted">{t(a.driverKey)}</span>
                    <span className="ml-auto">{t(ambulanceState(a))}</span>
                    <span className={`w-40 text-right text-sm ${location.old ? 'font-semibold text-warning' : 'text-muted'}`}>
                      {location.text}
                    </span>
                    <a
                      href={`tel:+91${a.driverPhone}`}
                      aria-label={t('amb.call', { name: t(a.driverKey) })}
                      className="grid size-12 shrink-0 place-items-center text-primary"
                    >
                      <Phone aria-hidden size={20} />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      {selected && <W02Request key={selected} id={selected} />}
    </div>
  );
}
