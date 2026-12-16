export type WaiterOrderStatus =
  | "pending_approval"
  | "approved"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

export interface WaiterOrderModifier {
  id: string;
  modifierId: string;
  name: string;
  price: number;
}

export interface WaiterOrderItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  modifiers: WaiterOrderModifier[];
}

export interface WaiterOrder {
  id: string;

  status: WaiterOrderStatus;

  tableId: string | null;
  tableCode: string | null;
  tableName: string | null;

  diningSessionId: string | null;

  customerId: string | null;

  notes: string | null;

  items: WaiterOrderItem[];

  subtotal: number;
  tax: number;
  discount: number;
  total: number;

  placedAt: string | null;
}
