import type { Config } from './config';
import { distanceM } from './geo';
import { isEnded } from './states';
import type { EmergencyRequest, LatLng } from './types';

/** Flag only. Dispatch never waits for this. */
export function isPossibleDuplicate(
  requests: EmergencyRequest[],
  incoming: { callerPhone: string; location: LatLng },
  now: number,
  config: Config,
): boolean {
  return requests.some(
    (r) =>
      !isEnded(r.status) &&
      (r.callerPhone === incoming.callerPhone ||
        (distanceM(r.location, incoming.location) <= config.duplicateRadiusM &&
          now - r.createdAt <= config.duplicateWindowMs)),
  );
}
