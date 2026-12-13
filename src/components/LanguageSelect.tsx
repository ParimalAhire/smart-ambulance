import { LANGS, useT } from '../i18n';
import { useUi, type Lang } from '../store/ui';

export function LanguageSelect({ className = '' }: { className?: string }) {
  const t = useT();
  const { lang, setLang } = useUi();
  return (
    <select
      aria-label={t('common.language')}
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
      className={`min-h-12 shrink-0 rounded-[10px] border border-line bg-white px-2.5 text-sm font-semibold text-ink hover:border-primary/50 ${className}`}
    >
      {LANGS.map((l) => (
        <option key={l} value={l}>
          {t(`lang.${l}`)}
        </option>
      ))}
    </select>
  );
}
