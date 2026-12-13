import { describe, expect, it } from 'vitest';
import { seed } from '../data/seed';
import { autopilot } from './autopilot';
import { DEFAULT_CONFIG } from './config';
import {
  assignAmbulance,
  cancelRequest,
  closeRequest,
  confirmHospital,
  context,
  createRequest,
  findAmbulance,
  findRequest,
  handOver,
  markUnfulfilled,
  patientNotFound,
  pickUp,
  reachPatient,
  reportBreakdown,
  respondToOffer,
  savePatient,
  setAvailability,
  startDriving,
  tick,
  type NewRequest,
} from './engine';
import { familyView } from './family';
import { suggestHospitals } from './hospitals';
import { checkOtp } from './otp';
import { byPriority } from './priority';
import { InvalidTransition, transition } from './states';
import type { AppData, EmergencyRequest } from './types';

const T0 = 1_800_000_000_000;
const at = (s: number) => context(T0 + s * 1000);
const caller = { role: 'caller' as const };
const driver = { role: 'driver' as const };
const meera = { role: 'dispatcher' as const };

const sos = (over: Partial<NewRequest> = {}): NewRequest => ({
  type: 'cardiac',
  location: { lat: 18.677, lng: 73.897 },
  callerPhone: '9000000001',
  forSelf: true,
  enteredBy: 'caller',
  ...over,
});

/** A fresh sample data set with one new SOS, which is request 4. */
const raise = (over: Partial<NewRequest> = {}): AppData => createRequest(seed(T0), at(0), sos(over), caller);
const status = (d: AppData, id = 4) => findRequest(d, id)!.status;

/** Takes request 4 to Picked up, driven by Ravi. */
function toPickedUp(d = raise()): AppData {
  d = respondToOffer(d, at(5), 4, 'a1', true, driver);
  d = startDriving(d, at(6), 4, driver);
  d = reachPatient(d, at(40), 4, driver);
  return pickUp(d, at(50), 4, driver);
}

describe('transitions', () => {
  it('rejects an invalid step', () => {
    expect(() => transition(findRequest(raise(), 4)!, 'closed', T0)).toThrow(InvalidTransition);
  });
});

describe('priority', () => {
  it('puts cardiac and breathing first, oldest first within a level', () => {
    const r = (type: EmergencyRequest['type'], createdAt: number) => ({ type, createdAt }) as EmergencyRequest;
    const list = [r('other', 1), r('pregnancy', 2), r('breathing', 9), r('accident', 3), r('cardiac', 5)];
    expect(list.sort(byPriority).map((x) => x.type)).toEqual(['cardiac', 'breathing', 'accident', 'pregnancy', 'other']);
  });
});

