import { useCallback, useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import PaymentStatusBadge from '../../components/ui/PaymentStatusBadge';

import { getPayments, createPayment, updatePayment } from '../../services/payments';
import { getOrders } from '../../services/orders';

import { useAuth } from '../../context/Auth/useAuth';

import type {
    Payment,
    PaymentMethod,
    PaymentStatus,
} from '../../types/payments';

import type { Order } from '../../types/orders';

const methodLabels: Record<PaymentMethod, string> = {
    CASH: 'Dinheiro',
    CARD: 'Cartão',
    MBWAY: 'MB WAY',
    BANK_TRANSFER: 'Transferência bancária',
};

const allowedOrderStatuses = ['RECEIVED', 'IN_PROGRESS', 'READY'];

function PaymentsPage() {
    const { employee } = useAuth();
    const isAdmin = employee?.role === 'ADMIN';

    const [payments, setPayments] = useState<Payment[]>([]);
    const [availableOrders, setAvailableOrders] = useState<Order[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');

    const [selectedOrderId, setSelectedOrderId] = useState('');
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('CASH');

    const loadData = useCallback(async () => {
        try {
            const paymentData = await getPayments();
            setPayments(paymentData);

            if (isAdmin) {
                const orderData = await getOrders();

                const eligibleOrders = orderData.filter(
                    (order) =>
                        allowedOrderStatuses.includes(order.status) &&
                        !order.payment
                );

                setAvailableOrders(eligibleOrders);
            }
        } finally {
            setIsLoading(false);
        }
    }, [isAdmin]);

    useEffect(() => {
        let isMounted = true;

        async function fetchInitialData() {
            try {
                const paymentData = await getPayments();

                if (!isMounted) return;

                setPayments(paymentData);

                if (isAdmin) {
                    const orderData = await getOrders();

                    if (!isMounted) return;

                    const eligibleOrders = orderData.filter(
                        (order) =>
                            allowedOrderStatuses.includes(order.status) &&
                            !order.payment
                    );

                    setAvailableOrders(eligibleOrders);
                }
            } catch {
                if (isMounted) {
                    setError('Não foi possível carregar os dados dos pagamentos.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        void fetchInitialData();

        return () => {
            isMounted = false;
        };
    }, [isAdmin]);

    async function handleCreatePayment(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!selectedOrderId) {
            setError('Seleciona uma encomenda.');
            return;
        }

        try {
            setIsSaving(true);
            setError(null);
            setSuccess(null);

            await createPayment({
                orderId: Number(selectedOrderId),
                method: selectedMethod,
            });

            setSelectedOrderId('');
            setSelectedMethod('CASH');

            setSuccess('Pagamento registado com sucesso.');

            try {
                await loadData();
            } catch {
                setError('O pagamento foi registado, mas não foi possível atualizar a lista.');
            }
        } catch {
            setError('Não foi possível registar o pagamento. Verifica se a encomenda já tem um pagamento.');
        } finally {
            setIsSaving(false);
        }
    }

    async function handleUpdateStatus(
        payment: Payment,
        newStatus: PaymentStatus
    ) {
        const confirmation =
            newStatus === 'REFUNDED'
                ? 'Tens a certeza de que pretendes reembolsar este pagamento?'
                : 'Confirmas que este pagamento foi recebido?';

        if (!window.confirm(confirmation)) {
            return;
        }

        try {
            setIsSaving(true);
            setError(null);
            setSuccess(null);

            await updatePayment(payment.id, {
                status: newStatus,
            });

            setSuccess(
                newStatus === 'PAID'
                    ? 'Pagamento marcado como pago.'
                    : 'Pagamento reembolsado com sucesso.'
            );

            try {
                await loadData();
            } catch {
                setError('O pagamento foi atualizado, mas não foi possível atualizar a lista.');
            }
        } catch (error: any) {
            setError(
                error.response?.data?.message ||
                'Não foi possível atualizar o pagamento.'
            );
        } finally {
            setIsSaving(false);
        }
    }

    const filteredPayments = payments.filter((payment) => {
        const search = searchTerm.toLowerCase().trim();

        const matchesSearch =
            String(payment.id).includes(search) ||
            String(payment.orderId).includes(search) ||
            payment.order.customer.name.toLowerCase().includes(search);

        const matchesStatus =
            statusFilter === 'ALL' || payment.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const totalPaid = payments
        .filter((payment) => payment.status === 'PAID')
        .reduce((sum, payment) => sum + Number(payment.amount), 0);

    const totalPending = payments
        .filter((payment) => payment.status === 'PENDING')
        .reduce((sum, payment) => sum + Number(payment.amount), 0);

    const totalRefunded = payments
        .filter((payment) => payment.status === 'REFUNDED')
        .reduce((sum, payment) => sum + Number(payment.amount), 0);

    function formatCurrency(value: number) {
        return value.toLocaleString('pt-PT', {
            style: 'currency',
            currency: 'EUR',
        });
    }

    return (
        <div className="p-8">
            <header className="mb-8">
                <h1 className="text-2xl font-bold text-text-main">
                    Pagamentos
                </h1>

                <p className="mt-2 text-sm text-text-muted">
                    Consulte e acompanhe os pagamentos das encomendas.
                </p>
            </header>

            {error && (
                <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="mb-5 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {success}
                </div>
            )}

            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                <Card className="p-5">
                    <p className="text-sm text-text-muted">Total recebido</p>
                    <p className="mt-2 text-2xl font-bold text-green-700">
                        {formatCurrency(totalPaid)}
                    </p>
                </Card>

                <Card className="p-5">
                    <p className="text-sm text-text-muted">Total pendente</p>
                    <p className="mt-2 text-2xl font-bold text-yellow-700">
                        {formatCurrency(totalPending)}
                    </p>
                </Card>

                <Card className="p-5">
                    <p className="text-sm text-text-muted">Total reembolsado</p>
                    <p className="mt-2 text-2xl font-bold text-red-700">
                        {formatCurrency(totalRefunded)}
                    </p>
                </Card>
            </div>

            {isAdmin && (
                <Card className="mb-6 p-5">
                    <h2 className="font-semibold text-text-main">
                        Registar pagamento
                    </h2>

                    <p className="mt-1 text-sm text-text-muted">
                        Seleciona uma encomenda e o respetivo método de pagamento.
                    </p>

                    <form
                        onSubmit={handleCreatePayment}
                        className="mt-5 flex flex-col gap-4 md:flex-row md:items-end"
                    >
                        <div className="flex-1">
                            <label className="mb-2 block text-sm font-medium text-text-main">
                                Encomenda
                            </label>

                            <select
                                value={selectedOrderId}
                                onChange={(event) => setSelectedOrderId(event.target.value)}
                                required
                                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary"
                            >
                                <option value="">Selecionar encomenda</option>

                                {availableOrders.map((order) => (
                                    <option key={order.id} value={order.id}>
                                        #{order.id} — {order.customer.name} — {formatCurrency(Number(order.total))}
                                    </option>
                                ))}
                            </select>

                            {availableOrders.length === 0 && (
                                <p className="mt-2 text-xs text-text-muted">
                                    Não existem encomendas disponíveis para pagamento.
                                </p>
                            )}
                        </div>

                        <div className="flex-1">
                            <label className="mb-2 block text-sm font-medium text-text-main">
                                Método de pagamento
                            </label>

                            <select
                                value={selectedMethod}
                                onChange={(event) =>
                                    setSelectedMethod(event.target.value as PaymentMethod)
                                }
                                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary"
                            >
                                <option value="CASH">Dinheiro</option>
                                <option value="CARD">Cartão</option>
                                <option value="MBWAY">MB WAY</option>
                                <option value="BANK_TRANSFER">Transferência bancária</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={isSaving || availableOrders.length === 0}
                            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSaving ? 'A registar...' : 'Registar pagamento'}
                        </button>
                    </form>
                </Card>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-text-main">
                            Histórico de pagamentos
                        </h2>

                        <p className="mt-1 text-sm text-text-muted">
                            {filteredPayments.length} pagamentos encontrados
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <input
                            type="search"
                            placeholder="Pesquisar pagamento, encomenda ou cliente..."
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 sm:w-64"
                        />

                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value as 'ALL' | PaymentStatus)
                            }
                            className="rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary"
                        >
                            <option value="ALL">Todos os estados</option>
                            <option value="PENDING">Pendentes</option>
                            <option value="PAID">Pagos</option>
                            <option value="REFUNDED">Reembolsados</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-text-muted">
                            <tr>
                                <th className="px-5 py-4 font-medium">Pagamento</th>
                                <th className="px-5 py-4 font-medium">Encomenda</th>
                                <th className="px-5 py-4 font-medium">Cliente</th>
                                <th className="px-5 py-4 font-medium">Método</th>
                                <th className="px-5 py-4 font-medium">Data</th>
                                <th className="px-5 py-4 font-medium">Estado</th>
                                <th className="px-5 py-4 font-medium">Valor</th>
                                {isAdmin && (
                                    <th className="px-5 py-4 font-medium">Ações</th>
                                )}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={isAdmin ? 8 : 7} className="p-6 text-center text-text-muted">
                                        A carregar pagamentos...
                                    </td>
                                </tr>
                            ) : filteredPayments.length === 0 ? (
                                <tr>
                                    <td colSpan={isAdmin ? 8 : 7} className="p-6 text-center text-text-muted">
                                        {searchTerm || statusFilter !== 'ALL'
                                            ? 'Nenhum pagamento corresponde aos filtros.'
                                            : 'Ainda não existem pagamentos registados.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredPayments.map((payment) => (
                                    <tr key={payment.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4 font-medium">
                                            #{payment.id}
                                        </td>

                                        <td className="px-5 py-4">
                                            #{payment.orderId}
                                        </td>

                                        <td className="px-5 py-4">
                                            {payment.order.customer.name}
                                        </td>

                                        <td className="px-5 py-4">
                                            {methodLabels[payment.method]}
                                        </td>

                                        <td className="px-5 py-4">
                                            {new Date(
                                                payment.paidAt ?? payment.createdAt
                                            ).toLocaleDateString('pt-PT')}
                                        </td>

                                        <td className="px-5 py-4">
                                            <PaymentStatusBadge status={payment.status} />
                                        </td>

                                        <td className="px-5 py-4 font-medium">
                                            {formatCurrency(Number(payment.amount))}
                                        </td>

                                        {isAdmin && (
                                            <td className="px-5 py-4">
                                                <div className="flex gap-2">
                                                    {payment.status === 'PENDING' && (
                                                        <button
                                                            type="button"
                                                            disabled={isSaving}
                                                            onClick={() =>
                                                                handleUpdateStatus(payment, 'PAID')
                                                            }
                                                            className="rounded-md bg-green-700 px-3 py-2 text-xs font-medium text-white hover:bg-green-800 disabled:opacity-50"
                                                        >
                                                            Marcar pago
                                                        </button>
                                                    )}

                                                    {payment.status === 'PAID' && (
                                                        <button
                                                            type="button"
                                                            disabled={isSaving}
                                                            onClick={() =>
                                                                handleUpdateStatus(payment, 'REFUNDED')
                                                            }
                                                            className="rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                                                        >
                                                            Reembolsar
                                                        </button>
                                                    )}

                                                    {payment.status === 'REFUNDED' && (
                                                        <span className="text-xs text-text-muted">
                                                            Sem ações disponíveis
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

export default PaymentsPage;
