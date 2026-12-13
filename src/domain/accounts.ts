import type { Ctx } from './engine';
import type { AppData, Sessions, User } from './types';

const logged = (data: AppData, ctx: Ctx, action: string, sessions: Sessions): AppData => ({
  ...data,
  sessions,
  nextId: data.nextId + 1,
  audit: [...data.audit, { id: data.nextId, at: ctx.now, actor: { role: 'caller' }, action }],
});

export const isRegistered = (data: AppData, phone: string) => data.callers.some((c) => c.phone === phone);

export function signInCaller(data: AppData, ctx: Ctx, phone: string): AppData {
  if (!isRegistered(data, phone)) return data;
  return logged(data, ctx, 'login', { ...data.sessions, caller: { phone } });
}

/** REQ-ACC-01: a phone number can be registered once. */
export function registerCaller(data: AppData, ctx: Ctx, user: User): AppData {
  if (isRegistered(data, user.phone)) return data;
  return signInCaller({ ...data, callers: [...data.callers, user] }, ctx, user.phone);
}

export function signOutCaller(data: AppData, ctx: Ctx): AppData {
  return logged(data, ctx, 'logout', { ...data.sessions, caller: undefined });
}

export function setLocationConsent(data: AppData, location: 'granted' | 'denied'): AppData {
  const { caller } = data.sessions;
  return caller ? { ...data, sessions: { ...data.sessions, caller: { ...caller, location } } } : data;
}
