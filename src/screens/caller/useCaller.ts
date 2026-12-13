import { useApp } from '../../store/store';

/** The signed-in caller, or null. */
export function useCaller() {
  const data = useApp((s) => s.data);
  const session = data.sessions.caller;
  const user = session && data.callers.find((c) => c.phone === session.phone);
  return session && user ? { ...user, consent: session.location } : null;
}
