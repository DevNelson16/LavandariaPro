import { useEffect, useState } from 'react';
import type {
    Order,
    OrderStatus,
    OrderActivityAction,
} from '../../../../types/orders';
import type { Employee } from '../../../../types/employees';
import { useAuth } from '../../../../context/Auth/useAuth';
import { getEmployees } from '../../../../services/employees';
import { updateOrder } from '../../../../services/orders';

interface OrderDetailsProps {
    order: Order;
    onClose: () => void;
    onUpdated: () => void;
}

const statusLabels: Record<OrderStatus, string> = {
    RECEIVED: 'Recebida',
    IN_PROGRESS: 'Em tratamento',
    READY: 'Pronta',
    DELIVERED: 'Entregue',
    CANCELLED: 'Cancelada',
};

const activityLabels: Record<OrderActivityAction, string> = {
    ORDER_CREATED: 'Encomenda criada',
    STATUS_CHANGED: 'Estado alterado',
    NOTES_UPDATED: 'Observações atualizadas',
    EMPLOYEE_ASSIGNED: 'Funcionário atribuído',
    DELIVERY_DATE_UPDATED: 'Data de entrega atualizada',
};

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    RECEIVED: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['READY', 'CANCELLED'],
    READY: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
};

function getDateInputValue(date: string | null): string {
    if (!date) return '';

    return new Date(date).toISOString().slice(0, 10);
}

