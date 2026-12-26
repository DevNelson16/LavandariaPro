import api from '../api'
import type { CreatePickupRequestData } from '../../types/pickup-requests'

export async function createPickupRequest (
  data: CreatePickupRequestData
) {
  const response = await api.post(
    '/public/pickup-requests',
    data
  )

  return response.data
}
