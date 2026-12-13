import { LANGS, useT } from '../i18n';
import { useUi, type Lang } from '../store/ui';

export function LanguageSelect() {
  const t = useT();
  const { lang, setLang } = useUi();
  return (
    <select
      aria-label={t('common.language')}
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
      className="min-h-12 rounded-card border-2 border-line bg-white px-2 font-semibold"
    >
      {LANGS.map((l) => (
        <option key={l} value={l}>
          {t(`lang.${l}`)}
        </option>
      ))}
    </select>
  );
}
