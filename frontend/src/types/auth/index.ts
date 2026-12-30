export type EmployeeRole = 'ADMIN' | 'EMPLOYEE';

export type CustomerRole = 'CUSTOMER';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface EmployeeAuthResponse {
  access_token: string;
  employee: {
    id: number;
    name: string;
    email: string;
    role: EmployeeRole;
  };
}

export interface CustomerAuthResponse {
  access_token: string;
  customer: {
    id: number;
    name: string;
    email: string;
    role: CustomerRole;
  };
}

export type AuthResponse = EmployeeAuthResponse | CustomerAuthResponse;