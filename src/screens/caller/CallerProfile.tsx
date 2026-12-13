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

  return (
    <PhoneShell
      title={t('profile.title')}
      nav="caller"
      footer={
        <Button
          variant="secondary"
          onClick={() => {
            run(signOutCaller);
            navigate('/caller/welcome');
          }}
        >
          {t('profile.signOut')}
        </Button>
      }
    >
      <dl className="m-4 divide-y divide-line rounded-card bg-white shadow-card">
        {rows.map(([label, value]) => (
          <div key={label} className="p-4">
            <dt className="text-muted">{t(label)}</dt>
            <dd className="text-xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </PhoneShell>
  );
}
