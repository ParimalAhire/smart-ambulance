import { AlertCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { Field } from '../../components/Field';
import { OtpInput } from '../../components/OtpInput';
import { PhoneShell } from '../../components/PhoneShell';
import { config } from '../../config';
import { isRegistered, registerCaller, signInCaller } from '../../domain/accounts';
import { checkOtp, isPhone, normalisePhone } from '../../domain/otp';
import { formatPhone, useT, type MessageKey } from '../../i18n';
import { useApp } from '../../store/store';

type Mode = 'signIn' | 'register';
type Errors = Partial<Record<'name' | 'phone' | 'emergency' | 'code', MessageKey>>;

export default function C02SignIn() {
  const t = useT();
  const navigate = useNavigate();
  const { data, run } = useApp();
  const [mode, setMode] = useState<Mode>('signIn');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [emergency, setEmergency] = useState('');
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const number = normalisePhone(phone);
  const contact = normalisePhone(emergency);

  function sendCode() {
    const next: Errors = {};
    if (mode === 'register' && !name.trim()) next.name = 'auth.errName';
    if (!isPhone(number)) next.phone = 'auth.errPhone';
    else if (mode === 'register' && isRegistered(data, number)) next.phone = 'auth.errRegistered';
    else if (mode === 'signIn' && !isRegistered(data, number)) next.phone = 'auth.errNotRegistered';
    if (mode === 'register') {
      if (!isPhone(contact)) next.emergency = 'auth.errPhone';
      else if (contact === number) next.emergency = 'auth.errSameContact';
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setSentAt(Date.now());
    setCode('');
  }

  function verify() {
    if (!checkOtp(code, sentAt!, Date.now(), config)) {
      setErrors({ code: 'auth.errCode' });
      setCode('');
      return;
    }
    run((d, ctx) =>
      mode === 'register'
        ? registerCaller(d, ctx, { name: name.trim(), phone: number, emergencyContact: contact })
        : signInCaller(d, ctx, number),
    );
    navigate('/caller', { replace: true });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sentAt === null) sendCode();
    else verify();
  }

  const error = (key?: MessageKey) => key && t(key);

  return (
    <PhoneShell title={t(mode === 'signIn' ? 'auth.signIn' : 'auth.register')} back="/caller/welcome">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-4 sm:py-8">
        <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-4 rounded-[14px] border border-line bg-white p-4 shadow-card sm:flex-none sm:p-6">
          {sentAt === null ? (
            <>
              <div className="grid shrink-0 grid-cols-2 rounded-[10px] border border-line bg-surface p-1">
                {(['signIn', 'register'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => {
                      setMode(m);
                      setErrors({});
                    }}
                    className={`min-h-11 rounded-[8px] px-3 text-sm font-semibold transition-colors sm:text-base ${
                      mode === m ? 'bg-primary text-white shadow-xs' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {t(m === 'signIn' ? 'auth.signIn' : 'auth.register')}
                  </button>
                ))}
              </div>
              {mode === 'register' && (
                <Field
                  label={t('auth.name')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  error={error(errors.name)}
                />
              )}
              <Field
                label={t('auth.phone')}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                error={error(errors.phone)}
              />
              {mode === 'register' && (
                <Field
                  label={t('auth.emergency')}
                  hint={t('auth.emergencyHint')}
                  value={emergency}
                  onChange={(e) => setEmergency(e.target.value)}
                  type="tel"
                  inputMode="numeric"
                  error={error(errors.emergency)}
                />
              )}
            </>
          ) : (
            <>
              <p className="text-sm text-muted sm:text-base">{t('auth.codeSent', { phone: formatPhone(number) })}</p>
              <OtpInput label={t('auth.code')} value={code} onChange={setCode} invalid={!!errors.code} />
              {errors.code && (
                <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold text-emergency">
                  <AlertCircle aria-hidden size={16} className="mt-0.5 shrink-0" />
                  <span>{t(errors.code)}</span>
                </p>
              )}
              <div className="flex flex-col items-center gap-1">
                <Button variant="link" onClick={sendCode}>
                  {t('auth.newCode')}
                </Button>
                <Button
                  variant="link"
                  onClick={() => {
                    setSentAt(null);
                    setErrors({});
                  }}
                >
                  {t('auth.changeNumber')}
                </Button>
              </div>
            </>
          )}
          <div className="mt-auto flex shrink-0 flex-col gap-2.5 pt-2">
            <Button type="submit" size="lg" disabled={sentAt !== null && code.length < 6}>
              {t(sentAt === null ? 'auth.sendCode' : 'auth.verify')}
            </Button>
            <CallButton />
          </div>
        </form>
      </div>
    </PhoneShell>
  );
}
