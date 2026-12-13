import { travelSeconds } from './geo';
import type { EmergencyRequest, EmergencyType, Facility, Hospital } from './types';

export const REQUIRED_FACILITY: Record<EmergencyType, Facility> = {
  cardiac: 'cardiac',
  breathing: 'icu',
  accident: 'trauma',
  pregnancy: 'maternity',
  other: 'emergency',
};

/** Old hospital data is shown in amber, but the hospital can still be chosen. */
export const OLD_HOSPITAL_DATA_MS = 30 * 60_000;

export function suggestHospitals(hospitals: Hospital[], request: EmergencyRequest): Hospital[] {
  const facility = REQUIRED_FACILITY[request.type];
  return hospitals
    .filter((h) => h.beds > 0 && h.facilities.includes(facility) && !request.declinedHospitals.includes(h.id))
    .sort((a, b) => travelSeconds(request.location, a.location) - travelSeconds(request.location, b.location));
}
