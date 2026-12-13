// Pure actions over the whole data set. Each returns a new object, or the same one if nothing changed.

import { DEFAULT_CONFIG, type Config } from './config';
import { isPossibleDuplicate } from './duplicate';
import { legPosition, makeLeg } from './geo';
import { suggestHospitals } from './hospitals';
import { rankCandidates } from './offers';
import { byPriority } from './priority';
import { canTransition, isBeforePickup, isEnded, transition } from './states';
import type {
  Actor,
  Ambulance,
  AppData,
  DispatcherAlertKind,
  EmergencyRequest,
  EmergencyType,
  LatLng,
  NotificationKind,
  OfferResponse,
  RequestStatus,
} from './types';

export type Ctx = { now: number; config: Config; token: () => string };

export const makeToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export const context = (now: number, config: Config = DEFAULT_CONFIG): Ctx => ({ now, config, token: makeToken });

const SYSTEM: Actor = { role: 'system' };

// ---------- small helpers ----------

export const findRequest = (data: AppData, id: number) => data.requests.find((r) => r.id === id);
export const findAmbulance = (data: AppData, id: string | undefined) => data.ambulances.find((a) => a.id === id);

const putRequest = (data: AppData, request: EmergencyRequest): AppData => ({
  ...data,
  requests: data.requests.map((r) => (r.id === request.id ? request : r)),
});

const putAmbulance = (data: AppData, id: string, change: Partial<Ambulance>): AppData => ({
  ...data,
  ambulances: data.ambulances.map((a) => (a.id === id ? { ...a, ...change } : a)),
});

export function log(data: AppData, ctx: Ctx, actor: Actor, action: string, requestId?: number, reason?: string): AppData {
  return {
    ...data,
    nextId: data.nextId + 1,
    audit: [...data.audit, { id: data.nextId, at: ctx.now, actor, action, requestId, reason }],
  };
}

export function alertDispatcher(data: AppData, ctx: Ctx, requestId: number, kind: DispatcherAlertKind): AppData {
  if (data.dispatcherAlerts.some((a) => a.requestId === requestId && a.kind === kind && !a.resolved)) return data;
  return {
    ...data,
    nextId: data.nextId + 1,
    dispatcherAlerts: [...data.dispatcherAlerts, { id: data.nextId, requestId, kind, at: ctx.now, resolved: false }],
  };
}

const resolveAlerts = (data: AppData, requestId: number, kinds: DispatcherAlertKind[]): AppData => ({
  ...data,
  dispatcherAlerts: data.dispatcherAlerts.map((a) =>
    a.requestId === requestId && kinds.includes(a.kind) ? { ...a, resolved: true } : a,
  ),
});

/** Records every attempt. Numbers ending 9999 never deliver, to show the failure path. */
function notify(
  data: AppData,
  ctx: Ctx,
  requestId: number,
  kind: NotificationKind,
  channel: 'sms' | 'push',
  to: string,
  token?: string,
): AppData {
  const ok = !to.endsWith('9999');
  const count = ok ? 1 : 1 + ctx.config.notificationRetries;
  const attempts = Array.from({ length: count }, () => ({ at: ctx.now, ok }));
  const next: AppData = {
    ...data,
    nextId: data.nextId + 1,
    notifications: [
      ...data.notifications,
      { id: data.nextId, requestId, to, channel, kind, attempts, status: ok ? 'delivered' : 'failed', token },
    ],
  };
  return ok ? next : alertDispatcher(next, ctx, requestId, 'message_failed');
}

function move(data: AppData, ctx: Ctx, id: number, to: RequestStatus, actor: Actor, reason?: string): AppData {
  const request = transition(findRequest(data, id)!, to, ctx.now);
  return log(putRequest(data, request), ctx, actor, `status.${to}`, id, reason);
}

const patch = (data: AppData, id: number, change: Partial<EmergencyRequest>): AppData =>
  putRequest(data, { ...findRequest(data, id)!, ...change });

