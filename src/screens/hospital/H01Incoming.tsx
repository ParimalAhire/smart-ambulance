import { Inbox, Volume2, VolumeX } from 'lucide-react';
import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Button } from '../../components/Button';
import { MapView } from '../../components/MapView';
import { TYPE_ICONS } from '../../components/typeIcons';
import { config } from '../../config';
import { hospitalRespond } from '../../domain/engine';
import { legEtaMinutes, legPosition } from '../../domain/geo';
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

  useEffect(() => {
    run((d, ctx) => logAccess(d, ctx, NITIN, request.id));
  }, [request.id, run]);

  const answer = (accept: boolean) => run((d, ctx) => hospitalRespond(d, ctx, alert.id, accept, NITIN));

  return (
    <article
      className={`overflow-hidden rounded-card border-2 bg-white shadow-card ${waiting(alert) ? 'border-emergency' : 'border-transparent'}`}
    >
      <div className="flex items-center gap-3 px-4 pt-4">
        <Icon aria-hidden size={32} className="shrink-0 text-emergency" />
        <h2 className="min-w-0 flex-1 text-2xl font-bold">{t(`type.${request.type}`)}</h2>
        {waiting(alert) && <span className="rounded-full bg-emergency px-3 py-1 font-semibold text-white">{t('ward.new')}</span>}
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-3 px-4 py-3">
        <div>
          <p className="font-semibold">{details.length ? details.join(' · ') : t('detail.noPatient')}</p>
          <p className="text-muted">{ambulance && `${ambulance.vehicle} · ${t(ambulance.driverKey)}`}</p>
        </div>
        <p className="text-right">
          {eta > 0 ? (
            <>
              <span className="block text-muted">{t('ward.eta')}</span>
              <span className="text-3xl font-bold whitespace-nowrap tabular-nums">{t('common.min', { n: eta })}</span>
            </>
          ) : (
            <span className="text-2xl font-bold">{t('track.arriving')}</span>
          )}
        </p>
      </div>
      <MapView
        className="h-40"
        markers={[
          { id: 'hospital', kind: 'hospital', position: hospital.location, label: t(hospital.nameKey) },
          { id: 'ambulance', kind: 'ambulance', position, label: t('map.ambulance') },
        ]}
        route={[position, hospital.location]}
      />
      <div className="p-4">
        {waiting(alert) ? (
          <>
            <p role="status" className={`mb-2 text-center font-semibold ${left > 0 ? 'text-ink' : 'text-warning'}`}>
              {left > 0 ? t('ward.replyIn', { n: left }) : t('ward.overdue')}
            </p>
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <Button size="lg" onClick={() => answer(true)}>
                {t('ward.accept')}
              </Button>
              <Button size="lg" variant="secondary" onClick={() => answer(false)}>
                {t('ward.decline')}
              </Button>
            </div>
          </>
        ) : (
          <p className={`text-center text-xl font-semibold ${alert.response === 'accepted' ? 'text-success' : 'text-warning'}`}>
            {t(`reply.${alert.response}`)}
          </p>
        )}
      </div>
    </article>
  );
}

export default function H01Incoming() {
  const t = useT();
  const hospital = useOutletContext<Hospital>();
  const data = useApp((s) => s.data);
  const { sound, setSound } = useUi();

  const cards = data.hospitalAlerts
    .filter((a) => a.hospitalId === hospital.id)
    .map((alert) => ({ alert, request: data.requests.find((r) => r.id === alert.requestId)! }))
    .filter(({ alert, request }) => !isEnded(request.status) && (request.hospitalId === hospital.id || alert.response === 'declined'))
    // Unanswered alerts are pinned first, newest at the top.
    .sort((a, b) => Number(waiting(b.alert)) - Number(waiting(a.alert)) || b.alert.sentAt - a.alert.sentAt);

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        aria-pressed={sound}
        onClick={() => setSound(!sound)}
        className="flex min-h-12 items-center gap-2 self-end rounded-card border-2 border-line bg-white px-4 font-semibold"
      >
        {sound ? <Volume2 aria-hidden size={20} /> : <VolumeX aria-hidden size={20} />}
        {t(sound ? 'ward.soundOn' : 'ward.soundOff')}
      </button>
      {cards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-muted">
          <Inbox aria-hidden size={48} />
          <p className="text-xl font-semibold">{t('ward.empty')}</p>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {cards.map(({ alert, request }) => (
            <AlertCard key={alert.id} alert={alert} request={request} hospital={hospital} />
          ))}
        </div>
      )}
    </div>
  );
}
