import { config } from '../../config';
import { isStale, locationAgeMs } from '../../domain/offers';
import type { Actor, Ambulance } from '../../domain/types';
import type { T } from '../../i18n';

export const DISPATCHER: Actor = { role: 'dispatcher', nameKey: 'name.meera' };

export const age = (t: T, ms: number) =>
  ms < 60_000 ? t('age.seconds', { n: Math.round(ms / 1000) }) : t('common.min', { n: Math.round(ms / 60_000) });

export const ambulanceState = (a: Ambulance) =>
  a.lockedBy !== null ? 'amb.onTrip' : a.available ? 'amb.available' : 'amb.unavailable';

/** Location age in words, and whether it is too old to trust. */
export function locationText(t: T, ambulance: Ambulance, now: number) {
  const ms = locationAgeMs(ambulance, now, config);
  const old = isStale(ambulance, now, config);
  return { old, text: old ? t('amb.old', { n: age(t, ms) }) : t('amb.fresh', { n: Math.round(ms / 1000) }) };
}
