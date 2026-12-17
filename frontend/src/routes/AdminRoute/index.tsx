import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/Auth/useAuth';

function AdminRoute() {
    const { employee } = useAuth();

    if (employee?.role !== 'ADMIN') {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
}

export default AdminRoute;