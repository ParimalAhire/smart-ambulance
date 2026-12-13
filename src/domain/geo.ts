import type { LatLng, Leg } from './types';

const EARTH_M = 6_371_000;
const rad = (deg: number) => (deg * Math.PI) / 180;

export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.sqrt(h));
}

/** Estimated road travel: straight line plus 30% for roads, at 30 km/h. */
export function travelSeconds(a: LatLng, b: LatLng): number {
  return Math.round((distanceM(a, b) * 1.3) / (30_000 / 3600));
}

/** Travel is speeded up so a whole trip can be shown in a few minutes. */
export function makeLeg(from: LatLng, to: LatLng, now: number): Leg {
  const etaSeconds = travelSeconds(from, to);
  const durationMs = Math.min(60_000, Math.max(25_000, (etaSeconds * 1000) / 5));
  return { from, to, startedAt: now, durationMs, etaSeconds };
}

/** Fraction of the leg covered, moving in steps of one location update. */
export function legProgress(leg: Leg, now: number, stepMs = 5_000): number {
  const elapsed = Math.max(0, now - leg.startedAt);
  if (elapsed >= leg.durationMs) return 1;
  return (Math.floor(elapsed / stepMs) * stepMs) / leg.durationMs;
}

export function legPosition(leg: Leg, now: number, stepMs = 5_000): LatLng {
  const p = legProgress(leg, now, stepMs);
  return {
    lat: leg.from.lat + (leg.to.lat - leg.from.lat) * p,
    lng: leg.from.lng + (leg.to.lng - leg.from.lng) * p,
  };
}

/** Minutes left, or 0 when the ambulance has arrived. */
export function legEtaMinutes(leg: Leg, now: number, stepMs = 5_000): number {
  return Math.ceil((leg.etaSeconds * (1 - legProgress(leg, now, stepMs))) / 60);
}
