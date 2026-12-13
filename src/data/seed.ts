// Fictional sample data from docs/SAMPLE_DATA.md.
import { makeLeg } from '../domain/geo';
import type { AppData, AuditEntry, EmergencyRequest, LatLng } from '../domain/types';

export const CENTRE: LatLng = { lat: 18.677, lng: 73.897 };
export const DISPATCHER_PHONE = '9000000099';

const at = (dLat: number, dLng: number): LatLng => ({ lat: CENTRE.lat + dLat, lng: CENTRE.lng + dLng });

/** Staff are pre-registered. No password is shown on screen; see the README. */
export const STAFF = [
  { phone: '9000000002', password: 'drive123', role: 'driver', nameKey: 'name.ravi', ambulanceId: 'a1' },
  { phone: '9000000003', password: 'dispatch123', role: 'dispatcher', nameKey: 'name.meera' },
  { phone: '9000000004', password: 'hospital123', role: 'hospital', nameKey: 'name.nitin', hospitalId: 'h1' },
] as const;

export function seed(now: number): AppData {
  const min = 60_000;
  const ago = (ms: number) => now - ms;

  const sample = (
    id: number,
    r: Pick<EmergencyRequest, 'type' | 'status' | 'callerPhone' | 'location' | 'createdAt'> &
      Partial<EmergencyRequest>,
  ): EmergencyRequest => ({
    id,
    enteredBy: 'caller',
    forSelf: true,
    updatedAt: r.createdAt,
    excludedAmbulances: [],
    declinedHospitals: [],
    duplicate: false,
    verified: false,
    ambulanceChanged: false,
    frozen: true,
    ...r,
  });

  const requests: EmergencyRequest[] = [
    sample(1, {
      type: 'accident',
      status: 'going_to_hospital',
      callerPhone: '9000000021',
      location: at(0.012, 0.02),
      createdAt: ago(14 * min),
      updatedAt: ago(3 * min),
      ambulanceId: 'a3',
      hospitalId: 'h1',
      token: '5f0c1d9a7b3e4c26a8d1f04b9e6c7a12',
      leg: { ...makeLeg(at(0.012, 0.02), at(0.025, -0.015), ago(10_000)), durationMs: 60 * min },
    }),
    sample(2, {
      type: 'pregnancy',
      status: 'accepted',
      callerPhone: '9000000022',
      location: at(-0.018, -0.012),
      createdAt: ago(2 * min),
      enteredBy: 'dispatcher',
      ambulanceId: 'a4',
    }),
    sample(3, {
      type: 'breathing',
      status: 'requested',
      callerPhone: '9000000023',
      location: at(-0.004, 0.016),
      createdAt: ago(40_000),
      // Both free drivers have already refused or missed it, so it waits for the dispatcher.
      excludedAmbulances: ['a1', 'a2'],
      frozen: false,
    }),
  ];

  const meera = { role: 'dispatcher' as const, nameKey: 'name.meera' };
  const system = { role: 'system' as const };
  const caller = { role: 'caller' as const };
  const driver = (nameKey: string) => ({ role: 'driver' as const, nameKey });
  const entries: Omit<AuditEntry, 'id'>[] = [
    { at: ago(14 * min), actor: caller, action: 'request.created', requestId: 1 },
    { at: ago(13 * min), actor: driver('name.kiran'), action: 'status.accepted', requestId: 1 },
    { at: ago(3 * min), actor: driver('name.kiran'), action: 'status.going_to_hospital', requestId: 1 },
    { at: ago(2 * min), actor: meera, action: 'request.created', requestId: 2 },
    { at: ago(100_000), actor: driver('name.sachin'), action: 'status.accepted', requestId: 2 },
    { at: ago(40_000), actor: caller, action: 'request.created', requestId: 3 },
    { at: ago(30_000), actor: driver('name.ravi'), action: 'offer.rejected', requestId: 3 },
    { at: ago(5_000), actor: system, action: 'offer.timeout', requestId: 3 },
  ];

  return {
    epoch: now,
    nextId: 100,
    nextRequestId: 4,
    callers: [{ nameKey: 'name.asha', phone: '9000000001', emergencyContact: '9000000005' }],
    requests,
    offers: [],
    ambulances: [
      { id: 'a1', vehicle: 'MH-14-AB-1001', driverKey: 'name.ravi', driverPhone: '9000000002', available: true, lockedBy: null, position: at(0.008, -0.006) },
      { id: 'a2', vehicle: 'MH-14-AB-1002', driverKey: 'name.imran', driverPhone: '9000000012', available: true, lockedBy: null, position: at(-0.015, 0.012) },
      { id: 'a3', vehicle: 'MH-14-AB-1003', driverKey: 'name.kiran', driverPhone: '9000000013', available: true, lockedBy: 1, position: at(0.02, 0.018), gpsLostAt: ago(40_000) },
      { id: 'a4', vehicle: 'MH-14-AB-1004', driverKey: 'name.sachin', driverPhone: '9000000014', available: true, lockedBy: 2, position: at(-0.022, -0.02) },
    ],
    hospitals: [
      { id: 'h1', nameKey: 'hospital.city', location: at(0.025, -0.015), beds: 5, facilities: ['emergency', 'icu', 'trauma'], updatedAt: ago(4 * min) },
      { id: 'h2', nameKey: 'hospital.heart', location: at(-0.03, 0.02), beds: 2, facilities: ['emergency', 'icu', 'cardiac'], updatedAt: ago(12 * min) },
      { id: 'h3', nameKey: 'hospital.maternity', location: at(0.012, 0.03), beds: 3, facilities: ['emergency', 'maternity'], updatedAt: ago(45 * min) },
      { id: 'h4', nameKey: 'hospital.general', location: at(-0.01, -0.028), beds: 0, facilities: ['emergency'], updatedAt: ago(8 * min) },
    ],
    hospitalAlerts: [
      { id: 90, requestId: 1, hospitalId: 'h1', sentAt: ago(3 * min), response: 'accepted', respondedAt: ago(150_000) },
    ],
    notifications: [],
    dispatcherAlerts: [{ id: 91, requestId: 3, kind: 'no_ambulance', at: ago(5_000), resolved: false }],
    audit: entries.map((e, i) => ({ id: i + 1, ...e })),
    sessions: {},
  };
}
