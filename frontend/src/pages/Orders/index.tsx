import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import Card from '../../components/ui/Card';
import StatusBadge from '../../components/ui/StatusBadge';
import OrderDetails from './components/OrderDetails';

import { getOrders, getOrderById, createOrder } from '../../services/orders';
import { getCustomers } from '../../services/customers';
import { getServices } from '../../services/services';
import { getEmployees } from '../../services/employees';
import { useAuth } from '../../context/Auth/useAuth';

import type { Order } from '../../types/orders';
import type { Customer } from '../../types/customers';
import type { LaundryService } from '../../types/services';
import type { Employee } from '../../types/employees';

function OrdersPage() {
    const { employee: currentEmployee } = useAuth();
    const isAdmin = currentEmployee?.role === 'ADMIN';

    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [detailsError, setDetailsError] = useState<string | null>(null);
    const [optionsError, setOptionsError] = useState<string | null>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [services, setServices] = useState<LaundryService[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
    const [isLoadingOptions, setIsLoadingOptions] = useState(true);

    const [selectedCustomerId, setSelectedCustomerId] = useState('');

    const [orderItems, setOrderItems] = useState<
        { serviceId: string; quantity: number }[]
    >([{ serviceId: '', quantity: 1 }]);

    const [estimatedDeliveryAt, setEstimatedDeliveryAt] = useState('');
    const [notes, setNotes] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const total = orderItems.reduce((sum, item) => {
        const service = services.find(
            (service) => service.id === Number(item.serviceId)
        );

        if (!service) return sum;

        return sum + Number(service.price) * item.quantity;
    }, 0);

    const filteredOrders = orders.filter((order) => {
        const search = searchTerm.toLowerCase().trim();

        return (
            order.customer.name.toLowerCase().includes(search) ||
            String(order.id).includes(search)
        );
    });

    useEffect(() => {
        async function loadOrders() {
            try {
                const data = await getOrders();
                setOrders(data);
            } catch {
                setError('Não foi possível carregar as encomendas.');
            } finally {
                setIsLoading(false);
            }
        }

        loadOrders();
    }, []);

    useEffect(() => {
        async function loadFormOptions() {
            try {
                const [customersData, servicesData, employeesData] =
                    await Promise.all([
                        getCustomers(),
                        getServices(),
                        isAdmin ? getEmployees() : Promise.resolve([]),
                    ]);

                setCustomers(
                    customersData.filter((customer) => customer.active)
                );

                setServices(
                    servicesData.filter((service) => service.active)
                );

                setEmployees(
                    employeesData.filter((item) => item.active)
                );
            } catch {
                setOptionsError(
                    'Não foi possível carregar os clientes, serviços e funcionários.'
                );
            } finally {
                setIsLoadingOptions(false);
            }
        }

        loadFormOptions();
    }, [isAdmin]);

    async function refreshOrders() {
        try {
            const data = await getOrders();
            setOrders(data);
            setError(null);
        } catch {
            setError('Não foi possível atualizar as encomendas.');
        }
    }
    function handleServiceChange(index: number, serviceId: string) {
        setOrderItems((currentItems) =>
            currentItems.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, serviceId }
                    : item
            )
        );
    }

    function handleQuantityChange(index: number, quantity: number) {
        setOrderItems((currentItems) =>
            currentItems.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, quantity: Math.max(1, quantity) }
                    : item
            )
        );
    }

    function handleAddService() {
        setOrderItems((currentItems) => [
            ...currentItems,
            { serviceId: '', quantity: 1 },
        ]);
    }

    function handleRemoveService(index: number) {
        setOrderItems((currentItems) =>
            currentItems.filter((_, itemIndex) => itemIndex !== index)
        );
    }

    async function handleCreateOrder(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setFormError(null);

        if (!selectedCustomerId) {
            setFormError('Seleciona um cliente.');
            return;
        }

        if (estimatedDeliveryAt) {
            const today = new Date();

            const todayString = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, '0'),
                String(today.getDate()).padStart(2, '0'),
            ].join('-');

            if (estimatedDeliveryAt < todayString) {
                setFormError('A data de entrega não pode ser anterior à data atual.');
                return;
            }
        }

        if (
            orderItems.length === 0 ||
            orderItems.some(
                (item) =>
                    !item.serviceId ||
                    item.quantity < 1 ||
                    !Number.isInteger(item.quantity)
            )
        ) {
            setFormError('Adiciona pelo menos um serviço válido.');
            return;
        }

        const selectedServiceIds = orderItems.map(
            (item) => item.serviceId
        );

        if (
            new Set(selectedServiceIds).size !==
            selectedServiceIds.length
        ) {
            setFormError(
                'Não podes adicionar o mesmo serviço mais do que uma vez. Ajusta a quantidade desse serviço.'
            );
            return;
        }

        setIsSubmitting(true);

        try {
            await createOrder({
                customerId: Number(selectedCustomerId),

                ...(isAdmin && selectedEmployeeId
                    ? { employeeId: Number(selectedEmployeeId) }
                    : {}),

                estimatedDeliveryAt:
                    estimatedDeliveryAt || undefined,

                notes: notes.trim() || undefined,

                items: orderItems.map((item) => ({
                    serviceId: Number(item.serviceId),
                    quantity: item.quantity,
                })),
            });

            await refreshOrders();

            setSelectedCustomerId('');
            setSelectedEmployeeId('');
            setOrderItems([{ serviceId: '', quantity: 1 }]);
            setEstimatedDeliveryAt('');
            setNotes('');

            setIsFormOpen(false);
        } catch {
            setFormError(
                'Não foi possível criar a encomenda. Verifica os dados e tenta novamente.'
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleSelectOrder(orderId: number) {
        setDetailsError(null);

        try {
            const order = await getOrderById(orderId);
            setSelectedOrder(order);
        } catch {
            setDetailsError('Não foi possível carregar os detalhes da encomenda.');
        }
    }

    return (
        <div className="p-8">
            <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-main">
                        Encomendas
                    </h1>

                    <p className="mt-2 text-sm text-text-muted">
                        Consulte e acompanhe todas as encomendas da lavandaria.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setFormError(null);
                        setIsFormOpen(true);
                    }}
                    className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
                >
                    + Nova encomenda
                </button>
            </header>

            {isFormOpen && (
                <Card className="mb-6 p-6">
                    <form onSubmit={handleCreateOrder}>
                        <div className="mb-6 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-text-main">
                                Nova encomenda
                            </h2>

                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                className="text-sm text-text-muted transition hover:text-text-main"
                            >
                                Cancelar
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-text-main">
                                    Cliente
                                </label>

                                <select
                                    required
                                    value={selectedCustomerId}
                                    onChange={(event) =>
                                        setSelectedCustomerId(event.target.value)
                                    }
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                    disabled={isLoadingOptions}
                                >
                                    <option value="" disabled>
                                        {isLoadingOptions
                                            ? 'A carregar clientes...'
                                            : 'Selecionar cliente'}
                                    </option>

                                    {customers.map((customer) => (
                                        <option
                                            key={customer.id}
                                            value={customer.id}
                                        >
                                            {customer.name} — {customer.phone}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {isAdmin && (
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-text-main">
                                        Funcionário responsável
                                    </label>

                                    <select
                                        value={selectedEmployeeId}
                                        onChange={(event) =>
                                            setSelectedEmployeeId(event.target.value)
                                        }
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                        disabled={isLoadingOptions}
                                    >
                                        <option value="">
                                            Sem atribuição
                                        </option>

                                        {employees.map((item) => (
                                            <option
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="mb-2 block text-sm font-medium text-text-main">
                                    Data prevista de entrega
                                </label>

                                <input
                                    type="date"
                                    value={estimatedDeliveryAt}
                                    onChange={(event) =>
                                        setEstimatedDeliveryAt(event.target.value)
                                    }
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                />
                            </div>
                        </div>

                        <div className="mt-6">
                            <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-base font-semibold text-text-main">
                                    Serviços
                                </h3>

                                <button
                                    type="button"
                                    onClick={handleAddService}
                                    className="rounded-md border border-primary px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
                                >
                                    + Adicionar serviço
                                </button>
                            </div>

                            <div className="space-y-4">
                                {orderItems.map((item, index) => {
                                    const selectedService = services.find(
                                        (service) =>
                                            service.id === Number(item.serviceId)
                                    );

                                    const itemSubtotal = selectedService
                                        ? Number(selectedService.price) *
                                        item.quantity
                                        : 0;

                                    const availableServices = services.filter(
                                        (service) =>
                                            service.id === Number(item.serviceId) ||
                                            !orderItems.some(
                                                (otherItem, otherIndex) =>
                                                    otherIndex !== index &&
                                                    Number(otherItem.serviceId) ===
                                                    service.id
                                            )
                                    );

                                    return (
                                        <div
                                            key={index}
                                            className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                                        >
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                                <div className="sm:col-span-2">
                                                    <label className="mb-2 block text-sm font-medium text-text-main">
                                                        Serviço
                                                    </label>

                                                    <select
                                                        required
                                                        value={item.serviceId}
                                                        onChange={(event) =>
                                                            handleServiceChange(
                                                                index,
                                                                event.target.value
                                                            )
                                                        }
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                                        disabled={isLoadingOptions}
                                                    >
                                                        <option
                                                            value=""
                                                            disabled
                                                        >
                                                            Selecionar serviço
                                                        </option>

                                                        {availableServices.map(
                                                            (service) => (
                                                                <option
                                                                    key={service.id}
                                                                    value={service.id}
                                                                >
                                                                    {service.name} —{' '}
                                                                    {Number(
                                                                        service.price
                                                                    ).toLocaleString(
                                                                        'pt-PT',
                                                                        {
                                                                            style: 'currency',
                                                                            currency: 'EUR',
                                                                        }
                                                                    )}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="mb-2 block text-sm font-medium text-text-main">
                                                        Quantidade
                                                    </label>

                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        required
                                                        value={item.quantity}
                                                        onChange={(event) =>
                                                            handleQuantityChange(
                                                                index,
                                                                Number(
                                                                    event.target.value
                                                                ) || 1
                                                            )
                                                        }
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                                    />
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                <p className="text-sm text-text-muted">
                                                    Subtotal:{' '}
                                                    <span className="font-semibold text-text-main">
                                                        {itemSubtotal.toLocaleString(
                                                            'pt-PT',
                                                            {
                                                                style: 'currency',
                                                                currency: 'EUR',
                                                            }
                                                        )}
                                                    </span>
                                                </p>

                                                {orderItems.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemoveService(index)
                                                        }
                                                        className="self-start text-sm font-medium text-danger transition hover:opacity-80"
                                                    >
                                                        Remover serviço
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-text-muted">
                                    Total da encomenda
                                </span>

                                <span className="text-xl font-bold text-text-main">
                                    {total.toLocaleString('pt-PT', {
                                        style: 'currency',
                                        currency: 'EUR',
                                    })}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6">
                            <label className="mb-2 block text-sm font-medium text-text-main">
                                Observações
                            </label>

                            <textarea
                                rows={3}
                                value={notes}
                                onChange={(event) =>
                                    setNotes(event.target.value)
                                }
                                placeholder="Observações sobre a encomenda..."
                                className="w-full resize-none rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                            />
                        </div>

                        {optionsError && (
                            <p className="mt-4 text-sm text-danger">
                                {optionsError}
                            </p>
                        )}

                        {formError && (
                            <p className="mt-4 text-sm text-danger">
                                {formError}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end">
                            <button
                                type="submit"
                                disabled={isSubmitting || isLoadingOptions}
                                className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isSubmitting
                                    ? 'A criar encomenda...'
                                    : 'Criar encomenda'}
                            </button>
                        </div>
                    </form>
                </Card>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-text-main">
                            Todas as encomendas
                        </h2>

                        <p className="mt-1 text-sm text-text-muted">
                            {filteredOrders.length} encomendas encontradas
                        </p>
                    </div>

                    <input
                        type="search"
                        placeholder="Pesquisar por cliente ou número..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 sm:max-w-xs"
                    />
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-text-muted">
                            <tr>
                                <th className="px-5 py-4 font-medium">
                                    Encomenda
                                </th>

                                <th className="px-5 py-4 font-medium">
                                    Cliente
                                </th>

                                <th className="px-5 py-4 font-medium">
                                    Serviço
                                </th>

                                <th className="px-5 py-4 font-medium">
                                    Data
                                </th>

                                <th className="px-5 py-4 font-medium">
                                    Estado
                                </th>

                                <th className="px-5 py-4 font-medium">
                                    Valor
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="p-6 text-center text-text-muted"
                                    >
                                        A carregar encomendas...
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="p-6 text-center text-danger"
                                    >
                                        {error}
                                    </td>
                                </tr>
                            ) : filteredOrders.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="p-6 text-center text-text-muted"
                                    >
                                        {searchTerm
                                            ? 'Nenhuma encomenda corresponde à pesquisa.'
                                            : 'Ainda não existem encomendas registadas.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredOrders.map((order) => (
                                    <tr
                                        key={order.id}
                                        onClick={() => handleSelectOrder(order.id)}
                                        className="cursor-pointer transition hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4 font-medium">
                                            #{order.id}
                                        </td>

                                        <td className="px-5 py-4">
                                            {order.customer.name}
                                        </td>

                                        <td className="px-5 py-4">
                                            {order.items
                                                .map(
                                                    (item) =>
                                                        `${item.quantity}x ${item.service.name}`
                                                )
                                                .join(', ')}
                                        </td>

                                        <td className="px-5 py-4">
                                            {new Date(
                                                order.receivedAt
                                            ).toLocaleDateString('pt-PT')}
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge status={order.status} />
                                        </td>

                                        <td className="px-5 py-4 font-medium">
                                            {Number(order.total).toLocaleString(
                                                'pt-PT',
                                                {
                                                    style: 'currency',
                                                    currency: 'EUR',
                                                }
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {detailsError && (
                <p className="mb-4 text-sm text-red-600">
                    {detailsError}
                </p>
            )}

            {selectedOrder && (
                <OrderDetails
                    order={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                    onUpdated={refreshOrders}
                />
            )}
        </div>
    );
}

export default OrdersPage;