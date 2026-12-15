export type EmployeeRole = 'ADMIN' | 'EMPLOYEE';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  employee: {
    id: number;
    name: string;
    email: string;
    role: EmployeeRole;
  };
}