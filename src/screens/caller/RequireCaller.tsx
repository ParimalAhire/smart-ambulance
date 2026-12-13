import { Navigate, Outlet } from 'react-router-dom';
import { useCaller } from './useCaller';

export default function RequireCaller() {
  return useCaller() ? <Outlet /> : <Navigate to="/caller/welcome" replace />;
}
