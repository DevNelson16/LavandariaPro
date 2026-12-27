import api from '../api'
import type { Order } from '../../types/orders'
import type {
  PickupRequest,
  PickupRequestStatus,
  CreatePickupRequestData
} from '../../types/pickup-requests'

export async function createPickupRequest (
  data: CreatePickupRequestData
): Promise<PickupRequest> {
  const response = await api.post<PickupRequest>(
    '/public/pickup-requests',
    data
  )

  return response.data
}

export async function getPickupRequests (): Promise<PickupRequest[]> {
  const response = await api.get<PickupRequest[]>('/pickup-requests')
  return response.data
}

export async function getPickupRequestById (
  id: number
): Promise<PickupRequest> {
  const response = await api.get<PickupRequest>(`/pickup-requests/${id}`)
  return response.data
}

export async function updatePickupRequestStatus (
  id: number,
  status: PickupRequestStatus
): Promise<PickupRequest> {
  const response = await api.patch<PickupRequest>(
    `/pickup-requests/${id}/status`,
    { status }
  )

  return response.data
}

export async function convertPickupRequest (
  id: number
): Promise<Order> {
  const response = await api.post<Order>(
    `/pickup-requests/${id}/convert`
  )

  return response.data
}