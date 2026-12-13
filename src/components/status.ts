// How each status is shown. Raw values never reach the screen.
import { Ambulance, Bell, CircleCheck, CircleX, Hospital, Hourglass, MapPin, ShieldCheck, type LucideIcon } from 'lucide-react';
import { config } from '../config';
import { isStale, locationAgeMs } from '../domain/offers';
import type { Ambulance as AmbulanceType, RequestStatus } from '../domain/types';
import type { MessageKey, T } from '../i18n';

export type Tone = 'warning' | 'primary' | 'info' | 'success' | 'emergency';

type Display = { label: MessageKey; icon: LucideIcon; tone: Tone };

const finding: Display = { label: 'status.finding', icon: Hourglass, tone: 'warning' };
const assigned: Display = { label: 'status.assigned', icon: ShieldCheck, tone: 'primary' };
const onWay: Display = { label: 'status.onWay', icon: Ambulance, tone: 'info' };
const pickedUp: Display = { label: 'status.pickedUp', icon: Ambulance, tone: 'primary' };
const toHospital: Display = { label: 'status.toHospital', icon: Hospital, tone: 'info' };
const handedOver: Display = { label: 'status.handedOver', icon: CircleCheck, tone: 'success' };
const ended: Display = { label: 'status.ended', icon: CircleX, tone: 'emergency' };

export const STATUS_DISPLAY: Record<RequestStatus, Display> = {
  requested: finding,
  offered: { label: 'status.waitingDriver', icon: Bell, tone: 'warning' },
  accepted: assigned,
  en_route: onWay,
  reached_patient: { label: 'status.withYou', icon: MapPin, tone: 'primary' },
  picked_up: pickedUp,
  going_to_hospital: toHospital,
  handed_over: handedOver,
  closed: handedOver,
  cancelled: ended,
  patient_not_found: ended,
  unfulfilled: ended,
};

export const STEPS: { label: MessageKey; icon: LucideIcon }[] = [
  { label: 'step.requested', icon: Hourglass },
  { label: 'step.onWay', icon: Ambulance },
  { label: 'step.withPatient', icon: MapPin },
  { label: 'step.toHospital', icon: Hospital },
  { label: 'step.handedOver', icon: CircleCheck },
];

export function stepIndex(status: RequestStatus): number {
  switch (status) {
    case 'accepted':
    case 'en_route':
      return 1;
    case 'reached_patient':
      return 2;
    case 'picked_up':
    case 'going_to_hospital':
      return 3;
    case 'handed_over':
    case 'closed':
      return 4;
    default:
      return 0;
  }
}

export const ageText = (t: T, ms: number) =>
  ms < 60_000 ? t('age.seconds', { n: Math.round(ms / 1000) }) : t('common.min', { n: Math.round(ms / 60_000) });

/** Location age in words, and whether it is too old to trust. */
export function locationFreshness(t: T, ambulance: AmbulanceType, now: number) {
  const ms = locationAgeMs(ambulance, now, config);
  const old = isStale(ambulance, now, config);
  return { old, text: old ? t('amb.old', { n: ageText(t, ms) }) : t('amb.fresh', { n: Math.round(ms / 1000) }) };
}
