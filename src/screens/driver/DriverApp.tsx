import { useEffect, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import { applyDriverStep, sendQueued, type DriverStep } from '../../domain/driver';
import { context } from '../../domain/engine';
import { isEnded } from '../../domain/states';
import { useOnline } from '../../hooks';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';
import StaffSignIn from '../StaffSignIn';
import D02Offer from './D02Offer';
import type { Driver } from './useDriver';

export default function DriverApp() {
  const online = useOnline();
  const { data, run } = useApp();
  const { outbox, setOutbox, seenOffer } = useUi();
  const ambulanceId = data.sessions.driver?.ambulanceId;

  useEffect(() => {
    if (!online || !ambulanceId || !outbox.length) return;
    run((d, ctx) => sendQueued(d, ctx, ambulanceId, outbox));
    setOutbox([]);
  }, [online, ambulanceId, outbox, run, setOutbox]);

  const view = useMemo(
    () =>
      ambulanceId
        ? outbox.reduce((d, step) => applyDriverStep(d, context(Date.now()), ambulanceId, step), data)
        : data,
    [data, outbox, ambulanceId],
  );

  const ambulance = view.ambulances.find((a) => a.id === ambulanceId);
  if (!ambulance) return <StaffSignIn role="driver" />;

  const offer = view.offers.filter((o) => o.ambulanceId === ambulance.id).at(-1);
  if (offer && (!offer.response || (offer.response === 'timeout' && offer.id > seenOffer)))
    return <D02Offer offer={offer} ambulance={ambulance} />;

  const context_: Driver = {
    data: view,
    ambulance,
    request: view.requests.find((r) => r.ambulanceId === ambulance.id && !isEnded(r.status) && r.status !== 'offered'),
    online,
    act: (step: DriverStep) => {
      if (online) run((d, ctx) => applyDriverStep(d, ctx, ambulance.id, step));
      else setOutbox([...outbox, step]);
    },
  };
  return <Outlet context={context_} />;
}
