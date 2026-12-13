// How each status is shown. Raw values never reach the screen.
import { Ambulance, Bell, CircleCheck, CircleX, Hospital, Hourglass, MapPin, type LucideIcon } from 'lucide-react';
import type { RequestStatus } from '../domain/types';
import type { MessageKey } from '../i18n';

export type Tone = 'warning' | 'primary' | 'success' | 'emergency';

type Display = { label: MessageKey; icon: LucideIcon; tone: Tone };

const finding: Display = { label: 'status.finding', icon: Hourglass, tone: 'warning' };
const onWay: Display = { label: 'status.onWay', icon: Ambulance, tone: 'primary' };
const toHospital: Display = { label: 'status.toHospital', icon: Hospital, tone: 'primary' };
const handedOver: Display = { label: 'status.handedOver', icon: CircleCheck, tone: 'success' };
const ended: Display = { label: 'status.ended', icon: CircleX, tone: 'emergency' };

export const STATUS_DISPLAY: Record<RequestStatus, Display> = {
  requested: finding,
  offered: { label: 'status.waitingDriver', icon: Bell, tone: 'warning' },
  accepted: onWay,
  en_route: onWay,
  reached_patient: { label: 'status.withYou', icon: MapPin, tone: 'primary' },
  picked_up: toHospital,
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
