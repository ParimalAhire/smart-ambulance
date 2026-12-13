import { describe, expect, it } from 'vitest';
import { seed, STAFF } from '../data/seed';
import { autopilot } from './autopilot';
import { applyDriverStep, sendQueued, type DriverStep } from './driver';
import { context, createRequest, findRequest, hospitalRespond, respondToOffer } from './engine';
import { expire, logAccess, signInStaff, updateHospital } from './staff';
import type { AppData } from './types';

const T0 = 1_800_000_000_000;
const at = (s: number) => context(T0 + s * 1000);
const meera = { role: 'dispatcher' as const };

const raise = (): AppData => {
  const d = createRequest(
    seed(T0),
    at(0),
    { type: 'accident', location: { lat: 18.677, lng: 73.897 }, callerPhone: '9000000001', forSelf: true, enteredBy: 'caller' },
    { role: 'caller' },
  );
  return respondToOffer(d, at(2), 4, 'a1', true, { role: 'driver' });
};

const trip: DriverStep[] = [
  { kind: 'start', id: 4 },
  { kind: 'reach', id: 4 },
  { kind: 'pickUp', id: 4 },
  { kind: 'hospital', id: 4, hospitalId: 'h1' },
];
const drive = (d: AppData) => trip.reduce((x, step) => applyDriverStep(x, at(10), 'a1', step), d);

describe('staff sign-in', () => {
  it('accepts the right password and rejects a wrong one or another role', () => {
    const d = seed(T0);
    expect(signInStaff(d, at(0), STAFF, 'driver', '9000000002', 'drive123').sessions.driver).toEqual({ ambulanceId: 'a1' });
    expect(signInStaff(d, at(0), STAFF, 'driver', '9000000002', 'wrong')).toBe(d);
    expect(signInStaff(d, at(0), STAFF, 'dispatcher', '9000000002', 'drive123')).toBe(d);
  });

  it('signs an idle dashboard out after 30 minutes, but not during a trip', () => {
    const d = signInStaff(seed(T0), at(0), STAFF, 'dispatcher', '9000000003', 'dispatch123');
    expect(expire(d, at(1800)).sessions.dispatcher).toBeDefined();
    const quiet = { ...d, requests: [] };
    expect(expire(quiet, at(1799)).sessions.dispatcher).toBeDefined();
    expect(expire(quiet, at(1800)).sessions.dispatcher).toBeUndefined();
  });
});

describe('driver steps', () => {
  it('lets only the assigned driver move the trip', () => {
    const d = raise();
    expect(applyDriverStep(d, at(5), 'a2', { kind: 'start', id: 4 })).toBe(d);
    expect(findRequest(drive(d), 4)!.status).toBe('going_to_hospital');
  });

  it('sends saved updates together and tells the dispatcher', () => {
    const d = sendQueued(raise(), at(60), 'a1', trip);
    expect(findRequest(d, 4)!.status).toBe('going_to_hospital');
    expect(d.dispatcherAlerts.some((a) => a.kind === 'offline_updates' && a.requestId === 4)).toBe(true);
  });

  it('switches a played driver to another hospital after a decline', () => {
    let d = drive(raise());
    const alert = d.hospitalAlerts.find((a) => a.requestId === 4)!;
    d = hospitalRespond(d, at(20), alert.id, false, { role: 'hospital' });
    expect(findRequest(d, 4)!.declinedHospitals).toEqual(['h1']);
    // No other sample hospital has trauma care, so it stays on course and the dispatcher is alerted.
    expect(findRequest(autopilot(d, at(21)), 4)!.hospitalId).toBe('h1');
    d = { ...d, hospitals: d.hospitals.map((h) => (h.id === 'h2' ? { ...h, facilities: ['trauma' as const] } : h)) };
    expect(findRequest(autopilot(d, at(22)), 4)!.hospitalId).toBe('h2');
  });
});

describe('hospital and audit', () => {
  it('never stores a negative bed count and records the time', () => {
    const d = updateHospital(seed(T0), at(9), 'h1', { beds: -3 }, { role: 'hospital' });
    expect(d.hospitals[0]).toMatchObject({ beds: 0, updatedAt: T0 + 9000 });
  });

  it('logs patient-data access once in five minutes', () => {
    let d = logAccess(seed(T0), at(0), meera, 1);
    expect(logAccess(d, at(100), meera, 1)).toBe(d);
    d = logAccess(d, at(400), meera, 1);
    expect(d.audit.filter((e) => e.action === 'patient.viewed')).toHaveLength(2);
  });
});
