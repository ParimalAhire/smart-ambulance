import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { CallButton } from '../../components/CallButton';
import { CountdownRing } from '../../components/CountdownRing';
import { TYPE_ICONS } from '../../components/typeIcons';
import { config } from '../../config';
import { createRequest } from '../../domain/engine';
import { useNow, useOnline } from '../../hooks';
import { useT } from '../../i18n';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';
import { useCaller } from './useCaller';

/** The request is created only when the count reaches zero, so Cancel leaves nothing behind. */
export default function C05Countdown() {
  const t = useT();
  const navigate = useNavigate();
  const online = useOnline();
  const caller = useCaller()!;
  const run = useApp((s) => s.run);
  const { draft, setDraft } = useUi();
  const [startedAt] = useState(() => Date.now());
  const now = useNow(200);
  const sent = useRef(false);

  const total = config.countdownMs / 1000;
  const remaining = Math.max(0, total - (now - startedAt) / 1000);
  const seconds = Math.ceil(remaining);

  useEffect(() => {
    if (seconds > 0) navigator.vibrate?.(200);
  }, [seconds]);

  useEffect(() => {
    if (seconds > 0 || !online || !draft?.location || sent.current) return;
    sent.current = true;
    run((d, ctx) => createRequest(d, ctx, { ...draft, callerPhone: caller.phone, enteredBy: 'caller' }, { role: 'caller' }));
    navigate('/caller/track', { replace: true });
    setDraft(null);
  }, [seconds, online, draft, run, caller.phone, navigate, setDraft]);

  if (!draft?.location) return sent.current ? null : <Navigate to="/caller" replace />;

  const Icon = TYPE_ICONS[draft.type];
  const offline = seconds === 0 && !online;

  return (
    <div className="app-shell bg-white px-4 py-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between gap-6">
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <h1 className="text-2xl font-bold text-ink sm:text-[28px]">{t('countdown.title')}</h1>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-lg font-semibold text-ink">
            <Icon aria-hidden size={22} className="text-emergency" />
            <span>{t(`type.${draft.type}`)}</span>
          </p>
          {offline ? (
            <Banner tone="offline">{t('offline.message')}</Banner>
          ) : (
            <>
              <CountdownRing remaining={seconds} total={total} />
              <p role="status" aria-live="assertive" className="text-xl font-semibold text-ink">
                {t('countdown.sending', { n: Math.max(1, seconds) })}
              </p>
            </>
          )}
        </div>
        <div className="flex flex-col gap-2.5 pb-[env(safe-area-inset-bottom)]">
          {offline && <CallButton variant="danger" size="lg" />}
          <Button
            variant="dangerOutline"
            size="lg"
            icon={<X aria-hidden size={20} />}
            onClick={() => {
              navigator.vibrate?.(0);
              navigate('/caller', { replace: true });
              setDraft(null);
            }}
          >
            {t('countdown.cancel')}
          </Button>
        </div>
      </div>
    </div>
  );
}
