import api from '../api';

import type {
    Employee,
    CreateEmployeeData,
    UpdateEmployeeData,
} from '../../types/employees';

export async function getEmployees(): Promise<Employee[]> {
    const response = await api.get<Employee[]>('/employees');
    return response.data;
}

export async function getEmployeeById(id: number): Promise<Employee> {
    const response = await api.get<Employee>(`/employees/${id}`);
    return response.data;
}

export async function createEmployee(
    data: CreateEmployeeData
): Promise<Employee> {
    const response = await api.post<Employee>('/employees', data);
    return response.data;
}

export async function updateEmployee(
    id: number,
    data: UpdateEmployeeData
): Promise<Employee> {
    const response = await api.patch<Employee>(`/employees/${id}`, data);
    return response.data;
}

export async function updateEmployeeStatus(
    id: number,
    active: boolean
): Promise<Employee> {
    const response = await api.patch<Employee>(
        `/employees/${id}/status?active=${active}`
    );

    return response.data;
}