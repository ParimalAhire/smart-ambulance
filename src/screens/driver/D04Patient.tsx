import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { PhoneShell } from '../../components/PhoneShell';
import { isPhone, normalisePhone } from '../../domain/otp';
import { logAccess } from '../../domain/staff';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { useDriver } from './useDriver';

/** Everything is optional and never blocks the next step. */
export default function D04Patient() {
  const t = useT();
  const navigate = useNavigate();
  const run = useApp((s) => s.run);
  const { request, ambulance, act } = useDriver();
  const [name, setName] = useState(request?.patient?.name ?? '');
  const [age, setAge] = useState(request?.patient?.age ?? '');
  const [note, setNote] = useState(request?.patient?.note ?? '');
  const [family, setFamily] = useState(request?.familyPhone ?? '');
  const [familyError, setFamilyError] = useState(false);
  const [asking, setAsking] = useState(false);
  const id = request?.id;

  useEffect(() => {
    if (id !== undefined) run((d, ctx) => logAccess(d, ctx, { role: 'driver', nameKey: ambulance.driverKey }, id));
  }, [id, ambulance.driverKey, run]);

  if (!request) return <Navigate to="/driver" replace />;

  function save(event: FormEvent) {
    event.preventDefault();
    const familyPhone = normalisePhone(family);
    if (familyPhone && !isPhone(familyPhone)) return setFamilyError(true);
    const patient = { name: name.trim(), age, note: note.trim() };
    act({ kind: 'patient', id: request!.id, patient, familyPhone: familyPhone || undefined });
    navigate('/driver');
  }

  return (
    <PhoneShell title={t('patient.title')} back="/driver">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col p-4 sm:py-6">
        <form
          onSubmit={save}
          noValidate
          className="flex flex-1 flex-col gap-4 rounded-[14px] border border-line bg-white p-4 shadow-card sm:flex-none sm:p-6"
        >
          <Banner tone="info">{t('patient.optional')}</Banner>
          <Field label={t('patient.name')} value={name} onChange={(e) => setName(e.target.value)} />
          <Field
            label={t('patient.age')}
            inputMode="numeric"
            value={age}
            onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 3))}
          />
          <Field label={t('patient.note')} maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} />
          {!request.forSelf && (
            <Field
              label={t('patient.family')}
              type="tel"
              inputMode="numeric"
              value={family}
              error={familyError ? t('auth.errPhone') : undefined}
              onChange={(e) => {
                setFamily(e.target.value);
                setFamilyError(false);
              }}
            />
          )}
          <div className="mt-auto flex flex-col gap-2.5 pt-2">
            <Button type="submit" size="lg">
              {t('patient.save')}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/driver')}>
              {t('patient.skip')}
            </Button>
            {request.status === 'reached_patient' && (
              <div className="border-t border-line pt-2.5">
                <Button variant="dangerOutline" onClick={() => setAsking(true)}>
                  {t('patient.notFound')}
                </Button>
              </div>
            )}
          </div>
        </form>
      </div>

      {asking && (
        <Dialog title={t('patient.notFoundTitle')} body={t('patient.notFoundBody')} onDismiss={() => setAsking(false)}>
          <Button autoFocus onClick={() => setAsking(false)}>
            {t('common.back')}
          </Button>
          <Button
            variant="dangerOutline"
            onClick={() => {
              act({ kind: 'notFound', id: request.id });
              navigate('/driver');
            }}
          >
            {t('patient.notFound')}
          </Button>
        </Dialog>
      )}
    </PhoneShell>
  );
}
