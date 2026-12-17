import { createContext } from 'react';
import type { AuthResponse } from '../../types/auth';

export interface AuthContextData {
  employee: AuthResponse['employee'] | null;
  token: string | null;
  isAuthenticated: boolean;
  signIn: (data: AuthResponse) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextData | undefined>(undefined);