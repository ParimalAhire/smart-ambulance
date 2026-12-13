import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { HospitalShell } from '../../components/HospitalShell';
import { signOutStaff, touch } from '../../domain/staff';
import { useT } from '../../i18n';
import { beep } from '../../sound';
import { useApp } from '../../store/store';
import { useUi } from '../../store/ui';
import StaffSignIn from '../StaffSignIn';

export default function HospitalApp() {
  const t = useT();
  const { data, run } = useApp();
  const sound = useUi((s) => s.sound);
  const hospital = data.hospitals.find((h) => h.id === data.sessions.hospital?.hospitalId);
  const newest = data.hospitalAlerts.filter((a) => a.hospitalId === hospital?.id && a.response === 'pending').at(-1)?.id;

  useEffect(() => {
    if (newest !== undefined && sound) beep();
  }, [newest, sound]);

  if (!hospital) return <StaffSignIn role="hospital" />;

  const active = () => run((d, ctx) => touch(d, ctx, 'hospital'));
  return (
    <div onPointerDown={active} onKeyDown={active}>
      <HospitalShell
        name={t(hospital.nameKey)}
        onSignOut={() => run((d, ctx) => signOutStaff(d, ctx, 'hospital', { role: 'hospital', nameKey: 'name.nitin' }))}
      >
        <Outlet context={hospital} />
      </HospitalShell>
    </div>
  );
}
