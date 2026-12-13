import { useOutletContext } from 'react-router-dom';
import type { DriverStep } from '../../domain/driver';
import type { Ambulance, AppData, EmergencyRequest } from '../../domain/types';

export type Driver = {
  /** Shared data with any updates that are still waiting for a network applied on top. */
  data: AppData;
  ambulance: Ambulance;
  request: EmergencyRequest | undefined;
  online: boolean;
  act: (step: DriverStep) => void;
};

export const useDriver = () => useOutletContext<Driver>();
