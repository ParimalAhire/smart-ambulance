// Plays the driver and hospital when nobody is signed in to those screens, so one person can show a full trip.

import {
  confirmHospital,
  findRequest,
  handOver,
  hospitalRespond,
  pickUp,
  reachPatient,
  respondToOffer,
  startDriving,
  type Ctx,
} from './engine';
import { suggestHospitals } from './hospitals';
import { isEnded } from './states';
import type { Actor, AppData } from './types';

export const AUTO = {
  acceptAfterMs: 4_000,
  startAfterMs: 2_000,
  loadAfterMs: 10_000,
  chooseAfterMs: 4_000,
  hospitalReplyAfterMs: 6_000,
};

export function autopilot(data: AppData, ctx: Ctx): AppData {
  let next = data;
  for (const { id } of data.requests) {
    const request = findRequest(next, id)!;
    if (request.frozen || isEnded(request.status)) continue;
    const ambulance = next.ambulances.find((a) => a.id === request.ambulanceId);
    if (!ambulance || next.sessions.driver?.ambulanceId === ambulance.id) continue;
    const actor: Actor = { role: 'driver', nameKey: ambulance.driverKey };
    const waited = ctx.now - request.updatedAt;
    const arrived = !!request.leg && ctx.now - request.leg.startedAt >= request.leg.durationMs;

    if (request.status === 'offered' && waited >= AUTO.acceptAfterMs)
      next = respondToOffer(next, ctx, id, ambulance.id, true, actor);
    else if (request.status === 'accepted' && waited >= AUTO.startAfterMs) next = startDriving(next, ctx, id, actor);
    else if (request.status === 'en_route' && arrived) next = reachPatient(next, ctx, id, actor);
    else if (request.status === 'reached_patient' && waited >= AUTO.loadAfterMs) next = pickUp(next, ctx, id, actor);
    else if (request.status === 'picked_up' && waited >= AUTO.chooseAfterMs) {
      const [best] = suggestHospitals(next.hospitals, request);
      if (best) next = confirmHospital(next, ctx, id, best.id, actor);
    } else if (request.status === 'going_to_hospital') {
      // A declined hospital is replaced by the next suitable one.
      const [best] = request.declinedHospitals.includes(request.hospitalId!)
        ? suggestHospitals(next.hospitals, request)
        : [];
      if (best) next = confirmHospital(next, ctx, id, best.id, actor);
      else if (arrived) next = handOver(next, ctx, id, actor);
    }
  }

  for (const alert of next.hospitalAlerts) {
    if (alert.response !== 'pending' || ctx.now - alert.sentAt < AUTO.hospitalReplyAfterMs) continue;
    if (next.sessions.hospital?.hospitalId === alert.hospitalId) continue;
    if (findRequest(next, alert.requestId)?.frozen) continue;
    next = hospitalRespond(next, ctx, alert.id, true, { role: 'hospital' });
  }
  return next;
}