export default function OrderDetails({
    order,
    onClose,
    onUpdated,
}: OrderDetailsProps) {
    const { employee } = useAuth();

    const isAdmin = employee?.role === 'ADMIN';

    const isFinalized =
        order.status === 'DELIVERED' ||
        order.status === 'CANCELLED';

    const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(order.status);
    const [notes, setNotes] = useState(order.notes ?? '');
    const [employees, setEmployees] = useState<Employee[]>([]);

    const [selectedEmployeeId, setSelectedEmployeeId] = useState(
        order.employee?.id.toString() ?? ''
    );

    const [selectedDeliveryDate, setSelectedDeliveryDate] = useState(
        getDateInputValue(order.estimatedDeliveryAt)
    );

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const availableStatuses = allowedTransitions[order.status];

    useEffect(() => {
        if (!isAdmin) return;

        async function loadEmployees() {
            try {
                const data = await getEmployees();
                setEmployees(data.filter((item) => item.active));
            } catch {
                setError('Não foi possível carregar os funcionários.');
            }
        }

        loadEmployees();
    }, [isAdmin]);

    async function handleUpdate() {
        try {
            setLoading(true);
            setError('');

            const originalDeliveryDate = getDateInputValue(
                order.estimatedDeliveryAt
            );

            await updateOrder(order.id, {
                status: selectedStatus !== order.status
                    ? selectedStatus
                    : undefined,

                notes,

                ...(isAdmin &&
                    selectedEmployeeId &&
                    Number(selectedEmployeeId) !== order.employee?.id && {
                    employeeId: Number(selectedEmployeeId),
                }),

                ...(isAdmin &&
                    selectedDeliveryDate &&
                    selectedDeliveryDate !== originalDeliveryDate && {
                    estimatedDeliveryAt: selectedDeliveryDate,
                }),
            });

            onUpdated();
            onClose();
        } catch {
            setError('Não foi possível atualizar a encomenda.');
        } finally {
            setLoading(false);
        }
    }

    const total = Number(order.total);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">

                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-[#2e3532]">
                            Encomenda #{order.id}
                        </h2>

                        <p className="mt-1 text-sm text-[#6d7873]">
                            Detalhes da encomenda
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-lg px-3 py-2 text-[#6b7571] hover:bg-gray-100"
                    >
                        ✕
                    </button>
                </div>

                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <div className="rounded-lg border border-gray-200 p-4">
                        <p className="mb-2 text-sm text-[#717b77]">Cliente</p>

                        <p className="font-medium text-[#242b28]">
                            {order.customer.name}
                        </p>

                        <p className="mt-1 text-sm text-[#707b76]">
                            {order.customer.phone}
                        </p>

                        {order.customer.email && (
                            <p className="mt-1 text-sm text-[#656f6b]">
                                {order.customer.email}
                            </p>
                        )}
                    </div>

                    <div className="rounded-lg border border-gray-200 p-4">
                        <p className="mb-2 text-sm text-[#6c7873]">
                            Estado atual
                        </p>

                        <p className="font-medium text-[#303835]">
                            {statusLabels[order.status]}
                        </p>

                        <p className="mt-2 text-sm text-[#6b7672]">
                            Recebida em:{' '}
                            {new Date(order.receivedAt).toLocaleDateString('pt-PT')}
                        </p>
                    </div>

                </div>

                <div className="mb-6">
                    <h3 className="mb-3 font-semibold text-[#212725]">
                        Serviços
                    </h3>

                    <div className="overflow-hidden rounded-lg border border-gray-200">

                        {order.items.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between border-b border-gray-100 p-4 last:border-b-0"
                            >
                                <div>
                                    <p className="font-medium text-[#2c3331]">
                                        {item.service.name}
                                    </p>

                                    <p className="mt-1 text-sm text-[#636d69]">
                                        {item.quantity} ×{' '}
                                        {Number(item.unitPrice).toFixed(2)} €
                                    </p>
                                </div>

                                <p className="font-medium text-[#2c3331]">
                                    {Number(item.subtotal).toFixed(2)} €
                                </p>
                            </div>
                        ))}

                    </div>
                </div>

                <div className="mb-6 flex justify-between rounded-lg bg-[#fbfbf7] p-4">
                    <span className="font-semibold text-[#2e3533]">
                        Total
                    </span>

                    <span className="text-lg font-semibold text-[#245b51]">
                        {total.toFixed(2)} €
                    </span>
                </div>

                <div className="mb-6">
                    <label className="mb-2 block text-sm font-medium text-[#282e2c]">
                        Funcionário responsável
                    </label>

                    {isAdmin ? (
                        <select
                            value={selectedEmployeeId}
                            disabled={isFinalized}
                            onChange={(event) =>
                                setSelectedEmployeeId(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-[#255b51]"
                        >
                            <option value="">
                                Sem funcionário atribuído
                            </option>

                            {employees.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-[#262d2b]">
                            {order.employee?.name ?? 'Sem funcionário atribuído'}
                        </p>
                    )}
                </div>

                <div className="mb-6">
                    <label className="mb-2 block text-sm font-medium text-[#282e2c]">
                        Data prevista de entrega
                    </label>

                    {isAdmin ? (
                        <input
                            type="date"
                            disabled={isFinalized}
                            value={selectedDeliveryDate}
                            onChange={(event) =>
                                setSelectedDeliveryDate(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-[#255b51]"
                        />
                    ) : (
                        <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-[#262d2b]">
                            {order.estimatedDeliveryAt
                                ? new Date(order.estimatedDeliveryAt).toLocaleDateString('pt-PT')
                                : 'Não definida'}
                        </p>
                    )}
                </div>

                <div className="mb-6">
                    <label className="mb-2 block text-sm font-medium text-[#282e2c]">
                        Alterar estado
                    </label>

                    <select
                        value={selectedStatus}
                        disabled={isFinalized}
                        onChange={(event) =>
                            setSelectedStatus(event.target.value as OrderStatus)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-[#255b51]"
                    >
                        <option value={order.status}>
                            {statusLabels[order.status]}
                        </option>

                        {availableStatuses.map((status) => (
                            <option key={status} value={status}>
                                {statusLabels[status]}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="mb-6">
                    <label className="mb-2 block text-sm font-medium text-[#232927]">
                        Observações
                    </label>

                    <textarea
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        maxLength={500}
                        rows={3}
                        disabled={isFinalized}
                        placeholder="Observações sobre a encomenda..."
                        className="w-full resize-none rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-[#255e54]"
                    />

                    <p className="mt-1 text-right text-xs text-[#6a7672]">
                        {notes.length}/500
                    </p>
                </div>

                <div className="mb-6">
                    <h3 className="mb-3 font-semibold text-[#212725]">
                        Histórico de atividades
                    </h3>

                    <div className="rounded-lg border border-gray-200">
                        {order.activities.length === 0 ? (
                            <p className="p-4 text-sm text-[#6b7571]">
                                Ainda não existem atividades registadas.
                            </p>
                        ) : (
                            <div className="divide-y divide-gray-100">
                                {order.activities.map((activity) => (
                                    <div key={activity.id} className="p-4">
                                        <div className="flex flex-col justify-between gap-1 sm:flex-row">
                                            <p className="text-sm font-medium text-[#252c29]">
                                                {activityLabels[activity.action]}
                                            </p>

                                            <span className="text-xs text-[#6b7571]">
                                                {new Date(activity.createdAt).toLocaleString('pt-PT')}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-sm text-[#66716d]">
                                            {activity.description}
                                        </p>

                                        <p className="mt-2 text-xs text-[#6d7773]">
                                            Realizado por: {activity.employee.name}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {error && (
                    <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {error}
                    </p>
                )}

                <div className="flex justify-end gap-3">

                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-[#252c29] hover:bg-gray-50"
                    >
                        Fechar
                    </button>

                    <button
                        onClick={handleUpdate}
                        disabled={loading || isFinalized}
                        className="rounded-lg bg-[#265b51] px-4 py-2 text-white hover:bg-[#1f5249] disabled:opacity-50"
                    >
                        {loading ? 'A guardar...' : 'Guardar alterações'}
                    </button>

                </div>

            </div>
        </div>
    );
}