/** Frees the ambulance where it currently is, and withdraws any open offer. */
function release(data: AppData, ctx: Ctx, id: number): AppData {
  const request = findRequest(data, id)!;
  let next: AppData = {
    ...data,
    offers: data.offers.map((o) =>
      o.requestId === id && !o.response ? { ...o, response: 'withdrawn' as const, respondedAt: ctx.now } : o,
    ),
  };
  const ambulance = findAmbulance(next, request.ambulanceId);
  if (ambulance && ambulance.lockedBy === id) {
    const position = request.leg ? legPosition(request.leg, ctx.now) : ambulance.position;
    next = putAmbulance(next, ambulance.id, { lockedBy: null, position });
  }
  return next;
}

/** Every end state releases the ambulance; the tracking link stops because the request has ended. */
function end(data: AppData, ctx: Ctx, id: number, to: RequestStatus, actor: Actor, reason?: string): AppData {
  let next = release(data, ctx, id);
  next = move(next, ctx, id, to, actor, reason);
  next = patch(next, id, { leg: undefined, closeReason: reason, frozen: false });
  return resolveAlerts(next, id, ['no_ambulance', 'no_hospital', 'hospital_no_reply', 'hospital_declined']);
}

// ---------- creating and offering ----------

export type NewRequest = {
  type: EmergencyType;
  location: LatLng | null;
  callerPhone: string;
  forSelf: boolean;
  familyPhone?: string;
  enteredBy: 'caller' | 'dispatcher';
};

export function createRequest(data: AppData, ctx: Ctx, input: NewRequest, actor: Actor): AppData {
  const { location } = input;
  if (!location) return data; // REQ-SOS-01: no request without a location
  const id = data.nextRequestId;
  const request: EmergencyRequest = {
    id,
    type: input.type,
    status: 'requested',
    callerPhone: input.callerPhone,
    enteredBy: input.enteredBy,
    forSelf: input.forSelf,
    familyPhone: input.forSelf ? undefined : input.familyPhone || undefined,
    location,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    excludedAmbulances: [],
    declinedHospitals: [],
    duplicate: isPossibleDuplicate(data.requests, { callerPhone: input.callerPhone, location }, ctx.now, ctx.config),
    verified: false,
    ambulanceChanged: false,
  };
  let next: AppData = { ...data, nextRequestId: id + 1, requests: [...data.requests, request] };
  next = log(next, ctx, actor, 'request.created', id);
  return offerNext(next, ctx, id);
}

function offerTo(data: AppData, ctx: Ctx, id: number, ambulanceId: string, actor: Actor, reason?: string): AppData {
  // Conditional lock: one ambulance never holds two requests.
  const ambulance = findAmbulance(data, ambulanceId);
  if (!ambulance || ambulance.lockedBy !== null) return data;
  let next = move(data, ctx, id, 'offered', actor, reason);
  next = putAmbulance(next, ambulanceId, { lockedBy: id });
  next = patch(next, id, { ambulanceId, frozen: false });
  next = {
    ...next,
    nextId: next.nextId + 1,
    offers: [...next.offers, { id: next.nextId, requestId: id, ambulanceId, sentAt: ctx.now }],
  };
  next = resolveAlerts(next, id, ['no_ambulance']);
  return notify(next, ctx, id, 'offer', 'push', ambulance.driverPhone);
}

export function offerNext(data: AppData, ctx: Ctx, id: number): AppData {
  const request = findRequest(data, id);
  if (!request || request.status !== 'requested') return data;
  const [best] = rankCandidates(data.ambulances, request, ctx.now, ctx.config);
  return best ? offerTo(data, ctx, id, best.id, SYSTEM) : alertDispatcher(data, ctx, id, 'no_ambulance');
}

