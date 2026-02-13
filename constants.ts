import { PurchaseOrder, DeliverySlot } from './types';

export const MOCK_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: '1',
    poNumber: 'PO-7821',
    supplier: 'Acme Electronics',
    expectedDate: '2024-05-20',
    itemCount: 150,
    status: 'OPEN',
    items: ['Circuit Boards', 'Power Supplies', 'Connectors'],
  },
  {
    id: '2',
    poNumber: 'PO-9002',
    supplier: 'Global Textiles Ltd',
    expectedDate: '2024-05-21',
    itemCount: 45,
    status: 'OPEN',
    items: ['Cotton Rolls', 'Dye Packs'],
  },
  {
    id: '3',
    poNumber: 'PO-3341',
    supplier: 'Fresh Foods Inc',
    expectedDate: '2024-05-22',
    itemCount: 200,
    status: 'OPEN',
    items: ['Apples', 'Oranges', 'Bananas'],
  },
  {
    id: '4',
    poNumber: 'PO-1122',
    supplier: 'TechParts Co.',
    expectedDate: '2024-05-20',
    itemCount: 10,
    status: 'BOOKED',
    items: ['Servers', 'Racks'],
  }
];

// Helper to generate slots for the next 3 days
const generateSlots = (): DeliverySlot[] => {
  const slots: DeliverySlot[] = [];
  const today = new Date();
  const bayCount = 3;

  for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
    const date = new Date(today);
    date.setDate(today.getDate() + dayOffset);
    date.setHours(0, 0, 0, 0);

    // 8 AM to 4 PM slots
    for (let hour = 8; hour < 16; hour += 2) {
      for (let bay = 1; bay <= bayCount; bay++) {
        const start = new Date(date);
        start.setHours(hour);
        const end = new Date(date);
        end.setHours(hour + 2);
        
        // Random availability
        const isAvailable = Math.random() > 0.3;

        slots.push({
          id: `slot-${dayOffset}-${hour}-${bay}`,
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          bayNumber: `Bay ${bay}`,
          isAvailable,
        });
      }
    }
  }
  return slots;
};

export const MOCK_SLOTS = generateSlots();