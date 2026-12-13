import type { Config } from './config';
import { distanceM, travelSeconds } from './geo';
import type { Ambulance, EmergencyRequest } from './types';

export function locationAgeMs(ambulance: Ambulance, now: number, config: Config): number {
  return ambulance.gpsLostAt === undefined ? now % config.locationIntervalMs : now - ambulance.gpsLostAt;
}

export const isStale = (ambulance: Ambulance, now: number, config: Config) =>
  locationAgeMs(ambulance, now, config) > config.staleLocationMs;

/** Available, unlocked, fresh location, not already refused. Straight-line shortlist, ranked by travel time. */
export function rankCandidates(
  ambulances: Ambulance[],
  request: EmergencyRequest,
  now: number,
  config: Config,
): Ambulance[] {
  return ambulances
    .filter(
      (a) =>
        a.available &&
        a.lockedBy === null &&
        !isStale(a, now, config) &&
        !request.excludedAmbulances.includes(a.id),
    )
    .sort((a, b) => distanceM(a.position, request.location) - distanceM(b.position, request.location))
    .slice(0, config.shortlistSize)
    .sort((a, b) => travelSeconds(a.position, request.location) - travelSeconds(b.position, request.location));
}