/** Back to Requested after rejection, timeout or breakdown. That ambulance is not offered again automatically. */
function requeue(data: AppData, ctx: Ctx, id: number, actor: Actor, response: OfferResponse, reason?: string): AppData {
  const request = findRequest(data, id)!;
  const ambulanceId = request.ambulanceId!;
  let next: AppData = {
    ...data,
    offers: data.offers.map((o) => (o.requestId === id && !o.response ? { ...o, response, respondedAt: ctx.now } : o)),
  };
  if (response === 'rejected' || response === 'timeout') next = log(next, ctx, actor, `offer.${response}`, id);
  next = release(next, ctx, id);
  next = move(next, ctx, id, 'requested', actor, reason);
  return patch(next, id, {
    ambulanceId: undefined,
    leg: undefined,
    excludedAmbulances: [...request.excludedAmbulances, ambulanceId],
    ambulanceChanged: request.ambulanceChanged || request.status !== 'offered',
  });
}

/** Only the offered driver may answer, and only in time. */
export function respondToOffer(
  data: AppData,
  ctx: Ctx,
  id: number,
  ambulanceId: string,
  accept: boolean,
  actor: Actor,
): AppData {
  const offer = data.offers.find((o) => o.requestId === id && !o.response);
  if (!offer || offer.ambulanceId !== ambulanceId || ctx.now - offer.sentAt >= ctx.config.offerTimeoutMs) return data;
  if (!accept) return offerNext(requeue(data, ctx, id, actor, 'rejected'), ctx, id);
  let next: AppData = {
    ...data,
    offers: data.offers.map((o) => (o === offer ? { ...o, response: 'accepted' as const, respondedAt: ctx.now } : o)),
  };
  next = move(next, ctx, id, 'accepted', actor);
  const request = findRequest(next, id)!;
  return notify(next, ctx, id, request.ambulanceChanged ? 'changed' : 'accepted', 'push', request.callerPhone);
}

// ---------- trip ----------

export function startDriving(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  const request = findRequest(data, id);
  const ambulance = findAmbulance(data, request?.ambulanceId);
  if (!request || !ambulance || !canTransition(request.status, 'en_route')) return data;
  const next = move(data, ctx, id, 'en_route', actor);
  return patch(next, id, { leg: makeLeg(ambulance.position, request.location, ctx.now) });
}

export function reachPatient(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  const request = findRequest(data, id);
  if (!request || !canTransition(request.status, 'reached_patient')) return data;
  let next = move(data, ctx, id, 'reached_patient', actor);
  if (request.ambulanceId) next = putAmbulance(next, request.ambulanceId, { position: request.location });
  return patch(next, id, { leg: undefined });
}

export function pickUp(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  const request = findRequest(data, id);
  if (!request || !canTransition(request.status, 'picked_up')) return data;
  const next = move(data, ctx, id, 'picked_up', actor);
  return suggestHospitals(next.hospitals, request).length ? next : alertDispatcher(next, ctx, id, 'no_hospital');
}

export function patientNotFound(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  const request = findRequest(data, id);
  if (!request || !canTransition(request.status, 'patient_not_found')) return data;
  return end(data, ctx, id, 'patient_not_found', actor);
}

/** Driver, paramedic or dispatcher. The trip starts now and never waits for the hospital. */
export function confirmHospital(
  data: AppData,
  ctx: Ctx,
  id: number,
  hospitalId: string,
  actor: Actor,
  reason?: string,
): AppData {
  const request = findRequest(data, id);
  const hospital = data.hospitals.find((h) => h.id === hospitalId);
  if (!request || !hospital) return data;
  if (request.status !== 'picked_up' && request.status !== 'going_to_hospital') return data;
  if (request.status === 'going_to_hospital' && request.hospitalId === hospitalId) return data;

  const from = request.leg ? legPosition(request.leg, ctx.now) : request.location;
  let next =
    request.status === 'picked_up'
      ? move(data, ctx, id, 'going_to_hospital', actor, reason)
      : log(data, ctx, actor, 'hospital.changed', id, reason);
  const token = request.token ?? ctx.token();
  next = patch(next, id, { hospitalId, token, leg: makeLeg(from, hospital.location, ctx.now) });
  next = {
    ...next,
    nextId: next.nextId + 1,
    hospitalAlerts: [
      ...next.hospitalAlerts.filter((a) => a.requestId !== id || a.response !== 'pending'),
      { id: next.nextId, requestId: id, hospitalId, sentAt: ctx.now, response: 'pending' },
    ],
  };
  next = resolveAlerts(next, id, ['no_hospital', 'hospital_no_reply', 'hospital_declined']);
  next = notify(next, ctx, id, 'prearrival', 'push', hospitalId);
  return request.token ? next : sendTrackingSms(next, ctx, id);
}

