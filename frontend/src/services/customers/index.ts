import api from '../api'
import type { Customer } from '../../types/customers'

export interface CreateCustomerData {
  name: string
  phone: string
  email?: string
  address?: string
}

export type UpdateCustomerData = Partial<CreateCustomerData>

export async function getCustomers (): Promise<Customer[]> {
  const response = await api.get<Customer[]>('/customers')
  return response.data
}

export async function createCustomer (
  data: CreateCustomerData
): Promise<Customer> {
  const response = await api.post<Customer>('/customers', data)
  return response.data
}

export async function updateCustomer (
  id: number,
  data: UpdateCustomerData
): Promise<Customer> {
  const response = await api.patch<Customer>(`/customers/${id}`, data)
  return response.data
}

export async function deactivateCustomer (id: number): Promise<Customer> {
  const response = await api.delete<Customer>(`/customers/${id}`)
  return response.data
}

export async function getInactiveCustomers (): Promise<Customer[]> {
  const response = await api.get<Customer[]>('/customers/inactive')
  return response.data
}

export async function activateCustomer (id: number): Promise<Customer> {
  const response = await api.patch<Customer>(`/customers/${id}/activate`)
  return response.data
}

export interface CustomerActivationTokenResponse {
  message: string
  token: string
  expiresAt: string
}

export async function generateCustomerActivationToken (
  id: number
): Promise<CustomerActivationTokenResponse> {
  const response = await api.post<CustomerActivationTokenResponse>(
    `/customers/${id}/account-activation`
  )

  return response.data
}