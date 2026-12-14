export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface StaffOrderModifier {
  id: number;
  order_item_id: number;
  modifier_id: number;
  modifier_name: string;
  modifier_price: string;
}

export interface StaffOrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name_snapshot: string;
  unit_price: string;
  quantity: string;
  subtotal_amount: string;
  modifiers: StaffOrderModifier[];
}

export interface StaffOrder {
  id: number;
  restaurant_id: number;
  dining_session_id: number | null;
  table_id: number | null;
  customer_id: number | null;
  created_by_user_id: number | null;

  status: number;

  subtotal_amount: string;
  tax_amount: string;
  discount_amount: string;
  total_amount: string;

  notes: string | null;
  placed_at: string | null;
  completed_at: string | null;

  table: StaffOrderTable | null;
  dining_session: StaffDiningSession | null;

  items: StaffOrderItem[];
}

export interface StaffOrderTable {
  id: number;
  restaurant_id: number;
  table_code: string;
  table_name: string | null;
  section: string | null;
  capacity: number;
  status: number;
}

export interface StaffDiningSession {
  id: number;
  restaurant_id: number;
  table_id: number;
  status: number;
  started_at: string | null;
  ended_at: string | null;
}
