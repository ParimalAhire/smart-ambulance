import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { PhoneShell } from '../../components/PhoneShell';
import { signOutCaller } from '../../domain/accounts';
import { formatPhone, useT, type MessageKey } from '../../i18n';
import { useApp } from '../../store/store';
import { useCaller } from './useCaller';

export default function CallerProfile() {
  const t = useT();
  const navigate = useNavigate();
  const run = useApp((s) => s.run);
  const caller = useCaller()!;
  const rows: [MessageKey, string][] = [
    ['auth.name', caller.nameKey ? t(caller.nameKey) : (caller.name ?? '')],
    ['auth.phone', formatPhone(caller.phone)],
    ['auth.emergency', formatPhone(caller.emergencyContact)],
  ];

  const signOutButton = (
    <Button
      variant="secondary"
      onClick={() => {
        run(signOutCaller);
        navigate('/caller/welcome');
      }}
    >
      {t('profile.signOut')}
    </Button>
  );

  return (
    <PhoneShell title={t('profile.title')} nav="caller" footer={signOutButton} hideDesktopFooter>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 p-4 sm:py-6">
        <dl className="divide-y divide-line rounded-[14px] border border-line bg-white shadow-card">
          {rows.map(([label, value]) => (
            <div key={label} className="p-4">
              <dt className="text-sm font-semibold text-muted">{t(label)}</dt>
              <dd className="mt-0.5 text-lg font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="hidden md:block">{signOutButton}</div>
      </div>
    </PhoneShell>
  );
}
