import type { PaymentStatus } from '../../../types/payments';

interface PaymentStatusBadgeProps {
    status: PaymentStatus;
}

const statusConfig: Record<
    PaymentStatus,
    { label: string; className: string }
> = {
    PENDING: {
        label: 'Pendente',
        className: 'bg-yellow-100 text-yellow-800',
    },
    PAID: {
        label: 'Pago',
        className: 'bg-green-100 text-green-800',
    },
    REFUNDED: {
        label: 'Reembolsado',
        className: 'bg-red-100 text-red-800',
    },
};

function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
    const config = statusConfig[status];

    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${config.className}`}
        >
            {config.label}
        </span>
    );
}

export default PaymentStatusBadge;