import { Check } from 'lucide-react';
import { useT } from '../i18n';
import { STEPS } from './status';

/** Five steps as icons, with only the current one named, so it fits a narrow phone in every language. */
export function StatusStepper({ current }: { current: number }) {
  const t = useT();
  return (
    <div>
      <ol aria-label={t('step.label')} className="flex items-center">
        {STEPS.map(({ label, icon: Icon }, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={label} aria-current={active ? 'step' : undefined} className="flex flex-1 items-center last:flex-none">
              <span
                title={t(label)}
                className={`grid size-9 shrink-0 place-items-center rounded-full border-2 ${
                  done
                    ? 'border-primary bg-primary text-white'
                    : active
                      ? 'border-primary bg-white text-primary ring-4 ring-primary/20'
                      : 'border-line bg-white text-muted'
                }`}
              >
                {done ? <Check aria-hidden size={18} /> : <Icon aria-hidden size={18} />}
                <span className="sr-only">{t(label)}</span>
              </span>
              {i < STEPS.length - 1 && <span className={`h-1 flex-1 ${done ? 'bg-primary' : 'bg-line'}`} />}
            </li>
          );
        })}
      </ol>
      <p aria-hidden className="mt-2 text-center font-semibold text-primary-dark">
        {t(STEPS[current].label)}
      </p>
    </div>
  );
}
