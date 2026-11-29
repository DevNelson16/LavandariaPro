import { useEffect, useState, type FormEvent } from 'react';
import {
    getCustomers,
    createCustomer,
} from '../../services/customers';
import type { Customer } from '../../types/customers';

function CustomersPage() {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [formOpen, setFormOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');

    useEffect(() => {
        async function loadCustomers() {
            try {
                setLoading(true);
                setError('');

                const data = await getCustomers();
                setCustomers(data);
            } catch {
                setError('Não foi possível carregar os clientes.');
            } finally {
                setLoading(false);
            }
        }

        loadCustomers();
    }, []);

    const filteredCustomers = customers.filter((customer) => {
        const searchTerm = search.toLowerCase();

        return (
            customer.name.toLowerCase().includes(searchTerm) ||
            customer.phone.includes(search)
        );
    });

    function resetForm() {
        setName('');
        setPhone('');
        setEmail('');
        setAddress('');
        setFormError('');
    }

    async function handleCreateCustomer(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        try {
            setIsSubmitting(true);
            setFormError('');
            setSuccessMessage('');

            const newCustomer = await createCustomer({
                name: name.trim(),
                phone: phone.trim(),
                email: email.trim() || undefined,
                address: address.trim() || undefined,
            });

            setCustomers((previous) => [newCustomer, ...previous]);

            resetForm();
            setFormOpen(false);
            setSuccessMessage('Cliente registado com sucesso.');
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Não foi possível registar o cliente.';

            setFormError(message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-text-main">
                        Gestão de clientes
                    </h1>

                    <p className="mt-1 text-sm text-text-muted">
                        Consulta e gestão dos clientes da lavandaria.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setFormOpen(!formOpen);
                        setFormError('');
                        setSuccessMessage('');
                    }}
                    className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#1c473f]"
                >
                    {formOpen ? 'Cancelar' : '+ Novo cliente'}
                </button>
            </div>

            {successMessage && (
                <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {successMessage}
                </div>
            )}

            {formOpen && (
                <div className="rounded-lg border border-gray-200 bg-white p-5">
                    <h2 className="mb-5 font-semibold text-text-main">
                        Registar novo cliente
                    </h2>

                    <form onSubmit={handleCreateCustomer} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-text-main">
                                    Nome *
                                </label>

                                <input
                                    type="text"
                                    required
                                    maxLength={100}
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    placeholder="Nome completo"
                                    className="w-full rounded-md border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-text-main">
                                    Telefone *
                                </label>

                                <input
                                    type="tel"
                                    required
                                    minLength={9}
                                    maxLength={20}
                                    pattern="[0-9+\s()-]{9,20}"
                                    value={phone}
                                    onChange={(event) => setPhone(event.target.value)}
                                    placeholder="Ex.: 912345678"
                                    className="w-full rounded-md border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-text-main">
                                    Email
                                </label>

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="email@exemplo.com"
                                    className="w-full rounded-md border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-text-main">
                                    Morada
                                </label>

                                <input
                                    type="text"
                                    maxLength={255}
                                    value={address}
                                    onChange={(event) => setAddress(event.target.value)}
                                    placeholder="Morada do cliente"
                                    className="w-full rounded-md border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
                                />
                            </div>
                        </div>

                        {formError && (
                            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                                {formError}
                            </p>
                        )}

                        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setFormOpen(false);
                                    resetForm();
                                }}
                                className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-text-muted hover:bg-gray-50"
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1c473f] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isSubmitting ? 'A registar...' : 'Registar cliente'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="rounded-lg border border-gray-200 bg-white p-5">
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-semibold text-text-main">
                            Lista de clientes
                        </h2>

                        <p className="mt-1 text-sm text-text-muted">
                            {customers.length} clientes registados
                        </p>
                    </div>

                    <input
                        type="text"
                        placeholder="Pesquisar por nome ou telefone..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="w-full rounded-md border border-gray-200 px-4 py-2 text-sm outline-none focus:border-primary sm:w-80"
                    />
                </div>

                {loading ? (
                    <p className="py-10 text-center text-sm text-text-muted">
                        A carregar clientes...
                    </p>
                ) : error ? (
                    <p className="py-10 text-center text-sm text-red-600">
                        {error}
                    </p>
                ) : filteredCustomers.length === 0 ? (
                    <p className="py-10 text-center text-sm text-text-muted">
                        Nenhum cliente encontrado.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 text-text-muted">
                                    <th className="px-4 py-3 font-medium">Nome</th>
                                    <th className="px-4 py-3 font-medium">Telefone</th>
                                    <th className="px-4 py-3 font-medium">Email</th>
                                    <th className="px-4 py-3 font-medium">Morada</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCustomers.map((customer) => (
                                    <tr
                                        key={customer.id}
                                        className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                                    >
                                        <td className="px-4 py-4 font-medium text-text-main">
                                            {customer.name}
                                        </td>

                                        <td className="px-4 py-4 text-text-muted">
                                            {customer.phone}
                                        </td>

                                        <td className="px-4 py-4 text-text-muted">
                                            {customer.email || '—'}
                                        </td>

                                        <td className="px-4 py-4 text-text-muted">
                                            {customer.address || '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default CustomersPage;