describe('dispatch', () => {
  it('offers to the nearest free ambulance and locks it', () => {
    const d = raise();
    expect(status(d)).toBe('offered');
    expect(findRequest(d, 4)!.ambulanceId).toBe('a1');
    expect(findAmbulance(d, 'a1')!.lockedBy).toBe(4);
  });

  it('creates nothing without a location', () => {
    const data = seed(T0);
    expect(createRequest(data, at(0), sos({ location: null }), caller)).toBe(data);
  });

  it('moves on after 30 s and does not offer that ambulance again', () => {
    let d = tick(raise(), at(29));
    expect(findRequest(d, 4)!.ambulanceId).toBe('a1');
    d = tick(d, at(30));
    expect(findRequest(d, 4)!.ambulanceId).toBe('a2');
    expect(findAmbulance(d, 'a1')!.lockedBy).toBeNull();
    d = tick(d, at(60));
    expect(status(d)).toBe('requested');
    expect(findRequest(d, 4)!.excludedAmbulances).toEqual(['a1', 'a2']);
    expect(d.dispatcherAlerts.some((a) => a.requestId === 4 && a.kind === 'no_ambulance' && !a.resolved)).toBe(true);
  });

  it('ignores a late answer and an answer from another driver', () => {
    const d = raise();
    expect(respondToOffer(d, at(31), 4, 'a1', true, driver)).toBe(d);
    expect(respondToOffer(d, at(5), 4, 'a2', true, driver)).toBe(d);
  });

  it('does not use an old location', () => {
    let data = seed(T0);
    data = { ...data, ambulances: data.ambulances.map((a) => (a.id === 'a1' ? { ...a, gpsLostAt: T0 - 31_000 } : a)) };
    expect(findRequest(createRequest(data, at(0), sos(), caller), 4)!.ambulanceId).toBe('a2');
  });

  it('never gives one ambulance two requests', () => {
    let d = createRequest(raise(), at(1), sos({ callerPhone: '9000000031' }), caller);
    expect(findRequest(d, 5)!.ambulanceId).toBe('a2');
    d = assignAmbulance(d, at(2), 3, 'a1', 'test', meera);
    expect(status(d, 3)).toBe('requested');
  });

  it('keeps a driver available during a trip', () => {
    const d = raise();
    expect(setAvailability(d, at(1), 'a1', false, driver)).toBe(d);
  });

  it('reassigns on breakdown before pickup and alerts after it', () => {
    let d = respondToOffer(raise(), at(5), 4, 'a1', true, driver);
    d = reportBreakdown(d, at(6), 4, meera);
    expect(findRequest(d, 4)).toMatchObject({ ambulanceId: 'a2', status: 'offered', ambulanceChanged: true });
    const late = reportBreakdown(toPickedUp(), at(60), 4, meera);
    expect(late.dispatcherAlerts.some((a) => a.kind === 'breakdown_after_pickup')).toBe(true);
  });

  it('lets a dispatcher assign by hand, close with a reason, or mark unfulfilled with a reason', () => {
    const data = seed(T0);
    expect(status(assignAmbulance(data, at(1), 3, 'a1', 'nearest', meera), 3)).toBe('offered');
    expect(markUnfulfilled(data, at(1), 3, '  ', meera)).toBe(data);
    expect(status(markUnfulfilled(data, at(1), 3, 'none free', meera), 3)).toBe('unfulfilled');
    expect(closeRequest(data, at(1), 3, '', meera)).toBe(data);
    expect(status(closeRequest(data, at(1), 3, 'duplicate', meera), 3)).toBe('cancelled');
  });
});

describe('duplicate flag', () => {
  it('flags the same phone without delaying dispatch', () => {
    const d = createRequest(raise(), at(60), sos(), caller);
    expect(findRequest(d, 5)).toMatchObject({ duplicate: true, status: 'offered' });
  });
  it('flags a nearby recent request from another phone only', () => {
    const near = createRequest(raise(), at(60), sos({ callerPhone: '9000000040' }), caller);
    expect(findRequest(near, 5)!.duplicate).toBe(true);
    const later = createRequest(raise(), at(400), sos({ callerPhone: '9000000040' }), caller);
    expect(findRequest(later, 5)!.duplicate).toBe(false);
  });
});

describe('cancel', () => {
  it('frees the ambulance before pickup', () => {
    let d = respondToOffer(raise(), at(5), 4, 'a1', true, driver);
    d = cancelRequest(d, at(8), 4, caller);
    expect(status(d)).toBe('cancelled');
    expect(findAmbulance(d, 'a1')!.lockedBy).toBeNull();
  });
  it('is refused after pickup and saves a dispatcher alert', () => {
    const d = cancelRequest(toPickedUp(), at(55), 4, caller);
    expect(status(d)).toBe('picked_up');
    expect(d.dispatcherAlerts.some((a) => a.requestId === 4 && a.kind === 'cancel_after_pickup')).toBe(true);
  });
  it('allows patient not found only at the patient', () => {
    let d = respondToOffer(raise(), at(5), 4, 'a1', true, driver);
    expect(patientNotFound(d, at(6), 4, driver)).toBe(d);
    d = reachPatient(startDriving(d, at(6), 4, driver), at(40), 4, driver);
    d = patientNotFound(d, at(41), 4, driver);
    expect(status(d)).toBe('patient_not_found');
    expect(findAmbulance(d, 'a1')!.lockedBy).toBeNull();
  });
});

