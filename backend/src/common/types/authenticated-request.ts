import { Request } from 'express';

export type AppRole = 'ADMIN' | 'EMPLOYEE' | 'CUSTOMER';

export type AuthenticatedRequest = Request & {
  user: {
    id: number;
    email: string | null;
    role: AppRole;
    type: 'employee' | 'customer';
  };
};