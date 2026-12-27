import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PickupRequestPage from './pages/PickupRequest'
import { AuthProvider } from './context/Auth';

import LoginPage from './pages/Login';
import HomePage from './pages/Home';
import AboutPage from './pages/About';
import ContactPage from './pages/Contact';
import PublicServicesPage from './pages/PublicServices';

import DashboardPage from './pages/Dashboard';
import OrdersPage from './pages/Orders';
import CustomersPage from './pages/Customers';
import ServicesPage from './pages/Services';
import PaymentsPage from './pages/Payments';
import EmployeesPage from './pages/Employees';
import PickupRequestsPage from './pages/PickupRequests';
import PublicLayout from './components/layout/PublicLayout';
import MainLayout from './components/layout/MainLayout';

import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Área pública */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/servicos" element={<PublicServicesPage />} />
            <Route path="/sobre" element={<AboutPage />} />
            <Route path="/contactos" element={<ContactPage />} />
            <Route path="/solicitar-recolha" element={<PickupRequestPage />} />
          </Route>

          {/* Autenticação */}
          <Route path="/login" element={<LoginPage />} />

          {/* Área privada */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/payments" element={<PaymentsPage />} />

              <Route element={<AdminRoute />}>
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/pickup-requests" element={<PickupRequestsPage />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;