describe('hospital', () => {
  it('excludes hospitals with no bed, missing facility or an earlier decline', () => {
    const data = seed(T0);
    const request = { ...findRequest(raise(), 4)! };
    expect(suggestHospitals(data.hospitals, request).map((h) => h.id)).toEqual(['h2']);
    expect(suggestHospitals(data.hospitals, { ...request, declinedHospitals: ['h2'] })).toEqual([]);
    expect(suggestHospitals(data.hospitals, { ...request, type: 'other' }).map((h) => h.id)).not.toContain('h4');
  });

  it('never waits for the hospital reply', () => {
    let d = confirmHospital(toPickedUp(), at(60), 4, 'h2', driver);
    expect(status(d)).toBe('going_to_hospital');
    d = tick(d, at(121));
    expect(d.hospitalAlerts.find((a) => a.requestId === 4)!.response).toBe('no_reply');
    expect(d.dispatcherAlerts.some((a) => a.kind === 'hospital_no_reply' && a.requestId === 4)).toBe(true);
    d = handOver(d, at(130), 4, driver);
    expect(status(d)).toBe('closed');
    expect(findAmbulance(d, 'a1')!.lockedBy).toBeNull();
  });
});

describe('tracking link', () => {
  const sms = (d: AppData) => d.notifications.filter((n) => n.kind === 'tracking');

  it('goes to the emergency contact for Myself', () => {
    expect(sms(confirmHospital(toPickedUp(), at(60), 4, 'h2', driver)).map((n) => n.to)).toEqual(['9000000005']);
  });

  it('never goes to the emergency contact for Someone else', () => {
    let d = toPickedUp(raise({ forSelf: false }));
    d = confirmHospital(d, at(60), 4, 'h2', driver);
    expect(sms(d)).toEqual([]);
    d = savePatient(d, at(61), 4, { name: 'x' }, '9000000055', driver);
    expect(sms(d).map((n) => n.to)).toEqual(['9000000055']);
  });

  it('shows no patient data and expires when the trip closes', () => {
    let d = confirmHospital(toPickedUp(), at(60), 4, 'h2', driver);
    const token = findRequest(d, 4)!.token!;
    expect(token).toMatch(/^[0-9a-f]{32}$/);
    expect(Object.keys(familyView(d, token, T0 + 61_000)!).sort()).toEqual(
      ['ambulance', 'destination', 'etaMinutes', 'hospitalNameKey', 'stage'],
    );
    d = handOver(d, at(90), 4, driver);
    expect(familyView(d, token, T0 + 91_000)).toBeNull();
  });

  it('records three retries for a message that cannot be delivered', () => {
    let d = toPickedUp(raise({ forSelf: false, familyPhone: '9000009999' }));
    d = confirmHospital(d, at(60), 4, 'h2', driver);
    expect(sms(d)[0]).toMatchObject({ status: 'failed' });
    expect(sms(d)[0].attempts).toHaveLength(1 + DEFAULT_CONFIG.notificationRetries);
    expect(d.dispatcherAlerts.some((a) => a.kind === 'message_failed')).toBe(true);
  });
});

describe('codes', () => {
  it('rejects a wrong or expired code', () => {
    expect(checkOtp('123456', T0, T0 + 1000, DEFAULT_CONFIG)).toBe(true);
    expect(checkOtp('000000', T0, T0 + 1000, DEFAULT_CONFIG)).toBe(false);
    expect(checkOtp('12345', T0, T0 + 1000, DEFAULT_CONFIG)).toBe(false);
    expect(checkOtp('123456', T0, T0 + DEFAULT_CONFIG.otpLifetimeMs + 1, DEFAULT_CONFIG)).toBe(false);
  });
});

describe('played roles', () => {
  const run = (d: AppData, seconds: number) => {
    for (let s = 1; s <= seconds; s++) d = autopilot(tick(d, at(s)), at(s));
    return d;
  };

  it('takes a new request to the end when no driver or hospital is signed in', () => {
    expect(status(run(raise(), 300))).toBe('closed');
  });

  it('leaves a signed-in driver to answer', () => {
    const d = { ...raise(), sessions: { driver: { ambulanceId: 'a1' } } };
    expect(status(run(d, 10))).toBe('offered');
  });
});
