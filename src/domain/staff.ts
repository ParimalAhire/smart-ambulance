// Staff sign-in, idle sign-out, access logging and hospital capacity.

import { alertDispatcher, log, type Ctx } from './engine';
import { isEnded } from './states';
import type { Actor, AppData, Facility, Sessions } from './types';

export type StaffMember = {
  phone: string;
  password: string;
  role: 'driver' | 'dispatcher' | 'hospital';
  nameKey: string;
  ambulanceId?: string;
  hospitalId?: string;
};

/** REQ-ACC-02. Returns the same data when the phone, password or role does not match. */
export function signInStaff(
  data: AppData,
  ctx: Ctx,
  staff: readonly StaffMember[],
  role: StaffMember['role'],
  phone: string,
  password: string,
): AppData {
  const member = staff.find((s) => s.role === role && s.phone === phone && s.password === password);
  if (!member) return data;
  const sessions: Sessions = { ...data.sessions };
  if (role === 'driver') sessions.driver = { ambulanceId: member.ambulanceId! };
  if (role === 'dispatcher') sessions.dispatcher = { phone, lastSeenAt: ctx.now };
  if (role === 'hospital') sessions.hospital = { hospitalId: member.hospitalId!, lastSeenAt: ctx.now };
  return log({ ...data, sessions }, ctx, { role, nameKey: member.nameKey }, 'login');
}

export function signOutStaff(data: AppData, ctx: Ctx, role: StaffMember['role'], actor: Actor): AppData {
  if (!data.sessions[role]) return data;
  return log({ ...data, sessions: { ...data.sessions, [role]: undefined } }, ctx, actor, 'logout');
}

/** Notes dashboard activity, at most once a minute. */
export function touch(data: AppData, ctx: Ctx, role: 'dispatcher' | 'hospital'): AppData {
  const session = data.sessions[role];
  if (!session || ctx.now - session.lastSeenAt < 60_000) return data;
  return { ...data, sessions: { ...data.sessions, [role]: { ...session, lastSeenAt: ctx.now } } };
}

/** NFR-SEC-04 and OTH-02: idle dashboards are signed out, and old patient details are removed. */
export function expire(data: AppData, ctx: Ctx): AppData {
  let next = data;
  const active = data.requests.filter((r) => !isEnded(r.status));
  const idle = (at: number) => ctx.now - at >= ctx.config.idleSignOutMs;
  const { dispatcher, hospital } = data.sessions;

  if (dispatcher && idle(dispatcher.lastSeenAt) && active.length === 0)
    next = signOutStaff(next, ctx, 'dispatcher', { role: 'system' });
  if (hospital && idle(hospital.lastSeenAt) && !active.some((r) => r.hospitalId === hospital.hospitalId))
    next = signOutStaff(next, ctx, 'hospital', { role: 'system' });

  const keepMs = ctx.config.retentionDays * 86_400_000;
  const tooOld = (r: AppData['requests'][number]) => !!r.patient && isEnded(r.status) && ctx.now - r.updatedAt > keepMs;
  if (next.requests.some(tooOld))
    next = { ...next, requests: next.requests.map((r) => (tooOld(r) ? { ...r, patient: undefined } : r)) };
  return next;
}

/** REQ-AUD-02: viewing patient data is logged, once in five minutes for the same person and request. */
export function logAccess(data: AppData, ctx: Ctx, actor: Actor, requestId: number): AppData {
  const recent = data.audit.some(
    (e) =>
      e.action === 'patient.viewed' &&
      e.requestId === requestId &&
      e.actor.role === actor.role &&
      ctx.now - e.at < 5 * 60_000,
  );
  return recent ? data : log(data, ctx, actor, 'patient.viewed', requestId);
}

/** REQ-HOS-01: beds never go below zero, and every change is time-stamped. */
export function updateHospital(
  data: AppData,
  ctx: Ctx,
  hospitalId: string,
  change: { beds?: number; facilities?: Facility[] },
  actor: Actor,
): AppData {
  const hospitals = data.hospitals.map((h) =>
    h.id === hospitalId
      ? {
          ...h,
          beds: Math.max(0, Math.floor(change.beds ?? h.beds)),
          facilities: change.facilities ?? h.facilities,
          updatedAt: ctx.now,
        }
      : h,
  );
  return log({ ...data, hospitals }, ctx, actor, 'hospital.capacity');
}

export function resolveAlert(data: AppData, ctx: Ctx, alertId: number, actor: Actor): AppData {
  const alert = data.dispatcherAlerts.find((a) => a.id === alertId && !a.resolved);
  if (!alert) return data;
  const dispatcherAlerts = data.dispatcherAlerts.map((a) => (a === alert ? { ...a, resolved: true } : a));
  return log({ ...data, dispatcherAlerts }, ctx, actor, 'alert.handled', alert.requestId);
}

export { alertDispatcher };
