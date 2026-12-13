import { legEtaMinutes, legPosition } from './geo';
import { isEnded } from './states';
import type { AppData, LatLng } from './types';

/** Everything the family page may see: location, ETA and destination. No patient data. */
export type FamilyView = {
  stage: 'going' | 'arrived';
  ambulance: LatLng;
  destination: LatLng;
  hospitalNameKey: string;
  etaMinutes: number;
};

export function familyView(data: AppData, token: string, now: number): FamilyView | null {
  const request = data.requests.find((r) => r.token === token);
  if (!request || isEnded(request.status)) return null;
  const hospital = data.hospitals.find((h) => h.id === request.hospitalId);
  if (!hospital || !request.leg) return null;
  return {
    stage: request.status === 'handed_over' ? 'arrived' : 'going',
    ambulance: legPosition(request.leg, now),
    destination: hospital.location,
    hospitalNameKey: hospital.nameKey,
    etaMinutes: legEtaMinutes(request.leg, now),
  };
}
