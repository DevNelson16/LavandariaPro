import { useEffect, useState } from 'react';
import { getPublicServices } from '../../services/services';
import type { LaundryService } from '../../types/services';

function PublicServicesPage() {
  const [services, setServices] = useState<LaundryService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadServices() {
      try {
        const data = await getPublicServices();
        setServices(data);
      } catch {
        setError('Não foi possível carregar os serviços. Tente novamente mais tarde.');
      } finally {
        setIsLoading(false);
      }
    }

    loadServices();
  }, []);

  function formatPrice(price: string) {
    return Number(price).toLocaleString('pt-PT', {
      style: 'currency',
      currency: 'EUR',
    });
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-12 max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
          Os nossos serviços
        </p>

        <h1 className="text-4xl font-bold tracking-tight text-text-main">
          Cuidado especializado para as suas peças
        </h1>

        <p className="mt-4 text-base leading-7 text-text-muted">
          Conheça os nossos serviços de lavandaria e encontre a solução
          adequada para cuidar das suas roupas e outros artigos.
        </p>
      </div>

      {isLoading && (
        <p className="text-text-muted">A carregar serviços...</p>
      )}

      {error && (
        <p className="rounded-lg border border-danger/30 bg-white p-4 text-danger">
          {error}
        </p>
      )}

      {!isLoading && !error && services.length === 0 && (
        <p className="rounded-lg border border-gray-200 bg-white p-6 text-text-muted">
          De momento, não existem serviços disponíveis.
        </p>
      )}

      {!isLoading && !error && services.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <article
              key={service.id}
              className="rounded-card border border-gray-200 bg-white p-6 transition hover:border-primary/40 hover:shadow-sm"
            >
              <h2 className="text-xl font-semibold text-text-main">
                {service.name}
              </h2>

              <p className="mt-3 min-h-12 text-sm leading-6 text-text-muted">
                {service.description || 'Consulte-nos para mais informações sobre este serviço.'}
              </p>

              <div className="mt-6 border-t border-gray-100 pt-5">
                <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                  Preço
                </p>

                <p className="mt-1 text-2xl font-bold text-primary">
                  {formatPrice(service.price)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default PublicServicesPage;