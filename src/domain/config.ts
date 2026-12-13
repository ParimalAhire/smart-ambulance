/** Time limits and sizes. Change them in an env file (see README), not in code. */
export type Config = {
  countdownMs: number;
  offerTimeoutMs: number;
  staleLocationMs: number;
  locationIntervalMs: number;
  hospitalReplyMs: number;
  otpLifetimeMs: number;
  idleSignOutMs: number;
  notificationRetries: number;
  shortlistSize: number;
  duplicateRadiusM: number;
  duplicateWindowMs: number;
  retentionDays: number;
};

export const DEFAULT_CONFIG: Config = {
  countdownMs: 5_000,
  offerTimeoutMs: 30_000,
  staleLocationMs: 30_000,
  locationIntervalMs: 5_000,
  hospitalReplyMs: 60_000,
  otpLifetimeMs: 5 * 60_000,
  idleSignOutMs: 30 * 60_000,
  notificationRetries: 3,
  shortlistSize: 3,
  duplicateRadiusM: 100,
  duplicateWindowMs: 5 * 60_000,
  retentionDays: 365,
};
