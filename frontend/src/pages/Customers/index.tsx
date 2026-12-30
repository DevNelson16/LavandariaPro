import { useEffect, useState, type FormEvent } from 'react';

import {
  getCustomers,
  getInactiveCustomers,
  createCustomer,
  updateCustomer,
  deactivateCustomer,
  activateCustomer,
  generateCustomerActivationToken,
} from '../../services/customers';
import type { CustomerActivationTokenResponse } from '../../services/customers';
import type { Customer } from '../../types/customers';
import { useAuth } from '../../context/Auth/useAuth';

function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [inactiveCustomers, setInactiveCustomers] = useState<Customer[]>([]);
  const [activeTab, setActiveTab] = useState<'active' | 'inactive'>('active');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const [activationToken, setActivationToken] =
    useState<CustomerActivationTokenResponse | null>(null);

  const [isGeneratingActivationToken, setIsGeneratingActivationToken] =
    useState(false);

  const [activationTokenError, setActivationTokenError] = useState('');

  const { employee } = useAuth();
  const isAdmin = employee?.role === 'ADMIN';

  useEffect(() => {
    async function loadCustomers() {
      try {
        setLoading(true);
        setError('');

        const [activeData, inactiveData] = await Promise.all([
          getCustomers(),
          isAdmin ? getInactiveCustomers() : Promise.resolve([]),
        ]);

        setCustomers(activeData);
        setInactiveCustomers(inactiveData);
      } catch {
        setError('Não foi possível carregar os clientes.');
      } finally {
        setLoading(false);
      }
    }

    loadCustomers();
  }, [isAdmin]);

  const currentCustomers =
    activeTab === 'active' ? customers : inactiveCustomers;

  const filteredCustomers = currentCustomers.filter((customer) => {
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
    setEditingCustomer(null);
  }

  function handleNewCustomer() {
    resetForm();
    setSuccessMessage('');
    setFormOpen(true);
  }

  function handleEditCustomer(customer: Customer) {
    setEditingCustomer(customer);
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email || '');
    setAddress(customer.address || '');
    setFormError('');
    setSuccessMessage('');
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setFormError('O nome do cliente é obrigatório.');
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');

    if (phoneDigits.length < 9) {
      setFormError(
        'Introduz um número de telefone válido, com pelo menos 9 dígitos.',
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError('');
      setSuccessMessage('');

      const customerData = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      };

      if (editingCustomer) {
        const updatedCustomer = await updateCustomer(
          editingCustomer.id,
          customerData,
        );

        setCustomers((previous) =>
          previous.map((customer) =>
            customer.id === updatedCustomer.id ? updatedCustomer : customer,
          ),
        );

        setSuccessMessage('Cliente atualizado com sucesso.');
      } else {
        const newCustomer = await createCustomer(customerData);

        setCustomers((previous) => [newCustomer, ...previous]);

        setSuccessMessage('Cliente registado com sucesso.');
      }

      resetForm();
      setFormOpen(false);
    } catch {
      setFormError(
        editingCustomer
          ? 'Não foi possível atualizar o cliente. Verifica os dados.'
          : 'Não foi possível registar o cliente. Verifica os dados.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeactivateCustomer(customerId: number) {
    const confirmed = window.confirm(
      'Tens a certeza de que pretendes desativar este cliente?',
    );

    if (!confirmed) return;

    try {
      const deactivatedCustomer = await deactivateCustomer(customerId);

      setInactiveCustomers((currentCustomers) => [
        deactivatedCustomer,
        ...currentCustomers,
      ]);

      setCustomers((currentCustomers) =>
        currentCustomers.filter((customer) => customer.id !== customerId),
      );

      setSuccessMessage('Cliente desativado com sucesso.');
      setError('');
    } catch {
      setError('Não foi possível desativar o cliente.');
    }
  }

  async function handleActivateCustomer(customerId: number) {
    try {
      const activatedCustomer = await activateCustomer(customerId);

      setInactiveCustomers((currentCustomers) =>
        currentCustomers.filter((customer) => customer.id !== customerId),
      );

      setCustomers((currentCustomers) => [
        activatedCustomer,
        ...currentCustomers,
      ]);

      setSuccessMessage('Cliente reativado com sucesso.');
      setError('');
    } catch {
      setError('Não foi possível reativar o cliente.');
    }
  }

  async function handleGenerateActivationToken(customerId: number) {
    try {
      setIsGeneratingActivationToken(true);
      setActivationTokenError('');
      setActivationToken(null);

      const response = await generateCustomerActivationToken(customerId);

      setActivationToken(response);
    } catch {
      setActivationTokenError(
        'Não foi possível gerar o token. Verifica se o cliente tem email e ainda não possui uma conta ativa.',
      );
    } finally {
      setIsGeneratingActivationToken(false);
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

        {activeTab === 'active' && (
          <button
            type="button"
            onClick={handleNewCustomer}
            className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
          >
            + Novo cliente
          </button>
        )}
      </div>

      {successMessage && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {activationTokenError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {activationTokenError}
        </div>
      )}

      {activationToken && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold text-blue-900">
                Token de ativação gerado
              </h2>

              <p className="mt-1 text-sm text-blue-800">
                Entrega este token ao cliente para que possa criar a sua palavra-passe.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActivationToken(null)}
              className="text-sm text-blue-700 hover:text-blue-900"
            >
              Fechar
            </button>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-sm font-medium text-blue-900">
              Token de ativação
            </label>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={activationToken.token}
                className="min-w-0 flex-1 rounded-md border border-blue-200 bg-white px-3 py-2 font-mono text-sm"
              />

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(activationToken.token);
                }}
                className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                Copiar token
              </button>
            </div>
          </div>

          <p className="mt-3 text-sm text-blue-900">
            <strong>Expira em:</strong>{' '}
            {new Date(activationToken.expiresAt).toLocaleString('pt-PT')}
          </p>

          <p className="mt-2 text-xs text-blue-800">
            Este token só pode ser utilizado uma vez e expira após 30 minutos.
            Não o partilhes com terceiros.
          </p>
        </div>
      )}

      {formOpen && (
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <h2 className="mb-5 font-semibold text-text-main">
            {editingCustomer ? 'Editar cliente' : 'Registar novo cliente'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting
                  ? 'A guardar...'
                  : editingCustomer
                    ? 'Guardar alterações'
                    : 'Registar cliente'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        {isAdmin && (
          <div className="mb-5 flex gap-2 border-b border-gray-200">
            <button
              type="button"
              onClick={() => setActiveTab('active')}
              className={`border - b - 2 px - 4 py - 2 text - sm font - medium transition ${activeTab === 'active'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-muted hover:text-text-main'
                } `}
            >
              Ativos ({customers.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('inactive')}
              className={`border - b - 2 px - 4 py - 2 text - sm font - medium transition ${activeTab === 'inactive'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-muted hover:text-text-main'
                } `}
            >
              Inativos ({inactiveCustomers.length})
            </button>
          </div>
        )}

        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-text-main">
              {activeTab === 'active' ? 'Clientes ativos' : 'Clientes inativos'}
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              {currentCustomers.length} clientes registados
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
          <p className="py-10 text-center text-sm text-red-600">{error}</p>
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
                  <th className="px-4 py-3 text-right font-medium">Ações</th>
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

                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        {activeTab === 'active' ? (
                          <>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleEditCustomer(customer)}
                                className="text-primary transition hover:text-primary-hover"
                              >
                                Editar
                              </button>
                            )}

                            {isAdmin && (
                              <button
                                type="button"
                                disabled={isGeneratingActivationToken}
                                onClick={() => handleGenerateActivationToken(customer.id)}
                                className="text-blue-600 transition hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isGeneratingActivationToken ? 'A gerar...' : 'Ativar conta'}
                              </button>
                            )}

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeactivateCustomer(customer.id)
                                }
                                className="text-red-600 transition hover:text-red-700"
                              >
                                Desativar
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleActivateCustomer(customer.id)}
                            className="text-primary transition hover:text-primary-hover"
                          >
                            Reativar
                          </button>
                        )}
                      </div>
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
