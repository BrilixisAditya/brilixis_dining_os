import { apiRequest } from "@/src/services/api/client";

import type { CartItem } from "../types/cart.types";

import type {
  CartOrderItemPayload,
  CreateGroupOrderPayload,
  GroupOrderContributionPayload,
  GroupOrderApiResponse,
  CreateGroupOrderOptions,
  CartApiCredentials,
} from "../types/cart.types";

import {
  clearCartIdempotencyKey,
  getOrCreateCartIdempotencyKey,
} from "../utils/cartIdempotency";

/*
 * Customer QR group-order endpoints.
 *
 * These routes use the dining-session access token,
 * not the restaurant staff Sanctum token.
 */
const CUSTOMER_ORDER_ENDPOINT = "/api/v1/restaurant/customer/orders";

export type CurrentGroupOrderStatus =
  | "pending_approval"
  | "approved"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

export interface CurrentGroupOrderModifier {
  id: number;
  modifier_id: number;
  name: string;
  price: string;
}

export interface CurrentGroupOrderItem {
  id: number;
  menu_item_id: number;
  item_name: string;
  unit_price: string;
  quantity: string;
  subtotal_amount: string;
  modifiers: CurrentGroupOrderModifier[];
}

export interface CurrentGroupOrder {
  id: number;
  status: CurrentGroupOrderStatus;
  status_code: number;
  subtotal_amount: string;
  tax_amount: string;
  discount_amount: string;
  total_amount: string;
  notes: string | null;
  placed_at: string | null;
  items: CurrentGroupOrderItem[];
}

export interface GroupOrderParticipantState {
  has_submitted: boolean;
  can_contribute: boolean;
  can_start_next_round: boolean;
}

export interface CurrentGroupOrderApiResponse {
  success: boolean;
  message: string;
  data: {
    order: CurrentGroupOrder | null;
    participant: GroupOrderParticipantState;
  };
}

/**
 * Validate database IDs received from frontend cart items.
 *
 * Menu and modifier IDs must be positive integer database IDs.
 */
function toDatabaseId(value: string, fieldName: string): number {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(`Invalid ${fieldName}: ${value}`);
  }

  return id;
}

/**
 * Convert frontend cart items into Laravel's request format.
 *
 * Frontend:
 * menuItem.id
 * modifiers[].modifierId
 *
 * Laravel:
 * menu_item_id
 * modifiers[]
 */
function mapCartItemsToPayload(cartItems: CartItem[]): CartOrderItemPayload[] {
  if (cartItems.length === 0) {
    throw new Error("Your cart is empty.");
  }

  return cartItems.map((item) => {
    if (
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 99999.999 ||
      Number(item.quantity.toFixed(3)) !== item.quantity
    ) {
      throw new Error(`Invalid quantity for ${item.menuItem.name}.`);
    }

    const modifierIds = item.modifiers.map((modifier) =>
      toDatabaseId(modifier.modifierId, "modifier ID"),
    );

    if (new Set(modifierIds).size !== modifierIds.length) {
      throw new Error(`Duplicate modifiers found for ${item.menuItem.name}.`);
    }

    return {
      menu_item_id: toDatabaseId(item.menuItem.id, "menu item ID"),

      quantity: item.quantity,

      modifiers: modifierIds,
    };
  });
}

/**
 * Validate the idempotency key before sending a request.
 *
 * The same key must be reused when retrying the same logical
 * submission after a network failure.
 */
function validateIdempotencyKey(key: string): void {
  if (!/^[a-zA-Z0-9._:-]{16,64}$/.test(key)) {
    throw new Error("Invalid idempotency key.");
  }
}

/**
 * Build authenticated customer-order headers.
 */
function buildCartRequestHeaders(
  accessToken: string,
  idempotencyKey: string,
): HeadersInit {
  if (!accessToken.trim()) {
    throw new Error("Dining-session access token is missing.");
  }

  return {
    Authorization: `Bearer ${accessToken}`,
    "Idempotency-Key": idempotencyKey,
  };
}

/**
 * Build authentication headers for read-only customer requests.
 *
 * GET requests do not need an idempotency key.
 */
function buildCustomerAuthHeaders(accessToken: string): HeadersInit {
  if (!accessToken.trim()) {
    throw new Error("Dining-session access token is missing.");
  }

  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

/**
 * Create the initial group order or a subsequent round.
 *
 * The same idempotency key is reused when a request fails,
 * allowing safe retries without duplicate orders.
 */
export async function createGroupOrder(
  cartItems: CartItem[],
  options: CreateGroupOrderOptions,
): Promise<GroupOrderApiResponse> {
  const scope = {
    restaurantId: options.restaurantId,
    diningSessionId: options.diningSessionId,
    operation: "create-group-order" as const,
  };

  // Collect customer instructions from cart items.
  // Remove duplicates because the same instruction may be
  // repeated across multiple dishes.
  const itemNotes = [
    ...new Set(
      cartItems.map((item) => item.customInstructions.trim()).filter(Boolean),
    ),
  ];

  const notes = [
    ...new Set([options.notes?.trim() ?? "", ...itemNotes].filter(Boolean)),
  ].join("\n");

  const idempotencyKey = getOrCreateCartIdempotencyKey(scope);

  const payload: CreateGroupOrderPayload = {
    items: mapCartItemsToPayload(cartItems),

    ...(notes ? { notes } : {}),

    ...(options.hostReservationToken
      ? { host_reservation_token: options.hostReservationToken }
      : {}),
  };

  const response = await apiRequest<GroupOrderApiResponse>(
    CUSTOMER_ORDER_ENDPOINT,
    {
      method: "POST",
      headers: buildCartRequestHeaders(options.accessToken, idempotencyKey),
      body: JSON.stringify(payload),
    },
  );

  if (response.success) {
    clearCartIdempotencyKey(scope);
  }

  return response;
}

/**
 * Add a participant's cart to an existing pending group order.
 */
export async function contributeToGroupOrder(
  orderId: number,
  cartItems: CartItem[],
  credentials: CartApiCredentials,
): Promise<GroupOrderApiResponse> {
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    throw new Error("Invalid group-order ID.");
  }

  const scope = {
    restaurantId: credentials.restaurantId,
    diningSessionId: credentials.diningSessionId,
    operation: "contribution" as const,
    orderId,
  };

  const idempotencyKey = getOrCreateCartIdempotencyKey(scope);

  const payload: GroupOrderContributionPayload = {
    items: mapCartItemsToPayload(cartItems),
  };

  const response = await apiRequest<GroupOrderApiResponse>(
    `${CUSTOMER_ORDER_ENDPOINT}/${orderId}/contributions`,
    {
      method: "POST",
      headers: buildCartRequestHeaders(credentials.accessToken, idempotencyKey),
      body: JSON.stringify(payload),
    },
  );

  if (response.success) {
    clearCartIdempotencyKey(scope);
  }

  return response;
}

/**
 * Fetch the latest QR group order for the current dining session.
 *
 * Returns order: null when the host has not placed the first order.
 *
 * The participant submission state comes from Laravel's
 * authenticated dining-session credential.
 */
export async function getCurrentGroupOrder(
  credentials: CartApiCredentials,
): Promise<CurrentGroupOrderApiResponse> {
  const response = await apiRequest<CurrentGroupOrderApiResponse>(
    `${CUSTOMER_ORDER_ENDPOINT}/current`,
    {
      method: "GET",
      headers: buildCustomerAuthHeaders(credentials.accessToken),
    },
  );

  if (!response.success) {
    throw new Error(
      response.message || "Unable to fetch the current group order.",
    );
  }

  return response;
}
