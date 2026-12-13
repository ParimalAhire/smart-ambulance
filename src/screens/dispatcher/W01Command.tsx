import { BadgeCheck, Copy, FileText, Phone, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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

const TONE_TEXT = {
  warning: 'text-warning',
  primary: 'text-primary-dark',
  info: 'text-info',
  success: 'text-success',
  emergency: 'text-emergency',
};

type MobileView = 'queue' | 'map' | 'details';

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
  const { data, run } = useApp();
  const selected = Number(useParams().id) || undefined;
  const [showAll, setShowAll] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileView>('queue');

  const queue = data.requests.filter((r) => !isEnded(r.status)).sort(byPriority);
  const alerts = data.dispatcherAlerts.filter((a) => !a.resolved).sort((a, b) => b.at - a.at);
  const count = (test: (r: EmergencyRequest) => boolean) => queue.filter(test).length;
  const counts: [MessageKey, number, string][] = [
    ['cmd.waiting', count((r) => r.status === 'requested'), 'text-warning'],
    ['cmd.offered', count((r) => r.status === 'offered'), 'text-info'],
    ['cmd.onTrip', count((r) => !['requested', 'offered'].includes(r.status)), 'text-primary-dark'],
    ['cmd.free', data.ambulances.filter((a) => a.available && a.lockedBy === null).length, 'text-success'],
  ];

  // One number per request, the same in the queue, map, alerts and detail panel. After pickup it moves with the ambulance.
  const markers: Marker[] = [];
  const numbered = new Map<string, number>();
  queue.forEach((r) => {
    if (isBeforePickup(r.status))
      markers.push({ id: `r${r.id}`, kind: 'pickup', position: r.location, number: r.id, label: t('detail.request', { n: r.id }) });
    else if (r.ambulanceId) numbered.set(r.ambulanceId, r.id);
  });
  for (const h of data.hospitals) {
    markers.push({ id: `h_${h.id}`, kind: 'hospital', position: h.location, label: t(h.nameKey) });
  }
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
    <div className="flex h-full flex-col gap-3 p-3 sm:p-4 lg:p-5">
      {/* Compact header + single-row summary metrics */}
      <header className="flex flex-wrap items-center justify-between gap-2.5">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">{t('nav.command')}</h1>
        <dl className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {counts.map(([label, n, tone]) => (
            <div key={label} className="flex items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-1.5">
              <dd className={`text-xl font-bold tabular-nums ${tone}`}>{n}</dd>
              <dt className="text-xs font-semibold text-muted sm:text-sm">{t(label)}</dt>
            </div>
          ))}
        </dl>
      </header>

      {/* Operational alerts strip */}
      <section aria-label={t('cmd.alerts')} className="shrink-0 rounded-[12px] border border-line bg-white">
        {alerts.length === 0 ? (
          <p className="px-3.5 py-2 text-sm text-muted">{t('cmd.noAlerts')}</p>
        ) : (
          <ul className={`divide-y divide-line ${showAll ? 'max-h-48 overflow-auto' : ''}`}>
            {(showAll ? alerts : alerts.slice(0, 3)).map((alert) => (
              <li key={alert.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-1.5 text-sm">
                <TriangleAlert aria-hidden size={18} className="shrink-0 text-emergency" />
                <p className="min-w-0 flex-1">
                  <strong className="text-ink">{t(`alert.${alert.kind}`)}</strong>
                  <span className="text-muted">
                    {' · '}
                    {t('detail.request', { n: alert.requestId })} · {age(t, now - alert.at)}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  {alert.kind !== 'no_ambulance' && (
                    <button
                      type="button"
                      onClick={() => run((d, ctx) => resolveAlert(d, ctx, alert.id, DISPATCHER))}
                      className="min-h-9 rounded-[8px] px-2 text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
                    >
                      {t('cmd.handled')}
                    </button>
                  )}
                  <Link
                    to={`/dispatcher/request/${alert.requestId}`}
                    onClick={() => setMobileTab('details')}
                    className="inline-flex min-h-9 items-center rounded-[8px] px-2 text-xs font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
                  >
                    {t('cmd.open')}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {alerts.length > 3 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="min-h-10 w-full border-t border-line text-sm font-semibold text-primary hover:bg-surface"
          >
            {showAll ? t('cmd.showLess') : t('cmd.viewAll', { n: alerts.length })}
          </button>
        )}
      </section>

      {/* Mobile / Tablet view switcher (< lg) */}
      <div role="tablist" aria-label={t('nav.command')} className="grid grid-cols-3 rounded-[10px] border border-line bg-white p-1 lg:hidden">
        {(
          [
            ['queue', `${t('cmd.tabQueue')} (${queue.length})`],
            ['map', t('cmd.tabMap')],
            ['details', selected ? `${t('cmd.tabDetails')} #${selected}` : t('cmd.tabDetails')],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            role="tab"
            aria-selected={mobileTab === tabKey}
            onClick={() => setMobileTab(tabKey)}
            className={`min-h-11 rounded-[8px] px-2 text-xs font-semibold transition-colors sm:text-sm ${
              mobileTab === tabKey ? 'bg-primary text-white shadow-xs' : 'text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main operational workspace: 3 columns on desktop (28% / 42% / 30%) */}
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,28fr)_minmax(0,42fr)_minmax(0,30fr)]">
        {/* Column 1: Request Queue */}
        <section
          className={`flex min-h-64 min-w-0 w-full max-w-full flex-col rounded-[12px] border border-line bg-white ${
            mobileTab === 'queue' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-2 rounded-t-[12px] border-b border-line bg-white px-3.5 py-2.5">
            <h2 className="min-w-0 text-base font-bold text-ink">{t('cmd.queue')}</h2>
            <span className="shrink-0 rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold tabular-nums text-muted">
              {queue.length}
            </span>
          </div>
          {queue.length === 0 ? (
            <p className="p-4 text-sm text-muted">{t('cmd.empty')}</p>
          ) : (
            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
              <ul className="w-full min-w-0 divide-y divide-line">
                {queue.map((request) => {
                  const TypeIcon = TYPE_ICONS[request.type];
                  const { icon: StatusIcon, label, tone } = STATUS_DISPLAY[request.status];
                  const ambulance = data.ambulances.find((a) => a.id === request.ambulanceId);
                  const reqFlags = flags(data, request);
                  const isSelected = selected === request.id;
                  const needsAttention = request.status === 'requested';
                  return (
                    <li key={request.id} className="min-w-0">
                      <Link
                        to={`/dispatcher/request/${request.id}`}
                        onClick={() => setMobileTab('details')}
                        aria-current={isSelected ? 'true' : undefined}
                        aria-label={t('detail.request', { n: request.id })}
                        className={`box-border flex w-full max-w-full min-w-0 flex-col gap-1.5 border-l-4 px-3 py-2.5 transition-colors hover:bg-primary-container/25 ${
                          isSelected
                            ? 'border-l-primary bg-primary-container/50'
                            : needsAttention
                              ? 'border-l-warning bg-warning/5'
                              : 'border-l-transparent bg-white'
                        }`}
                      >
                        {/* Row 1: Request ID, emergency type, elapsed time */}
                        <div className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
                          <span
                            className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${
                              isSelected ? 'bg-primary' : 'bg-ink'
                            }`}
                          >
                            {request.id}
                          </span>
                          <span className="flex min-w-0 items-start gap-1.5 pt-0.5 text-sm leading-snug font-semibold whitespace-normal break-words text-ink">
                            <TypeIcon aria-hidden size={16} className="mt-0.5 shrink-0" />
                            <span className="min-w-0">{t(`type.${request.type}`)}</span>
                          </span>
                          <span className="shrink-0 pt-0.5 text-xs font-medium whitespace-nowrap tabular-nums text-muted">
                            {age(t, now - request.createdAt)}
                          </span>
                        </div>

                        {/* Row 2: Current status with icon */}
                        <div className={`flex min-w-0 items-start gap-1.5 pl-9 text-xs leading-snug font-semibold sm:text-sm ${TONE_TEXT[tone]}`}>
                          <StatusIcon aria-hidden size={15} className="mt-0.5 shrink-0" />
                          <span className="min-w-0 whitespace-normal break-words">{t(label)}</span>
                        </div>

                        {/* Row 3: Assigned ambulance information */}
                        <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 pl-9 text-xs leading-snug text-muted">
                          <span className="shrink-0 font-semibold">{t('col.ambulance')}:</span>
                          <span className="min-w-0 font-medium whitespace-normal [overflow-wrap:anywhere] text-ink">
                            {ambulance?.vehicle ?? '—'}
                          </span>
                        </div>

                        {/* Additional row: Warning or exception flags when applicable */}
                        {reqFlags.length > 0 && (
                          <div className="flex min-w-0 flex-col gap-1 pl-9">
                            {reqFlags.map(({ key, icon: Icon, tone: flagTone }) => (
                              <span
                                key={key}
                                className={`flex min-w-0 items-start gap-1.5 text-xs leading-snug font-medium whitespace-normal break-words ${flagTone}`}
                              >
                                <Icon aria-hidden size={14} className="mt-0.5 shrink-0" />
                                <span className="min-w-0">{t(key)}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* Column 2: Live Map + Legend + Ambulances */}
        <div
          className={`flex min-h-0 flex-col gap-3 ${
            mobileTab === 'map' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex min-h-72 flex-1 flex-col overflow-hidden rounded-[12px] border border-line bg-white shadow-card">
            <MapView className="min-h-64 flex-1" markers={markers} zoom={13} />
            <div aria-label={t('cmd.mapLegend')} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-full bg-info" />
                {t('map.ambulance')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-full bg-emergency" />
                {t('map.pickup')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-full bg-success" />
                {t('map.hospital')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-full bg-neutral" />
                {t('amb.unavailable')}
              </span>
            </div>
          </div>

          <section className="shrink-0 rounded-[12px] border border-line bg-white">
            <h2 className="sr-only">{t('cmd.ambulances')}</h2>
            <ul className="divide-y divide-line">
              {data.ambulances.map((a) => {
                const location = locationText(t, a, now);
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3 py-1.5 text-sm">
                    <span className="font-semibold whitespace-nowrap text-ink">{a.vehicle}</span>
                    <span className="text-muted">{t(a.driverKey)}</span>
                    <span className="ml-auto text-xs font-semibold text-ink">{t(ambulanceState(a))}</span>
                    <span className={`text-xs ${location.old ? 'font-semibold text-warning' : 'text-muted'}`}>
                      {location.text}
                    </span>
                    <a
                      href={`tel:+91${a.driverPhone}`}
                      aria-label={t('amb.call', { name: t(a.driverKey) })}
                      className="grid size-10 shrink-0 place-items-center rounded-[8px] text-primary hover:bg-primary-container/50"
                    >
                      <Phone aria-hidden size={18} />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Column 3: Persistent Request Details panel */}
        <div
          className={`min-h-0 flex-col ${
            mobileTab === 'details' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {selected ? (
            <W02Request key={selected} id={selected} />
          ) : (
            <aside className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[12px] border border-line bg-white p-6 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-surface text-muted">
                <FileText aria-hidden size={24} />
              </span>
              <p className="max-w-xs text-sm text-muted">{t('cmd.selectPrompt')}</p>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
