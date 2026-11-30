import type { Order } from '../orders';

export type PaymentMethod =
    | 'CASH'
    | 'CARD'
    | 'MBWAY'
    | 'BANK_TRANSFER';

export type PaymentStatus =
    | 'PENDING'
    | 'PAID'
    | 'REFUNDED';

export interface Payment {
    id: number;
    orderId: number;
    amount: string;
    method: PaymentMethod;
    status: PaymentStatus;
    paidAt: string | null;
    createdAt: string;
    updatedAt: string;
    order: Order;
}

export interface CreatePaymentData {
    orderId: number;
    method: PaymentMethod;
}

export interface UpdatePaymentData {
    status: PaymentStatus;
}