export type EmployeeRole = 'ADMIN' | 'EMPLOYEE';

export interface Employee {
    id: number;
    name: string;
    email: string;
    role: EmployeeRole;
    active: boolean;
    createdAt: string;
}

export interface CreateEmployeeData {
    name: string;
    email: string;
    password: string;
    role?: EmployeeRole;
}

export type UpdateEmployeeData = Partial<CreateEmployeeData>;