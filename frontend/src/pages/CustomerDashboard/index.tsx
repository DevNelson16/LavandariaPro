import { useEffect, useState } from 'react';

import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import PaymentStatusBadge from '../../components/ui/PaymentStatusBadge';

import { getMyOrders } from '../../services/orders';

import type { CustomerOrder } from '../../types/orders';

import { useAuth } from '../../context/Auth/useAuth';

function CustomerDashboardPage() {
  const { customer } = useAuth();

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadOrders() {
      try {
        const data = await getMyOrders();
        setOrders(data);
      } catch {
        setError('Não foi possível carregar as suas encomendas.');
      } finally {
        setIsLoading(false);
      }
    }

    loadOrders();
  }, []);

  const ordersInProgress = orders.filter(
    (order) => order.status === 'IN_PROGRESS',
  ).length;

  const ordersReady = orders.filter(
    (order) => order.status === 'READY',
  ).length;

  const ordersDelivered = orders.filter(
    (order) => order.status === 'DELIVERED',
  ).length;

  function formatCurrency(value: string) {
    return Number(value).toLocaleString('pt-PT', {
      style: 'currency',
      currency: 'EUR',
    });
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString('pt-PT');
  }

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          A minha área
        </h1>

        <p className="mt-2 text-sm text-text-muted">
          Bem-vindo, {customer?.name}.
        </p>

        <p className="mt-1 text-sm text-text-muted">
          Consulte as suas encomendas e acompanhe o respetivo estado.
        </p>
      </header>

      <section>
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-text-main">
            Resumo das encomendas
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total de encomendas"
            value={isLoading ? '...' : error ? '—' : orders.length}
            description="Todas as suas encomendas"
          />

          <StatCard
            title="Em processamento"
            value={isLoading ? '...' : error ? '—' : ordersInProgress}
            description="Encomendas em tratamento"
          />

          <StatCard
            title="Prontas para entrega"
            value={isLoading ? '...' : error ? '—' : ordersReady}
            description="Aguardam levantamento"
          />

          <StatCard
            title="Entregues"
            value={isLoading ? '...' : error ? '—' : ordersDelivered}
            description="Encomendas concluídas"
          />
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-text-main">
            As minhas encomendas
          </h2>

          <p className="mt-1 text-sm text-text-muted">
            Consulte o histórico, os estados e os pagamentos.
          </p>
        </div>

        <div className="overflow-x-auto rounded-card border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-text-muted">
              <tr>
                <th className="px-5 py-4 font-medium">Encomenda</th>
                <th className="px-5 py-4 font-medium">Serviços</th>
                <th className="px-5 py-4 font-medium">Data</th>
                <th className="px-5 py-4 font-medium">Estado</th>
                <th className="px-5 py-4 font-medium">Pagamento</th>
                <th className="px-5 py-4 font-medium">Total</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-text-muted"
                  >
                    A carregar as suas encomendas...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-danger"
                  >
                    {error}
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-text-muted"
                  >
                    Ainda não tem encomendas registadas.
                  </td>
                </tr>
              ) : (
                orders.slice(0, 5).map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-4 font-medium text-text-main">
                      #{order.id}
                    </td>

                    <td className="px-5 py-4">
                      {order.items
                        .map((item) => item.service.name)
                        .join(', ')}
                    </td>

                    <td className="px-5 py-4">
                      {formatDate(order.receivedAt)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>

                    <td className="px-5 py-4">
                      {order.payment ? (
                        <PaymentStatusBadge
                          status={order.payment.status}
                        />
                      ) : (
                        <span className="text-text-muted">
                          Sem pagamento
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 font-medium">
                      {formatCurrency(order.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default CustomerDashboardPage;