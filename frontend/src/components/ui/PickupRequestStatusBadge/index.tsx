import type { PickupRequestStatus } from '../../../types/pickup-requests'

interface PickupRequestStatusBadgeProps {
  status: PickupRequestStatus
}

const statusConfig: Record<
  PickupRequestStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Pendente',
    className: 'bg-yellow-100 text-yellow-800',
  },
  APPROVED: {
    label: 'Aprovado',
    className: 'bg-green-100 text-green-800',
  },
  REJECTED: {
    label: 'Rejeitado',
    className: 'bg-red-100 text-red-800',
  },
  CONVERTED: {
    label: 'Convertido em encomenda',
    className: 'bg-blue-100 text-blue-800',
  },
}

function PickupRequestStatusBadge({
  status,
}: PickupRequestStatusBadgeProps) {
  const config = statusConfig[status]

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  )
}

export default PickupRequestStatusBadge