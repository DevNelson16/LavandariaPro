import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/Auth/useAuth';

function CustomerRoute() {
  const { customer, employee, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/cliente/login" replace />;
  }

  if (!customer || employee) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default CustomerRoute;
