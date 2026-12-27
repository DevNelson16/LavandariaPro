import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import PickupRequestStatusBadge from '../../components/ui/PickupRequestStatusBadge'

import {
  getPickupRequests,
  getPickupRequestById,
  updatePickupRequestStatus,
  convertPickupRequest
} from '../../services/pickup-requests'

import type {
  PickupRequest,
  PickupRequestStatus,
  PickupRequestType
} from '../../types/pickup-requests'

function PickupRequestsPage () {
  const navigate = useNavigate()

  const [requests, setRequests] = useState<PickupRequest[]>([])
  const [selectedRequest, setSelectedRequest] =
    useState<PickupRequest | null>(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] =
    useState<PickupRequestStatus | 'ALL'>('ALL')

  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  async function loadRequests () {
    try {
      setIsLoading(true)
      setError('')

      const data = await getPickupRequests()
      setRequests(data)
    } catch {
      setError('Não foi possível carregar os pedidos de recolha.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [])

  // Deslocar automaticamente até aos detalhes selecionados.
  useEffect(() => {
    if (selectedRequest) {
      document
        .getElementById('pickup-request-details')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
    }
  }, [selectedRequest])

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const term = searchTerm.toLowerCase().trim()

      const matchesSearch =
        request.customerName.toLowerCase().includes(term) ||
        request.phone.toLowerCase().includes(term) ||
        String(request.id).includes(term)

      const matchesStatus =
        statusFilter === 'ALL' || request.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [requests, searchTerm, statusFilter])

  async function handleSelectRequest (id: number) {
    try {
      setActionError('')

      const request = await getPickupRequestById(id)
      setSelectedRequest(request)
    } catch {
      setActionError('Não foi possível carregar os detalhes do pedido.')
    }
  }

  async function handleUpdateStatus (
    status: 'APPROVED' | 'REJECTED'
  ) {
    if (!selectedRequest) return

    const confirmation =
      status === 'APPROVED'
        ? 'Tem a certeza de que pretende aprovar este pedido?'
        : 'Tem a certeza de que pretende rejeitar este pedido?'

    if (!window.confirm(confirmation)) return

    try {
      setIsProcessing(true)
      setActionError('')

      const updatedRequest = await updatePickupRequestStatus(
        selectedRequest.id,
        status
      )

      setSelectedRequest(updatedRequest)

      setRequests((previous) =>
        previous.map((request) =>
          request.id === updatedRequest.id
            ? updatedRequest
            : request
        )
      )
    } catch {
      setActionError('Não foi possível atualizar o estado do pedido.')
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleConvert () {
    if (!selectedRequest) return

    const confirmation = window.confirm(
      'Pretende converter este pedido numa encomenda? Esta operação criará uma encomenda no sistema.'
    )

    if (!confirmation) return

    try {
      setIsProcessing(true)
      setActionError('')

      const order = await convertPickupRequest(selectedRequest.id)

      await loadRequests()

      setSelectedRequest(null)

      navigate('/orders', {
        state: {
          convertedOrderId: order.id
        }
      })
    } catch {
      setActionError(
        'Não foi possível converter o pedido numa encomenda.'
      )
    } finally {
      setIsProcessing(false)
    }
  }

  function formatDate (date: string | null) {
    if (!date) return '—'

    return new Date(date).toLocaleDateString('pt-PT')
  }

  function formatPrice (value: string) {
    return Number(value).toLocaleString('pt-PT', {
      style: 'currency',
      currency: 'EUR'
    })
  }

  function getRequestTypeLabel (type: PickupRequestType) {
    const labels: Record<PickupRequestType, string> = {
      PICKUP_ONLY: 'Apenas recolha',
      DELIVERY_ONLY: 'Apenas entrega',
      PICKUP_AND_DELIVERY: 'Recolha e entrega'
    }

    return labels[type]
  }

  return (
    <div className="space-y-6 p-6">

      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-bold text-text-main">
          Pedidos de Recolha
        </h1>

        <p className="mt-1 text-sm text-text-muted">
          Consulte e faça a gestão dos pedidos submetidos pelos clientes.
        </p>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total de pedidos',
            value: requests.length
          },
          {
            label: 'Pendentes',
            value: requests.filter((r) => r.status === 'PENDING').length
          },
          {
            label: 'Aprovados',
            value: requests.filter((r) => r.status === 'APPROVED').length
          },
          {
            label: 'Convertidos',
            value: requests.filter((r) => r.status === 'CONVERTED').length
          }
        ].map((stat) => (
          <Card key={stat.label} className="p-5">
            <p className="text-sm text-text-muted">
              {stat.label}
            </p>

            <p className="mt-2 text-2xl font-bold text-text-main">
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Pesquisa e filtros */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 md:flex-row">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Pesquisar por nome, telefone ou ID..."
            className="w-full rounded-md border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary md:flex-1"
          />

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as PickupRequestStatus | 'ALL'
              )
            }
            className="rounded-md border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="ALL">Todos os estados</option>
            <option value="PENDING">Pendentes</option>
            <option value="APPROVED">Aprovados</option>
            <option value="REJECTED">Rejeitados</option>
            <option value="CONVERTED">Convertidos</option>
          </select>

          <Button
            variant="secondary"
            onClick={() => void loadRequests()}
            isLoading={isLoading}
          >
            Atualizar
          </Button>
        </div>
      </Card>

      {/* Listagem */}
      <Card className="overflow-hidden">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-text-main">
            Pedidos recebidos
          </h2>
        </div>

        {error && (
          <p className="p-5 text-sm text-danger">
            {error}
          </p>
        )}

        {isLoading ? (
          <p className="p-6 text-sm text-text-muted">
            A carregar pedidos...
          </p>
        ) : filteredRequests.length === 0 ? (
          <p className="p-6 text-sm text-text-muted">
            Não foram encontrados pedidos.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-text-muted">
                <tr>
                  <th className="px-5 py-4">Pedido</th>
                  <th className="px-5 py-4">Cliente</th>
                  <th className="px-5 py-4">Telefone</th>
                  <th className="px-5 py-4">Modalidade</th>
                  <th className="px-5 py-4">Data</th>
                  <th className="px-5 py-4">Estado</th>
                  <th className="px-5 py-4">Ação</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredRequests.map((request) => (
                  <tr key={request.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium">
                      #{request.id}
                    </td>

                    <td className="px-5 py-4">
                      {request.customerName}
                    </td>

                    <td className="px-5 py-4">
                      {request.phone}
                    </td>

                    <td className="px-5 py-4">
                      {getRequestTypeLabel(request.requestType)}
                    </td>

                    <td className="px-5 py-4">
                      {formatDate(request.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <PickupRequestStatusBadge
                        status={request.status}
                      />
                    </td>

                    <td className="px-5 py-4">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          void handleSelectRequest(request.id)
                        }
                      >
                        Consultar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detalhes */}
      {selectedRequest && (
        <div
          id="pickup-request-details"
          className="scroll-mt-6"
        >
          <Card className="space-y-6 p-6">

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-text-main">
                  Pedido #{selectedRequest.id}
                </h2>

                <p className="mt-1 text-sm text-text-muted">
                  Submetido em {formatDate(selectedRequest.createdAt)}
                </p>
              </div>

              <PickupRequestStatusBadge
                status={selectedRequest.status}
              />
            </div>

            {/* Cliente */}
            <section>
              <h3 className="mb-3 font-semibold text-text-main">
                Dados do cliente
              </h3>

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <p>
                  <span className="text-text-muted">Nome: </span>
                  {selectedRequest.customerName}
                </p>

                <p>
                  <span className="text-text-muted">Telefone: </span>
                  {selectedRequest.phone}
                </p>

                <p>
                  <span className="text-text-muted">Email: </span>
                  {selectedRequest.email || '—'}
                </p>

                <p>
                  <span className="text-text-muted">Modalidade: </span>
                  {getRequestTypeLabel(selectedRequest.requestType)}
                </p>
              </div>
            </section>

            {/* Recolha e entrega */}
            <section>
              <h3 className="mb-3 font-semibold text-text-main">
                Recolha e entrega
              </h3>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-md bg-gray-50 p-4">
                  <h4 className="mb-2 font-medium text-text-main">
                    Recolha
                  </h4>

                  <p className="text-sm text-text-muted">
                    Morada: {selectedRequest.pickupAddress || '—'}
                  </p>

                  <p className="mt-1 text-sm text-text-muted">
                    Data: {formatDate(selectedRequest.pickupDate)}
                  </p>

                  <p className="mt-1 text-sm text-text-muted">
                    Horário: {selectedRequest.pickupTime || '—'}
                  </p>
                </div>

                <div className="rounded-md bg-gray-50 p-4">
                  <h4 className="mb-2 font-medium text-text-main">
                    Entrega
                  </h4>

                  <p className="text-sm text-text-muted">
                    Morada: {selectedRequest.deliveryAddress || '—'}
                  </p>

                  <p className="mt-1 text-sm text-text-muted">
                    Data: {formatDate(selectedRequest.deliveryDate)}
                  </p>

                  <p className="mt-1 text-sm text-text-muted">
                    Horário: {selectedRequest.deliveryTime || '—'}
                  </p>
                </div>
              </div>
            </section>

            {/* Serviços */}
            <section>
              <h3 className="mb-3 font-semibold text-text-main">
                Serviços solicitados
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bg-gray-50 text-text-muted">
                    <tr>
                      <th className="px-4 py-3">Serviço</th>
                      <th className="px-4 py-3">Quantidade</th>
                      <th className="px-4 py-3">Preço unitário</th>
                      <th className="px-4 py-3">Subtotal</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {selectedRequest.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          {item.service.name}
                        </td>

                        <td className="px-4 py-3">
                          {item.quantity}
                        </td>

                        <td className="px-4 py-3">
                          {formatPrice(item.unitPrice)}
                        </td>

                        <td className="px-4 py-3 font-medium">
                          {formatPrice(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 text-right">
                <span className="text-sm text-text-muted">
                  Total estimado:{' '}
                </span>

                <span className="text-lg font-bold text-primary">
                  {formatPrice(
                    selectedRequest.items.reduce(
                      (total, item) =>
                        total + Number(item.subtotal),
                      0
                    ).toString()
                  )}
                </span>
              </div>
            </section>

            {/* Observações */}
            {selectedRequest.notes && (
              <section>
                <h3 className="mb-2 font-semibold text-text-main">
                  Observações
                </h3>

                <p className="rounded-md bg-gray-50 p-4 text-sm text-text-muted">
                  {selectedRequest.notes}
                </p>
              </section>
            )}

            {/* Encomenda associada */}
            {selectedRequest.orderId !== null && (
              <p className="rounded-md bg-blue-50 p-4 text-sm text-blue-800">
                Este pedido foi convertido na encomenda #{selectedRequest.orderId}.
              </p>
            )}

            {/* Erros */}
            {actionError && (
              <p className="text-sm text-danger">
                {actionError}
              </p>
            )}

            {/* Ações */}
            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-5">

              {selectedRequest.status === 'PENDING' && (
                <>
                  <Button
                    onClick={() => void handleUpdateStatus('APPROVED')}
                    isLoading={isProcessing}
                  >
                    Aprovar pedido
                  </Button>

                  <Button
                    variant="danger"
                    onClick={() => void handleUpdateStatus('REJECTED')}
                    isLoading={isProcessing}
                  >
                    Rejeitar pedido
                  </Button>
                </>
              )}

              {selectedRequest.status === 'APPROVED' && (
                <Button
                  onClick={() => void handleConvert()}
                  isLoading={isProcessing}
                >
                  Converter em encomenda
                </Button>
              )}

              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedRequest(null)
                  setActionError('')
                }}
              >
                Fechar detalhes
              </Button>

            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export default PickupRequestsPage
