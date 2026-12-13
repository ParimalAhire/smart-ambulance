import { Outlet } from 'react-router-dom';
import { DispatcherShell } from '../../components/DispatcherShell';
import { signOutStaff, touch } from '../../domain/staff';
import { useApp } from '../../store/store';
import StaffSignIn from '../StaffSignIn';
import { DISPATCHER } from './shared';

export default function DispatcherApp() {
  const session = useApp((s) => s.data.sessions.dispatcher);
  const run = useApp((s) => s.run);
  if (!session) return <StaffSignIn role="dispatcher" />;

  const active = () => run((d, ctx) => touch(d, ctx, 'dispatcher'));
  return (
    <div onPointerDown={active} onKeyDown={active}>
      <DispatcherShell onSignOut={() => run((d, ctx) => signOutStaff(d, ctx, 'dispatcher', DISPATCHER))}>
        <Outlet />
      </DispatcherShell>
    </div>
  );
}
