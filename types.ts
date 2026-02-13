export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplier: string;
  expectedDate: string;
  itemCount: number;
  status: 'OPEN' | 'BOOKED' | 'DELIVERED';
  items: string[];
}

export interface DeliverySlot {
  id: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  bayNumber: string;
  isAvailable: boolean;
}

export interface ExtractedInfo {
  poNumber: string | null;
  supplier: string | null;
  confidence: number;
}

export interface Booking {
  id: string;
  poId: string;
  slotId: string;
  timestamp: number;
  status: 'CONFIRMED' | 'PENDING';
  fullPallets: number;
  mixedPallets: number;
  email: string;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  NEW_BOOKING = 'NEW_BOOKING',
  SUCCESS = 'SUCCESS',
  DISPATCHER = 'DISPATCHER',
}

export enum BookingStep {
  UPLOAD = 1,
  VALIDATE = 2,
  SLOT_SELECTION = 3,
  REVIEW = 4,
}