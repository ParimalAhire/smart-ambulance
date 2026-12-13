import { Check } from 'lucide-react';
import { useT } from '../i18n';
import { STEPS } from './status';

/** Five steps as icons, with only the current one named, so it fits a narrow phone in every language. */
export function StatusStepper({ current }: { current: number }) {
  const t = useT();
  return (
    <div className="w-full">
      <ol aria-label={t('step.label')} className="flex items-center">
        {STEPS.map(({ label, icon: Icon }, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} aria-current={active ? 'step' : undefined} className="flex flex-1 items-center last:flex-none">
              <span
                title={t(label)}
                className={`grid size-8 shrink-0 place-items-center rounded-full border-2 sm:size-9 ${
                  done
                    ? 'border-primary bg-primary text-white'
                    : active
                      ? 'border-primary bg-primary-container text-primary-dark ring-4 ring-primary/15'
                      : 'border-line bg-white text-muted'
                }`}
              >
                {done ? <Check aria-hidden size={16} /> : <Icon aria-hidden size={16} />}
                <span className="sr-only">{t(label)}</span>
              </span>
              {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 sm:h-1 ${done ? 'bg-primary' : 'bg-line'}`} />}
            </li>
          );
        })}
      </ol>
      <p aria-hidden className="mt-2 text-center text-sm font-semibold text-primary-dark sm:text-base">
        {t(STEPS[current].label)}
      </p>
    </div>
  );
}
