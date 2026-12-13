import { Baby, CarFront, HeartPulse, Siren, Wind, type LucideIcon } from 'lucide-react';
import type { EmergencyType } from '../domain/types';

export const EMERGENCY_TYPES: EmergencyType[] = ['accident', 'cardiac', 'breathing', 'pregnancy', 'other'];

export const TYPE_ICONS: Record<EmergencyType, LucideIcon> = {
  accident: CarFront,
  cardiac: HeartPulse,
  breathing: Wind,
  pregnancy: Baby,
  other: Siren,
};
