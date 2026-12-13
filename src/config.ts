// NFR-MNT-02: each limit can be set in .env.local, e.g. VITE_OFFER_TIMEOUT_MS=45000
import { DEFAULT_CONFIG, type Config } from './domain/config';

const envName = (key: string) => 'VITE_' + key.replace(/[A-Z]/g, (c) => '_' + c).toUpperCase();

export const config = Object.fromEntries(
  Object.entries(DEFAULT_CONFIG).map(([key, fallback]) => {
    const value = Number(import.meta.env[envName(key)]);
    return [key, value > 0 ? value : fallback];
  }),
) as Config;
