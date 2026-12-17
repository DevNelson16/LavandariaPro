import { useEffect, useState, type FormEvent } from 'react';

import {
  getServices,
  createService,
  updateService,
  updateServiceStatus,
} from '../../services/services';

import type { LaundryService } from '../../types/services';
import { useAuth } from '../../context/Auth/useAuth';

function ServicesPage() {
  const [services, setServices] = useState<LaundryService[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState<LaundryService | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');

  const { employee } = useAuth();
  const isAdmin = employee?.role === 'ADMIN';

  useEffect(() => {
    async function loadServices() {
      try {
        setLoading(true);
        setError('');

        const data = await getServices();
        setServices(data);
      } catch {
        setError('Não foi possível carregar os serviços.');
      } finally {
        setLoading(false);
      }
    }

    loadServices();
  }, []);

  const filteredServices = services.filter((service) =>
    service.name.toLowerCase().includes(search.toLowerCase()),
  );

  function resetForm() {
    setName('');
    setDescription('');
    setPrice('');
    setFormError('');
    setEditingService(null);
  }

  function handleNewService() {
    resetForm();
    setSuccessMessage('');
    setFormOpen(true);
  }

  function handleEditService(service: LaundryService) {
    setEditingService(service);
    setName(service.name);
    setDescription(service.description || '');
    setPrice(service.price);
    setFormError('');
    setSuccessMessage('');
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setFormError('O nome do serviço é obrigatório.');
      return;
    }

    const servicePrice = Number(price);

    if (!price.trim() || !Number.isFinite(servicePrice) || servicePrice <= 0) {
      setFormError('O preço deve ser um valor numérico superior a zero.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError('');
      setSuccessMessage('');

      const serviceData = {
        name: name.trim(),
        description: description.trim() || undefined,
        price: servicePrice,
      };

      if (editingService) {
        const updatedService = await updateService(
          editingService.id,
          serviceData,
        );

        setServices((previous) =>
          previous.map((service) =>
            service.id === updatedService.id ? updatedService : service,
          ),
        );

        setSuccessMessage('Serviço atualizado com sucesso.');
      } else {
        const newService = await createService(serviceData);

        setServices((previous) => [newService, ...previous]);

        setSuccessMessage('Serviço registado com sucesso.');
      }

      resetForm();
      setFormOpen(false);
    } catch {
      setFormError(
        editingService
          ? 'Não foi possível atualizar o serviço. Verifica os dados.'
          : 'Não foi possível registar o serviço. Verifica os dados.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleStatus(service: LaundryService) {
    const action = service.active ? 'desativar' : 'ativar';

    const confirmed = window.confirm(
      `Tens a certeza de que pretendes ${action} este serviço?`,
    );

    if (!confirmed) return;

    try {
      const updatedService = await updateServiceStatus(
        service.id,
        !service.active,
      );

      setServices((previous) =>
        previous.map((item) =>
          item.id === updatedService.id ? updatedService : item,
        ),
      );

      setSuccessMessage(
        service.active
          ? 'Serviço desativado com sucesso.'
          : 'Serviço ativado com sucesso.',
      );

      setError('');
    } catch {
      setError(`Não foi possível ${action} o serviço.`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-main">
            Gestão de serviços
          </h1>

          <p className="mt-1 text-sm text-text-muted">
            Consulta e gestão dos serviços e respetivos preços.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={handleNewService}
            className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
          >
            + Novo serviço
          </button>
        )}
      </div>

      {successMessage && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {formOpen && (
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <h2 className="mb-5 font-semibold text-text-main">
            {editingService ? 'Editar serviço' : 'Registar novo serviço'}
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
                  placeholder="Nome do serviço"
                  className="w-full rounded-md border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-main">
                  Preço (€) *
                </label>

                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="Ex.: 15.50"
                  className="w-full rounded-md border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-text-main">
                  Descrição
                </label>

                <textarea
                  maxLength={255}
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Descrição do serviço (opcional)"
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
                  : editingService
                    ? 'Guardar alterações'
                    : 'Registar serviço'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-text-main">
              Lista de serviços
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              {services.length} serviços registados
            </p>
          </div>

          <input
            type="text"
            placeholder="Pesquisar serviço..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-md border border-gray-200 px-4 py-2 text-sm outline-none focus:border-primary sm:w-80"
          />
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-text-muted">
            A carregar serviços...
          </p>
        ) : error ? (
          <p className="py-10 text-center text-sm text-red-600">{error}</p>
        ) : filteredServices.length === 0 ? (
          <p className="py-10 text-center text-sm text-text-muted">
            Nenhum serviço encontrado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-text-muted">
                  <th className="px-4 py-3 font-medium">Serviço</th>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium">Preço</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  {isAdmin && (
                    <th className="px-4 py-3 text-right font-medium">
                      Ações
                    </th>
                  )}
                </tr>
              </thead>

              <tbody>
                {filteredServices.map((service) => (
                  <tr
                    key={service.id}
                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-4 font-medium text-text-main">
                      {service.name}
                    </td>

                    <td className="px-4 py-4 text-text-muted">
                      {service.description || '—'}
                    </td>

                    <td className="px-4 py-4 font-medium text-text-main">
                      {Number(service.price).toLocaleString('pt-PT', {
                        style: 'currency',
                        currency: 'EUR',
                      })}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={
                          service.active
                            ? 'rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700'
                            : 'rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600'
                        }
                      >
                        {service.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>

                    {isAdmin && (
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => handleEditService(service)}
                            className="text-primary transition hover:text-primary-hover"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStatus(service)}
                            className={
                              service.active
                                ? 'text-red-600 transition hover:text-red-700'
                                : 'text-green-600 transition hover:text-green-700'
                            }
                          >
                            {service.active ? 'Desativar' : 'Ativar'}
                          </button>
                        </div>
                      </td>
                    )}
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

export default ServicesPage;