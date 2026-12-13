// What the assigned driver can do on a trip. Steps are plain objects so they can wait for a network.

import {
  alertDispatcher,
  confirmHospital,
  findAmbulance,
  findRequest,
  handOver,
  patientNotFound,
  pickUp,
  reachPatient,
  reportBreakdown,
  savePatient,
  startDriving,
  type Ctx,
} from './engine';
import type { Actor, AppData, EmergencyRequest } from './types';

export type DriverStep = { id: number } & (
  | { kind: 'start' | 'reach' | 'pickUp' | 'notFound' | 'handOver' | 'breakdown' }
  | { kind: 'hospital'; hospitalId: string }
  | { kind: 'patient'; patient: EmergencyRequest['patient']; familyPhone?: string }
);

/** REQ-TRK-06: only the assigned driver, only valid transitions. */
export function applyDriverStep(data: AppData, ctx: Ctx, ambulanceId: string, step: DriverStep): AppData {
  const request = findRequest(data, step.id);
  const ambulance = findAmbulance(data, ambulanceId);
  if (!request || !ambulance || request.ambulanceId !== ambulanceId) return data;
  const actor: Actor = { role: 'driver', nameKey: ambulance.driverKey };
  switch (step.kind) {
    case 'start':
      return startDriving(data, ctx, step.id, actor);
    case 'reach':
      return reachPatient(data, ctx, step.id, actor);
    case 'pickUp':
      return pickUp(data, ctx, step.id, actor);
    case 'notFound':
      return patientNotFound(data, ctx, step.id, actor);
    case 'handOver':
      return handOver(data, ctx, step.id, actor);
    case 'breakdown':
      return reportBreakdown(data, ctx, step.id, actor);
    case 'hospital':
      return confirmHospital(data, ctx, step.id, step.hospitalId, actor);
    case 'patient':
      return savePatient(data, ctx, step.id, step.patient, step.familyPhone, actor);
  }
}

/** REQ-TRK-07: updates saved without a network are sent together, and the dispatcher is told. */
export function sendQueued(data: AppData, ctx: Ctx, ambulanceId: string, steps: DriverStep[]): AppData {
  let next = data;
  for (const step of steps) {
    const applied = applyDriverStep(next, ctx, ambulanceId, step);
    if (applied !== next) next = alertDispatcher(applied, ctx, step.id, 'offline_updates');
  }
  return next;
}
