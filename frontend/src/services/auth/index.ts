import api from '../api';
import type {
  LoginCredentials,
  EmployeeAuthResponse,
  CustomerAuthResponse,
} from '../../types/auth';

export async function login(
  credentials: LoginCredentials,
): Promise<EmployeeAuthResponse> {
  const response = await api.post<EmployeeAuthResponse>(
    '/auth/login',
    credentials,
  );

  return response.data;
}

export async function loginCustomer(
  credentials: LoginCredentials,
): Promise<CustomerAuthResponse> {
  const response = await api.post<CustomerAuthResponse>(
    '/auth/customer/login',
    credentials,
  );

  return response.data;
}

export async function activateCustomer(
  token: string,
  password: string,
): Promise<{ message: string }> {
  const response = await api.post<{ message: string }>(
    '/auth/customer/activate',
    { token, password },
  );

  return response.data;
}