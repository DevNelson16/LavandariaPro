export type PickupRequestType =
  | 'PICKUP_ONLY'
  | 'DELIVERY_ONLY'
  | 'PICKUP_AND_DELIVERY'

export type PickupRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CONVERTED'

export interface PickupRequestService {
  id: number
  name: string
  description: string | null
  price: string
  active: boolean
}

export interface PickupRequestItem {
  id: number
  requestId: number
  serviceId: number
  quantity: number
  unitPrice: string
  subtotal: string
  createdAt: string
  service: PickupRequestService
}

export interface PickupRequestOrder {
  id: number
}

export interface PickupRequest {
  id: number
  customerName: string
  phone: string
  email: string | null
  pickupAddress: string | null
  deliveryAddress: string | null
  pickupDate: string | null
  pickupTime: string | null
  deliveryDate: string | null
  deliveryTime: string | null
  requestType: PickupRequestType
  status: PickupRequestStatus
  notes: string | null
  orderId: number | null
  createdAt: string
  updatedAt: string
  items: PickupRequestItem[]
  order: PickupRequestOrder | null
}

export interface CreatePickupRequestData {
  customerName: string
  phone: string
  email?: string
  pickupAddress?: string
  deliveryAddress?: string
  pickupDate?: string
  pickupTime?: string
  deliveryDate?: string
  deliveryTime?: string
  requestType: PickupRequestType
  notes?: string
  items: {
    serviceId: number
    quantity: number
  }[]
}