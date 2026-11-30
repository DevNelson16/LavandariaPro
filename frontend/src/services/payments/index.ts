import api from '../api';

import type {
    Payment,
    CreatePaymentData,
    UpdatePaymentData,
} from '../../types/payments';

export async function getPayments(): Promise<Payment[]> {
    const response = await api.get<Payment[]>('/payments');

    return response.data;
}

export async function getPaymentById(id: number): Promise<Payment> {
    const response = await api.get<Payment>(`/payments/${id}`);

    return response.data;
}

export async function createPayment(
    data: CreatePaymentData,
): Promise<Payment> {
    const response = await api.post<Payment>('/payments', data);

    return response.data;
}

export async function updatePayment(
    id: number,
    data: UpdatePaymentData,
): Promise<Payment> {
    const response = await api.patch<Payment>(`/payments/${id}`, data);

    return response.data;
}