/** Self: the emergency contact. Someone else: only the family number. */
function sendTrackingSms(data: AppData, ctx: Ctx, id: number): AppData {
  const request = findRequest(data, id)!;
  const to = request.forSelf
    ? data.callers.find((c) => c.phone === request.callerPhone)?.emergencyContact
    : request.familyPhone;
  return to && request.token ? notify(data, ctx, id, 'tracking', 'sms', to, request.token) : data;
}

export function hospitalRespond(data: AppData, ctx: Ctx, alertId: number, accept: boolean, actor: Actor): AppData {
  const alert = data.hospitalAlerts.find((a) => a.id === alertId);
  if (!alert || (alert.response !== 'pending' && alert.response !== 'no_reply')) return data;
  const request = findRequest(data, alert.requestId);
  if (!request || isEnded(request.status)) return data;
  const response = accept ? ('accepted' as const) : ('declined' as const);
  let next: AppData = {
    ...data,
    hospitalAlerts: data.hospitalAlerts.map((a) => (a === alert ? { ...a, response, respondedAt: ctx.now } : a)),
  };
  next = log(next, ctx, actor, `hospital.${response}`, request.id);
  next = resolveAlerts(next, request.id, ['hospital_no_reply']);
  if (accept) return next;
  // The ambulance keeps moving; the dispatcher and driver choose again.
  next = patch(next, request.id, { declinedHospitals: [...request.declinedHospitals, alert.hospitalId] });
  return alertDispatcher(next, ctx, request.id, 'hospital_declined');
}

export function handOver(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  const request = findRequest(data, id);
  if (!request || !canTransition(request.status, 'handed_over')) return data;
  let next = move(data, ctx, id, 'handed_over', actor);
  const hospital = next.hospitals.find((h) => h.id === request.hospitalId);
  if (hospital && request.ambulanceId) next = putAmbulance(next, request.ambulanceId, { position: hospital.location });
  next = patch(next, id, { leg: undefined });
  return end(next, ctx, id, 'closed', SYSTEM);
}

export function savePatient(
  data: AppData,
  ctx: Ctx,
  id: number,
  patient: EmergencyRequest['patient'],
  familyPhone: string | undefined,
  actor: Actor,
): AppData {
  const request = findRequest(data, id);
  if (!request || isEnded(request.status)) return data;
  let next = patch(data, id, {
    patient,
    familyPhone: request.forSelf ? request.familyPhone : familyPhone || request.familyPhone,
  });
  next = log(next, ctx, actor, 'patient.updated', id);
  // A family number added after the hospital was confirmed gets the link straight away.
  if (!request.forSelf && !request.familyPhone && familyPhone && request.token) next = sendTrackingSms(next, ctx, id);
  return next;
}

export function setAvailability(data: AppData, ctx: Ctx, ambulanceId: string, available: boolean, actor: Actor): AppData {
  const ambulance = findAmbulance(data, ambulanceId);
  if (!ambulance || ambulance.lockedBy !== null || ambulance.available === available) return data;
  const action = available ? 'driver.available' : 'driver.unavailable';
  return log(putAmbulance(data, ambulanceId, { available }), ctx, actor, action);
}

// ---------- cancel and dispatcher ----------

