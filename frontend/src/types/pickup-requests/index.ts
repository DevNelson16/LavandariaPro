export type PickupRequestType =
  | 'PICKUP_ONLY'
  | 'DELIVERY_ONLY'
  | 'PICKUP_AND_DELIVERY'

export type PickupRequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CONVERTED'

export interface PickupRequestItem {
  serviceId: number
  quantity: number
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
  items: PickupRequestItem[]
}