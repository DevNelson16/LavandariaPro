import api from '../api'
import type {
  Order,
  CreateOrderData,
  OrderStatus,
  CustomerOrder
} from '../../types/orders'
export interface UpdateOrderData {
  status?: OrderStatus
  employeeId?: number
  estimatedDeliveryAt?: string
  notes?: string
}

export async function getOrders (): Promise<Order[]> {
  const response = await api.get<Order[]>('/orders')
  return response.data
}

export async function getOrderById (id: number): Promise<Order> {
  const response = await api.get<Order>(`/orders/${id}`)
  return response.data
}

export async function createOrder (data: CreateOrderData): Promise<Order> {
  const response = await api.post<Order>('/orders', data)
  return response.data
}

export async function updateOrder (
  id: number,
  data: UpdateOrderData
): Promise<Order> {
  const response = await api.patch<Order>(`/orders/${id}`, data)
  return response.data
}

export async function getMyOrders (): Promise<CustomerOrder[]> {
  const response = await api.get<CustomerOrder[]>('/orders/my')
  return response.data
}
