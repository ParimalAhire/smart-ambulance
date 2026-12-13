import { ageText, locationFreshness } from '../../components/status';
import type { Actor, Ambulance } from '../../domain/types';

export const DISPATCHER: Actor = { role: 'dispatcher', nameKey: 'name.meera' };

export const age = ageText;

export const ambulanceState = (a: Ambulance) =>
  a.lockedBy !== null ? 'amb.onTrip' : a.available ? 'amb.available' : 'amb.unavailable';

export const locationText = locationFreshness;
