import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useT } from './i18n';
import C01Welcome from './screens/caller/C01Welcome';
import C02SignIn from './screens/caller/C02SignIn';
import C03Home from './screens/caller/C03Home';
import C04TypeLocation from './screens/caller/C04TypeLocation';
import C05Countdown from './screens/caller/C05Countdown';
import C06Tracking from './screens/caller/C06Tracking';
import CallerProfile from './screens/caller/CallerProfile';
import RequireCaller from './screens/caller/RequireCaller';
import DemoMenu from './screens/DemoMenu';
import DispatcherApp from './screens/dispatcher/DispatcherApp';
import W01Command from './screens/dispatcher/W01Command';
import W03Phone from './screens/dispatcher/W03Phone';
import W04Logs from './screens/dispatcher/W04Logs';
import H01Incoming from './screens/hospital/H01Incoming';
import H02Beds from './screens/hospital/H02Beds';
import HospitalApp from './screens/hospital/HospitalApp';
import D01Availability from './screens/driver/D01Availability';
import D03Trip from './screens/driver/D03Trip';
import D04Patient from './screens/driver/D04Patient';
import D05Hospital from './screens/driver/D05Hospital';
import DriverApp from './screens/driver/DriverApp';
import F01Tracking from './screens/family/F01Tracking';
import { clockStep, useApp } from './store/store';
import { useUi } from './store/ui';

export default function App() {
  const t = useT();
  const lang = useUi((s) => s.lang);
  const run = useApp((s) => s.run);
  const epoch = useApp((s) => s.data.epoch);
  const { epoch: seenEpoch, forget } = useUi();

  useEffect(() => {
    if (epoch !== seenEpoch) forget(epoch);
  }, [epoch, seenEpoch, forget]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t('app.name');
  }, [lang, t]);

  useEffect(() => {
    const timer = window.setInterval(() => run(clockStep), 1000);
    return () => window.clearInterval(timer);
  }, [run]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DemoMenu />} />

        <Route path="/caller/welcome" element={<C01Welcome />} />
        <Route path="/caller/signin" element={<C02SignIn />} />
        <Route element={<RequireCaller />}>
          <Route path="/caller" element={<C03Home />} />
          <Route path="/caller/request" element={<C04TypeLocation />} />
          <Route path="/caller/countdown" element={<C05Countdown />} />
          <Route path="/caller/track" element={<C06Tracking />} />
          <Route path="/caller/profile" element={<CallerProfile />} />
        </Route>

        <Route path="/track/:token" element={<F01Tracking />} />

        <Route path="/driver" element={<DriverApp />}>
          <Route index element={<D03Trip />} />
          <Route path="availability" element={<D01Availability />} />
          <Route path="patient" element={<D04Patient />} />
          <Route path="hospital" element={<D05Hospital />} />
        </Route>
        <Route path="/dispatcher" element={<DispatcherApp />}>
          <Route index element={<W01Command />} />
          <Route path="request/:id" element={<W01Command />} />
          <Route path="phone" element={<W03Phone />} />
          <Route path="logs" element={<W04Logs />} />
        </Route>
        <Route path="/hospital" element={<HospitalApp />}>
          <Route index element={<H01Incoming />} />
          <Route path="beds" element={<H02Beds />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
