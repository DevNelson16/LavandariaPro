import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/Auth/useAuth';

function EmployeeRoute() {
    const { employee } = useAuth();

    if (!employee) {
        return <Navigate to="/cliente/dashboard" replace />;
    }

    return <Outlet />;
}

export default EmployeeRoute;