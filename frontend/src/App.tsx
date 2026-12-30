import { BrowserRouter, Routes, Route } from 'react-router-dom';
import CustomerLoginPage from './pages/CustomerLogin';
import { AuthProvider } from './context/Auth';

import PickupRequestPage from './pages/PickupRequest';
import LoginPage from './pages/Login';
import HomePage from './pages/Home';
import AboutPage from './pages/About';
import ContactPage from './pages/Contact';
import PublicServicesPage from './pages/PublicServices';
import CustomerActivationPage from './pages/CustomerActivation';
import DashboardPage from './pages/Dashboard';
import OrdersPage from './pages/Orders';
import CustomersPage from './pages/Customers';
import ServicesPage from './pages/Services';
import PaymentsPage from './pages/Payments';
import EmployeesPage from './pages/Employees';
import PickupRequestsPage from './pages/PickupRequests';

import CustomerDashboardPage from './pages/CustomerDashboard';
import CustomerLayout from './components/layout/CustomerLayout';
import CustomerRoute from './routes/CustomerRoute';

import PublicLayout from './components/layout/PublicLayout';
import MainLayout from './components/layout/MainLayout';

import ProtectedRoute from './routes/ProtectedRoute';
import EmployeeRoute from './routes/EmployeeRoute';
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
            <Route
              path="/solicitar-recolha"
              element={<PickupRequestPage />}
            />
          </Route>

          {/* Autenticação dos funcionários */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cliente/login" element={<CustomerLoginPage />} />
	<Route
  path="/cliente/ativar-conta"
  element={<CustomerActivationPage />}
/>
          {/* Área privada do cliente */}
          <Route element={<CustomerRoute />}>
            <Route element={<CustomerLayout />}>
              <Route
                path="/cliente/dashboard"
                element={<CustomerDashboardPage />}
              />
            </Route>
          </Route>

          {/* Área privada dos funcionários */}
          <Route element={<ProtectedRoute />}>
            <Route element={<EmployeeRoute />}>
              <Route element={<MainLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/payments" element={<PaymentsPage />} />

                {/* Apenas administradores */}
                <Route element={<AdminRoute />}>
                  <Route
                    path="/employees"
                    element={<EmployeesPage />}
                  />
                  <Route
                    path="/pickup-requests"
                    element={<PickupRequestsPage />}
                  />
                </Route>
              </Route>
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;