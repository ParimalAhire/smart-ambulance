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
    <div className="mx-auto flex h-dvh w-full max-w-[390px] flex-col overflow-y-auto bg-surface px-4 sm:border-x sm:border-line sm:shadow-card">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
        <AmbulanceMark size={96} />
        <h1 className="mt-2 text-3xl font-bold">{t('app.name')}</h1>
        <p className="text-muted">{t('welcome.tagline')}</p>

        <fieldset className="mt-8 flex w-full flex-col gap-3">
          <legend className="mb-3 w-full text-xl font-semibold">{t('welcome.choose')}</legend>
          {LANGS.map((l) => (
            <label
              key={l}
              className={`flex min-h-16 cursor-pointer items-center justify-between rounded-card border-2 px-5 text-xl font-semibold has-focus-visible:outline-3 has-focus-visible:outline-primary ${
                lang === l ? 'border-primary bg-primary/10 text-primary-dark' : 'border-line bg-white'
              }`}
            >
              <input type="radio" name="lang" className="sr-only" checked={lang === l} onChange={() => setLang(l)} />
              <span lang={l}>{t(`lang.${l}`)}</span>
              {lang === l && <Check aria-hidden />}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="pb-4">
        <Button size="lg" onClick={() => navigate(caller ? '/caller' : '/caller/signin')}>
          {t('common.continue')}
        </Button>
      </div>
    </div>
  );
}
