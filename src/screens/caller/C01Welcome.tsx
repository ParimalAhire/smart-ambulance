import { Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AmbulanceMark } from '../../components/AmbulanceMark';
import { Button } from '../../components/Button';
import { LANGS, useT } from '../../i18n';
import { useUi } from '../../store/ui';
import { useCaller } from './useCaller';

export default function C01Welcome() {
  const t = useT();
  const { lang, setLang } = useUi();
  const caller = useCaller();
  const navigate = useNavigate();

  return (
    <div className="app-shell bg-surface px-4 py-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between gap-6">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <AmbulanceMark size={80} />
          <h1 className="mt-2 text-2xl font-bold text-ink sm:text-[28px]">{t('app.name')}</h1>
          <p className="text-base text-muted">{t('welcome.tagline')}</p>

          <fieldset className="mt-6 flex w-full flex-col gap-2.5 rounded-[14px] border border-line bg-white p-4 text-left shadow-card">
            <legend className="px-1 text-base font-semibold text-ink">{t('welcome.choose')}</legend>
            {LANGS.map((l) => (
              <label
                key={l}
                className={`flex min-h-14 cursor-pointer items-center justify-between rounded-[12px] px-4 text-lg font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-primary ${
                  lang === l
                    ? 'border-2 border-primary bg-primary-container text-primary-dark'
                    : 'border border-line bg-white text-ink hover:border-primary/50 hover:bg-surface'
                }`}
              >
                <input type="radio" name="lang" className="sr-only" checked={lang === l} onChange={() => setLang(l)} />
                <span lang={l}>{t(`lang.${l}`)}</span>
                {lang === l && <Check aria-hidden size={20} className="shrink-0" />}
              </label>
            ))}
          </fieldset>
        </div>

        <div className="pb-[env(safe-area-inset-bottom)]">
          <Button size="lg" onClick={() => navigate(caller ? '/caller' : '/caller/signin')}>
            {t('common.continue')}
          </Button>
        </div>
      </div>
    </div>
  );
}
