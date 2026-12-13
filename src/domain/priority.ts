import type { EmergencyRequest, EmergencyType } from './types';

/** Lower number is served first. Cardiac and breathing are equal. */
export const PRIORITY: Record<EmergencyType, number> = {
  cardiac: 1,
  breathing: 1,
  accident: 2,
  pregnancy: 3,
  other: 4,
};

export function byPriority(a: EmergencyRequest, b: EmergencyRequest): number {
  return PRIORITY[a.type] - PRIORITY[b.type] || a.createdAt - b.createdAt;
}
