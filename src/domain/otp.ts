import type { Config } from './config';

/** No SMS is sent in the prototype. Any six digits work, except 000000 which shows the wrong-code case. */
export function checkOtp(code: string, sentAt: number, now: number, config: Config): boolean {
  return /^\d{6}$/.test(code) && code !== '000000' && now - sentAt <= config.otpLifetimeMs;
}

export const normalisePhone = (value: string) => value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
export const isPhone = (value: string) => /^\d{10}$/.test(value);
