import api from '../api'
import type { LaundryService } from '../../types/services'

export interface CreateServiceData {
  name: string
  description?: string
  price: number
}

export type UpdateServiceData = Partial<CreateServiceData>

export async function getServices (): Promise<LaundryService[]> {
  const response = await api.get<LaundryService[]>('/services')
  return response.data
}

export async function getPublicServices (): Promise<LaundryService[]> {
  const response = await api.get<LaundryService[]>('/public/services')
  return response.data
}

export async function createService (
  data: CreateServiceData
): Promise<LaundryService> {
  const response = await api.post<LaundryService>('/services', data)
  return response.data
}

export async function updateService (
  id: number,
  data: UpdateServiceData
): Promise<LaundryService> {
  const response = await api.patch<LaundryService>(`/services/${id}`, data)
  return response.data
}

export async function updateServiceStatus (
  id: number,
  active: boolean
): Promise<LaundryService> {
  const response = await api.patch<LaundryService>(
    `/services/${id}/status?active=${active}`
  )
  return response.data
}
