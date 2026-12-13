import { Clock, Hospital, Link2Off } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { AmbulanceMark } from '../../components/AmbulanceMark';
import { LanguageSelect } from '../../components/LanguageSelect';
import { MapView } from '../../components/MapView';
import { locationFreshness } from '../../components/status';
import { StatusStepper } from '../../components/StatusStepper';
import { familyView } from '../../domain/family';
import { useNow } from '../../hooks';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';

/** No sign-in and no navigation: location, ETA and destination only. */
export default function F01Tracking() {
  const t = useT();
  const now = useNow();
  const { token = '' } = useParams();
  const data = useApp((s) => s.data);
  const view = familyView(data, token, now);
  const request = data.requests.find((r) => r.token === token);
  const ambulance = request?.ambulanceId ? data.ambulances.find((a) => a.id === request.ambulanceId) : undefined;
  const freshness = ambulance ? locationFreshness(t, ambulance, now) : null;

  return (
    <div className="app-shell app-shell-locked bg-surface">
      <header className="shrink-0 border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2.5 px-4 py-2.5 sm:px-6">
          <AmbulanceMark size={38} />
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-ink sm:text-xl">{t('family.title')}</h1>
          <LanguageSelect />
        </div>
      </header>

      {view ? (
        <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 overflow-y-auto p-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-6 md:overflow-visible md:p-6">
          <div className="h-56 shrink-0 overflow-hidden rounded-[14px] border border-line bg-white shadow-card md:order-2 md:h-full md:min-h-[440px]">
            <MapView
              className="h-full"
              markers={[
                { id: 'hospital', kind: 'hospital', position: view.destination, label: t(view.hospitalNameKey) },
                { id: 'ambulance', kind: 'ambulance', position: view.ambulance, label: t('map.ambulance') },
              ]}
              route={[view.ambulance, view.destination]}
            />
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-[14px] border border-line bg-white p-4 shadow-card md:order-1 md:p-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <p role="status" className="rounded-full border border-info/25 bg-info/10 px-3.5 py-1.5 text-sm font-semibold text-info sm:text-base">
                {t('family.heading')}
              </p>
              <p>
                {view.etaMinutes > 0 ? (
                  <>
                    <span className="block text-sm text-muted">{t('family.eta')}</span>
                    <span className="text-4xl font-bold tabular-nums text-ink sm:text-[42px]">{t('common.min', { n: view.etaMinutes })}</span>
                  </>
                ) : (
                  <span className="text-2xl font-bold text-ink">{t('track.arriving')}</span>
                )}
              </p>
              {freshness && (
                <p className={`flex items-center gap-1.5 text-sm ${freshness.old ? 'font-semibold text-warning' : 'text-muted'}`}>
                  <Clock aria-hidden size={15} className="shrink-0" />
                  <span>{freshness.text}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface p-3.5">
              <Hospital aria-hidden size={26} className="shrink-0 text-success" />
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-muted">{t('family.destination')}</span>
                <span className="text-lg font-semibold text-ink">{t(view.hospitalNameKey)}</span>
              </div>
            </div>

            <StatusStepper current={view.stage === 'arrived' ? 4 : 3} />
          </div>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-white text-muted shadow-card">
            <Link2Off aria-hidden size={32} />
          </span>
          <p className="text-xl font-bold text-ink">{t('family.expired')}</p>
          <p className="text-sm text-muted sm:text-base">{t('family.expiredHint')}</p>
        </main>
      )}
    </div>
  );
}
