import { apiRequest } from "@/src/services/api/client";

import type { ApiResponse, StaffOrder } from "@/src/types/staff_order.types";

interface KitchenOrderActionResponse {
  id: number;
  status: number;
}

/**
 * GET /api/v1/restaurant/kitchen/orders
 */
export async function getKitchenOrders(
  signal?: AbortSignal,
): Promise<StaffOrder[]> {
  const response = await apiRequest<ApiResponse<StaffOrder[]>>(
    "/api/v1/restaurant/kitchen/orders",
    {
      method: "GET",
      signal,
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to fetch kitchen orders.");
  }

  return response.data;
}

/**
 * POST /api/v1/restaurant/kitchen/orders/{order}/start
 */
export async function startKitchenOrder(
  orderId: string | number,
): Promise<KitchenOrderActionResponse> {
  const response = await apiRequest<ApiResponse<KitchenOrderActionResponse>>(
    `/api/v1/restaurant/kitchen/orders/${encodeURIComponent(String(orderId))}/start`,
    {
      method: "POST",
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to start order preparation.");
  }

  return response.data;
}

/**
 * POST /api/v1/restaurant/kitchen/orders/{order}/ready
 */
export async function markKitchenOrderReady(
  orderId: string | number,
): Promise<KitchenOrderActionResponse> {
  const response = await apiRequest<ApiResponse<KitchenOrderActionResponse>>(
    `/api/v1/restaurant/kitchen/orders/${encodeURIComponent(String(orderId))}/ready`,
    {
      method: "POST",
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to mark order as ready.");
  }

  return response.data;
}
