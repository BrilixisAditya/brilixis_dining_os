// services/order.service.ts
import { apiRequest } from "./api/client";

import {
  Order,
  OrderStatus,
  CreateOrderRequest,
  UpdateOrderRequest,
} from "../types/order_type";
import { ApiResponse, StaffOrder } from "../types/staff_order.types";

/* -------------------------------------------------------------------------- */
/*                               ORDER QUERIES                                */
/* -------------------------------------------------------------------------- */

export async function getPendingOrders(): Promise<StaffOrder[]> {
  const response = await apiRequest<ApiResponse<StaffOrder[]>>(
    "/api/v1/restaurant/orders/pending",
    {
      method: "GET",
    },
  );

  return response.data;
}

/**
 * Get all ready orders for the authenticated restaurant.
 */
export async function getReadyOrders(): Promise<StaffOrder[]> {
  const response = await apiRequest<ApiResponse<StaffOrder[]>>(
    "/api/v1/restaurant/orders/ready",
    {
      method: "GET",
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to fetch ready orders.");
  }

  return response.data;
}

/**
 * Get all orders.
 */
export async function getOrders(): Promise<Order[]> {
  // TODO:
  // return api.get("/orders");

  return [];
}

/**
 * Get one order.
 */
export async function getOrderById(orderId: string): Promise<Order | null> {
  // TODO:
  // return api.get(`/orders/${orderId}`);

  return null;
}

/**
 * Create new order.
 */
export async function createOrder(payload: CreateOrderRequest): Promise<void> {
  // TODO:
  // POST /orders
}

/**
 * Update order.
 */
export async function updateOrder(
  orderId: string,
  payload: UpdateOrderRequest,
): Promise<void> {
  // TODO:
  // PATCH /orders/{id}
}

/**
 * Cancel order.
 */
export async function cancelOrder(orderId: string): Promise<void> {
  // TODO:
  // PATCH /orders/{id}/cancel
}

/* -------------------------------------------------------------------------- */
/*                             ORDER ITEM ACTIONS                             */
/* -------------------------------------------------------------------------- */

/*
|--------------------------------------------------------------------------
| Modify Order Items
|--------------------------------------------------------------------------
|
| Laravel endpoint:
| PATCH /api/v1/restaurant/orders/{order}/items
|
| Supports add, update and remove operations.
|
*/

export type ModifyOrderItemsPayload =
  | {
      action: "add";
      menu_item_id: number;
      quantity: number;
      modifiers: number[];
      notes?: string | null;
    }
  | {
      action: "update";
      order_item_id: number;
      quantity: number;
      modifiers: number[];
      notes?: string | null;
    }
  | {
      action: "remove";
      order_item_id: number;
    };

export async function modifyOrderItems(
  orderId: string,
  payload: ModifyOrderItemsPayload,
): Promise<StaffOrder> {
  const response = await apiRequest<ApiResponse<StaffOrder>>(
    `/api/v1/restaurant/orders/${encodeURIComponent(orderId)}/items`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to modify order items.");
  }

  return response.data;
}

/**
 * Add item into existing order.
 */
export async function addOrderItem(
  orderId: string,
  itemId: string,
  quantity: number,
): Promise<void> {
  // TODO:
  // POST /orders/{id}/items
}

/**
 * Update order item quantity.
 */
export async function updateOrderItem(
  orderItemId: string,
  quantity: number,
): Promise<void> {
  // TODO:
  // PATCH /order-items/{id}
}

/**
 * Remove item.
 */
export async function removeOrderItem(orderItemId: string): Promise<void> {
  // TODO:
  // DELETE /order-items/{id}
}

/* -------------------------------------------------------------------------- */
/*                               ORDER STATUS                                 */
/* -------------------------------------------------------------------------- */

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  // TODO:
  // PATCH /orders/{id}/status
}

/**
 * Waiter confirms order.
 */
export async function confirmOrder(orderId: string): Promise<void> {
  // TODO
}

/**
 * Send order to kitchen.
 */
export async function sendToKitchen(orderId: string): Promise<void> {
  // TODO
}

/**
 * Kitchen starts preparing.
 */
export async function startPreparing(orderId: string): Promise<void> {
  // TODO
}

/**
 * Kitchen marks ready.
 */
export async function markReady(orderId: string): Promise<void> {
  // TODO
}

/**
 * Waiter marks a ready order as served.
 */
export async function markServed(
  orderId: string,
): Promise<{ id: number; status: number }> {
  const response = await apiRequest<
    ApiResponse<{ id: number; status: number }>
  >(`/api/v1/restaurant/orders/${encodeURIComponent(orderId)}/served`, {
    method: "POST",
  });

  if (!response.success) {
    throw new Error(response.message || "Unable to mark order as served.");
  }

  return response.data;
}

/**
 * Order completed.
 */
export async function completeOrder(orderId: string): Promise<void> {
  // TODO
}

/* -------------------------------------------------------------------------- */
/*                             CUSTOMER ACTIONS                               */
/* -------------------------------------------------------------------------- */

/**
 * Customer requests bill.
 */
export async function requestBill(orderId: string): Promise<void> {
  // TODO:
  // POST /orders/{id}/request-bill
}

/**
 * Customer reorders previous order.
 */
export async function reorder(previousOrderId: string): Promise<void> {
  // TODO
}

/* -------------------------------------------------------------------------- */
/*                               WAITER ACTIONS                               */
/* -------------------------------------------------------------------------- */

/**
 * Approve a pending restaurant order.
 */
export async function approveOrder(orderId: string): Promise<StaffOrder> {
  const response = await apiRequest<ApiResponse<StaffOrder>>(
    `/api/v1/restaurant/orders/${encodeURIComponent(orderId)}/approve`,
    {
      method: "POST",
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to approve order.");
  }

  return response.data;
}

/**
 * Reject a pending restaurant order.
 */
export async function rejectOrder(
  orderId: string,
): Promise<{ id: number; status: number }> {
  const response = await apiRequest<
    ApiResponse<{ id: number; status: number }>
  >(`/api/v1/restaurant/orders/${encodeURIComponent(orderId)}/reject`, {
    method: "POST",
  });

  if (!response.success) {
    throw new Error(response.message || "Unable to reject order.");
  }

  return response.data;
}

/**
 * Assign waiter.
 */
export async function assignWaiter(
  orderId: string,
  waiterId: string,
): Promise<void> {
  // TODO
}

/* -------------------------------------------------------------------------- */
/*                               FILTERS                                      */
/* -------------------------------------------------------------------------- */

export async function getOrdersByStatus(status: OrderStatus): Promise<Order[]> {
  // TODO

  return [];
}

export async function getOrdersByTable(tableId: string): Promise<Order[]> {
  // TODO

  return [];
}

export async function getOrdersByCustomer(
  customerId: string,
): Promise<Order[]> {
  // TODO

  return [];
}