/** After pickup the cancellation is refused and the dispatcher is told. */
export function cancelRequest(data: AppData, ctx: Ctx, id: number, actor: Actor, reason?: string): AppData {
  const request = findRequest(data, id);
  if (!request || isEnded(request.status)) return data;
  if (!isBeforePickup(request.status)) {
    const next = log(data, ctx, actor, 'cancel.refused', id, reason);
    return alertDispatcher(next, ctx, id, 'cancel_after_pickup');
  }
  return end(data, ctx, id, 'cancelled', actor, reason);
}

export function markUnfulfilled(data: AppData, ctx: Ctx, id: number, reason: string, actor: Actor): AppData {
  const request = findRequest(data, id);
  if (!request || !reason.trim() || !canTransition(request.status, 'unfulfilled')) return data;
  return end(data, ctx, id, 'unfulfilled', actor, reason);
}

/** Dispatcher closing a false or duplicate request. A reason is required. */
export function closeRequest(data: AppData, ctx: Ctx, id: number, reason: string, actor: Actor): AppData {
  return reason.trim() ? cancelRequest(data, ctx, id, actor, reason) : data;
}

export function verifyRequest(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  if (!findRequest(data, id)) return data;
  return log(patch(data, id, { verified: true }), ctx, actor, 'request.verified', id);
}

/** Assign or reassign by hand. Allowed before pickup, even to an ambulance that refused earlier. */
export function assignAmbulance(
  data: AppData,
  ctx: Ctx,
  id: number,
  ambulanceId: string,
  reason: string,
  actor: Actor,
): AppData {
  const request = findRequest(data, id);
  const ambulance = findAmbulance(data, ambulanceId);
  if (!request || !ambulance || ambulance.lockedBy !== null || !ambulance.available) return data;
  if (!isBeforePickup(request.status)) return data;
  const next = request.status === 'requested' ? data : requeue(data, ctx, id, actor, 'withdrawn', reason);
  return offerTo(next, ctx, id, ambulanceId, actor, reason || undefined);
}

export function reportBreakdown(data: AppData, ctx: Ctx, id: number, actor: Actor): AppData {
  const request = findRequest(data, id);
  if (!request || !request.ambulanceId || isEnded(request.status)) return data;
  if (!isBeforePickup(request.status)) return alertDispatcher(data, ctx, id, 'breakdown_after_pickup');
  if (!canTransition(request.status, 'requested')) return data;
  const ambulanceId = request.ambulanceId;
  let next = requeue(data, ctx, id, actor, 'withdrawn');
  next = putAmbulance(next, ambulanceId, { available: false });
  next = log(next, ctx, actor, 'breakdown', id);
  return offerNext(alertDispatcher(next, ctx, id, 'breakdown'), ctx, id);
}

// ---------- clock ----------

/** Time limits and the waiting queue. Safe to run from several tabs. */
export function tick(data: AppData, ctx: Ctx): AppData {
  let next = data;
  for (const offer of data.offers) {
    if (offer.response || ctx.now - offer.sentAt < ctx.config.offerTimeoutMs) continue;
    next = offerNext(requeue(next, ctx, offer.requestId, SYSTEM, 'timeout'), ctx, offer.requestId);
  }
  for (const request of next.requests.filter((r) => r.status === 'requested').sort(byPriority)) {
    next = offerNext(next, ctx, request.id);
  }
  for (const alert of next.hospitalAlerts) {
    if (alert.response !== 'pending' || ctx.now - alert.sentAt < ctx.config.hospitalReplyMs) continue;
    const request = findRequest(next, alert.requestId);
    if (!request || isEnded(request.status)) continue;
    next = {
      ...next,
      hospitalAlerts: next.hospitalAlerts.map((a) => (a.id === alert.id ? { ...a, response: 'no_reply' } : a)),
    };
    next = alertDispatcher(next, ctx, request.id, 'hospital_no_reply');
  }
  return next;
}
