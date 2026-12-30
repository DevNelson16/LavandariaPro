import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/Auth/useAuth';

function ProtectedRoute() {
  const { isAuthenticated, employee, customer } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (customer && !employee) {
    return <Navigate to="/cliente/dashboard" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;