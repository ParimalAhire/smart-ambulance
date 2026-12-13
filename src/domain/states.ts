import type { EmergencyRequest, RequestStatus } from './types';

/** PROJECT_SPEC section 7. */
export const TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
  requested: ['offered', 'unfulfilled', 'cancelled'],
  offered: ['accepted', 'requested', 'cancelled'],
  accepted: ['en_route', 'requested', 'cancelled'],
  en_route: ['reached_patient', 'requested', 'cancelled'],
  reached_patient: ['picked_up', 'patient_not_found', 'requested', 'cancelled'],
  picked_up: ['going_to_hospital'],
  going_to_hospital: ['handed_over'],
  handed_over: ['closed'],
  closed: [],
  cancelled: [],
  patient_not_found: [],
  unfulfilled: [],
};

const END_STATES: readonly RequestStatus[] = ['closed', 'cancelled', 'patient_not_found', 'unfulfilled'];
const BEFORE_PICKUP: readonly RequestStatus[] = ['requested', 'offered', 'accepted', 'en_route', 'reached_patient'];

export const isEnded = (status: RequestStatus) => END_STATES.includes(status);
export const isBeforePickup = (status: RequestStatus) => BEFORE_PICKUP.includes(status);
export const canTransition = (from: RequestStatus, to: RequestStatus) => TRANSITIONS[from].includes(to);

export class InvalidTransition extends Error {
  constructor(from: RequestStatus, to: RequestStatus) {
    super(`Invalid transition ${from} -> ${to}`);
  }
}

/** The only function that changes a request's status. */
export function transition(request: EmergencyRequest, to: RequestStatus, now: number): EmergencyRequest {
  if (!canTransition(request.status, to)) throw new InvalidTransition(request.status, to);
  return { ...request, status: to, updatedAt: now };
}
