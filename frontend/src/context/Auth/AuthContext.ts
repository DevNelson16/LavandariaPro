import { createContext } from 'react';
import type {
  AuthResponse,
  EmployeeAuthResponse,
  CustomerAuthResponse,
} from '../../types/auth';

export interface AuthContextData {
  employee: EmployeeAuthResponse['employee'] | null;
  customer: CustomerAuthResponse['customer'] | null;
  token: string | null;
  isAuthenticated: boolean;
  signIn: (data: AuthResponse) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextData | undefined>(undefined);