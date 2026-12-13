import { Hospital, Link2Off } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { AmbulanceMark } from '../../components/AmbulanceMark';
import { LanguageSelect } from '../../components/LanguageSelect';
import { MapView } from '../../components/MapView';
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

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[390px] flex-col bg-surface sm:border-x sm:border-line sm:shadow-card">
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-white px-3 py-2">
        <AmbulanceMark />
        <h1 className="min-w-0 flex-1 text-lg leading-tight font-bold">{t('family.title')}</h1>
        <LanguageSelect />
      </header>

      {view ? (
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <MapView
            className="min-h-56 flex-1"
            markers={[
              { id: 'hospital', kind: 'hospital', position: view.destination, label: t(view.hospitalNameKey) },
              { id: 'ambulance', kind: 'ambulance', position: view.ambulance, label: t('map.ambulance') },
            ]}
            route={[view.ambulance, view.destination]}
          />
          <div className="relative flex flex-col gap-4 rounded-t-2xl bg-white p-4 shadow-card">
            <p role="status" className="text-center text-xl font-bold text-primary-dark">
              {t('family.heading')}
            </p>
            <p className="text-center">
              {view.etaMinutes > 0 ? (
                <>
                  <span className="block text-muted">{t('family.eta')}</span>
                  <span className="text-4xl font-bold tabular-nums">{t('common.min', { n: view.etaMinutes })}</span>
                </>
              ) : (
                <span className="text-2xl font-bold">{t('track.arriving')}</span>
              )}
            </p>
            <div className="flex items-center gap-3 rounded-card bg-surface p-3">
              <Hospital aria-hidden size={28} className="shrink-0 text-success" />
              <p>
                <span className="block text-sm text-muted">{t('family.destination')}</span>
                <span className="text-xl font-semibold">{t(view.hospitalNameKey)}</span>
              </p>
            </div>
            <StatusStepper current={view.stage === 'arrived' ? 4 : 3} />
          </div>
        </main>
      ) : (
        <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <Link2Off aria-hidden size={48} className="text-muted" />
          <p className="text-xl font-bold">{t('family.expired')}</p>
          <p className="text-muted">{t('family.expiredHint')}</p>
        </main>
      )}
    </div>
  );
}
