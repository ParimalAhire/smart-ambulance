import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AmbulanceMark } from '../components/AmbulanceMark';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { LanguageSelect } from '../components/LanguageSelect';
import { STAFF } from '../data/seed';
import { normalisePhone } from '../domain/otp';
import { signInStaff, type StaffMember } from '../domain/staff';
import { useT } from '../i18n';
import { useApp } from '../store/store';

/** Staff are registered beforehand (REQ-ACC-02), so there is only sign-in. */
export default function StaffSignIn({ role }: { role: StaffMember['role'] }) {
  const t = useT();
  const run = useApp((s) => s.run);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = run((d, ctx) => signInStaff(d, ctx, STAFF, role, normalisePhone(phone), password));
    setFailed(!next.sessions[role]);
  }

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-surface px-4 py-6">
      <div className="flex w-full max-w-md flex-col gap-5">
        <header className="flex items-center gap-3">
          <Link to="/" aria-label={t('common.demoMenu')} className="rounded-xl">
            <AmbulanceMark size={46} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-muted">{t(`menu.${role}`)}</p>
            <h1 className="text-2xl font-bold text-ink">{t('auth.signIn')}</h1>
          </div>
          <LanguageSelect />
        </header>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-[14px] border border-line bg-white p-5 shadow-card sm:p-6">
          <Field
            label={t('auth.phone')}
            type="tel"
            inputMode="numeric"
            autoComplete="username"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Field
            label={t('auth.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={failed ? t('auth.errStaff') : undefined}
          />
          <Button type="submit" size="lg" className="mt-1">
            {t('auth.signIn')}
          </Button>
        </form>
      </div>
    </main>
  );
}
