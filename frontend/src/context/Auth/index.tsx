import { useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AuthResponse,
  EmployeeAuthResponse,
  CustomerAuthResponse,
} from '../../types/auth';
import { AuthContext } from './AuthContext';

interface AuthProviderProps {
  children: ReactNode;
}

function getStoredAuth(): AuthResponse | null {
  const storedAuth = sessionStorage.getItem('lavandariapro_auth');

  if (!storedAuth) {
    return null;
  }

  try {
    const authData: unknown = JSON.parse(storedAuth);

    if (
      typeof authData === 'object' &&
      authData !== null &&
      'access_token' in authData &&
      typeof authData.access_token === 'string'
    ) {
      if ('employee' in authData && authData.employee) {
        return authData as EmployeeAuthResponse;
      }

      if ('customer' in authData && authData.customer) {
        return authData as CustomerAuthResponse;
      }
    }

    sessionStorage.removeItem('lavandariapro_auth');
    return null;
  } catch {
    sessionStorage.removeItem('lavandariapro_auth');
    return null;
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [authData, setAuthData] = useState<AuthResponse | null>(getStoredAuth);

  const employee =
    authData && 'employee' in authData ? authData.employee : null;

  const customer =
    authData && 'customer' in authData ? authData.customer : null;

  const token = authData?.access_token ?? null;
  const isAuthenticated = Boolean(token);

  function signIn(data: AuthResponse) {
    sessionStorage.setItem('lavandariapro_auth', JSON.stringify(data));
    setAuthData(data);
  }

  function signOut() {
    sessionStorage.removeItem('lavandariapro_auth');
    setAuthData(null);
  }

  return (
    <AuthContext.Provider
      value={{
        employee,
        customer,
        token,
        isAuthenticated,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}