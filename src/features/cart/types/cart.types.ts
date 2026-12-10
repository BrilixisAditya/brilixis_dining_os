import type { MenuItem } from "@/src/types/menuData";

/**
 * Database-backed modifier selected for a cart item.
 */
export interface CartItemModifier {
  modifierId: string;

  modifierGroupId: string;
  modifierGroupName: string;

  modifierName: string;

  modifierType: "include" | "exclude";

  // Frontend price snapshot.
  // Laravel recalculates the authoritative price.
  modifierPrice: number;
}

/**
 * Individual item stored in the customer cart.
 */
export interface CartItem {
  id: string;

  menuItem: MenuItem;

  quantity: number;

  // Actual database-backed modifier selections.
  modifiers: CartItemModifier[];

  // Temporary legacy fields.
  // Retained to avoid breaking existing components.
  /** @deprecated Use modifiers instead. */
  excludedIngredients: string[];

  /** @deprecated Use modifiers instead. */
  addedIngredients: string[];

  customInstructions: string;
}

/**
 * Runtime state of the cart.
 */
export interface CartState {
  sessionId: string | null;
  items: CartItem[];
  updatedAt: number | null;
  isReady: boolean;
}

/**
 * Structure persisted in browser localStorage.
 */
export interface CartStorageRecord {
  version: number;
  diningSessionId: string;
  updatedAt: number;
  items: CartItem[];
}

// --

/**
 * Individual cart item sent to Laravel.
 *
 * Laravel expects database IDs and snake_case field names.
 */
export interface CartOrderItemPayload {
  menu_item_id: number;
  quantity: number;
  modifiers: number[];
}

/**
 * Request body for creating the first group order
 * or starting a subsequent ordering round.
 *
 * host_reservation_token is required by Laravel
 * only for the first-ever group order.
 */
export interface CreateGroupOrderPayload {
  items: CartOrderItemPayload[];
  notes?: string;
  host_reservation_token?: string;
}

/**
 * Request body for contributing to an existing group order.
 */
export interface GroupOrderContributionPayload {
  items: CartOrderItemPayload[];
}

/**
 * Modifier snapshot returned by Laravel.
 */
export interface GroupOrderModifierResponse {
  id: number;
  modifier_id: number;
  modifier_name: string;
  modifier_price: string;
}

/**
 * Order item returned by Laravel.
 */
export interface GroupOrderItemResponse {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name_snapshot: string;
  unit_price: string;
  quantity: string;
  subtotal_amount: string;
  modifiers: GroupOrderModifierResponse[];
}

/**
 * Group order returned by Laravel.
 */
export interface GroupOrderResponse {
  id: number;
  restaurant_id: number;
  dining_session_id: number | null;
  table_id: number | null;
  customer_id: number | null;
  created_by_user_id: number | null;

  // Backend OrderStatus enum:
  // 1=PENDING_APPROVAL, 2=APPROVED,
  // 3=PREPARING, 4=READY, 5=SERVED,
  // 6=COMPLETED, 7=CANCELLED.
  status: 1 | 2 | 3 | 4 | 5 | 6 | 7;

  subtotal_amount: string;
  tax_amount: string;
  discount_amount: string;
  total_amount: string;

  notes: string | null;
  placed_at: string;

  items: GroupOrderItemResponse[];
}

/**
 * Standard Laravel response for group-order operations.
 */
export interface GroupOrderApiResponse {
  success: boolean;
  message: string;
  data: GroupOrderResponse;
}

/**
 * Customer dining-session information required
 * for authenticated cart API requests.
 *
 * The cart service manages idempotency internally.
 */
export interface CartApiCredentials {
  restaurantId: string;
  diningSessionId: string;
  accessToken: string;
}

/**
 * Additional information for initial host order creation.
 */
export interface CreateGroupOrderOptions extends CartApiCredentials {
  hostReservationToken?: string;
  notes?: string;
}
