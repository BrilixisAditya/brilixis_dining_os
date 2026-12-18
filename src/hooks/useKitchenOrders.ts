import { useCallback, useEffect, useRef, useState } from "react";

import type { StaffOrder } from "@/src/types/staff_order.types";

import {
  getKitchenOrders,
  startKitchenOrder,
  markKitchenOrderReady,
} from "@/src/services/kitchen.service";

import { getApiErrorMessage } from "@/src/services/api/client";

import { subscribeToStaffRestaurant } from "@/src/services/websocket/staff-realtime.service";

interface UseKitchenOrdersReturn {
  orders: StaffOrder[];

  isLoading: boolean;
  error: string | null;

  refreshKitchenOrders: () => Promise<void>;

  startPreparing: (orderId: string) => Promise<boolean>;
  markReady: (orderId: string) => Promise<boolean>;

  processingOrderId: string | null;
  actionError: string | null;
}

export default function useKitchenOrders(
  restaurantId: string | number | null,
): UseKitchenOrdersReturn {
  const [orders, setOrders] = useState<StaffOrder[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [processingOrderId, setProcessingOrderId] = useState<string | null>(
    null,
  );

  const [actionError, setActionError] = useState<string | null>(null);

  // Request tracking prevents outdated responses from replacing current data.
  const latestRequestId = useRef(0);
  const activeRequestRef = useRef<AbortController | null>(null);

  const refreshKitchenOrders = useCallback(async () => {
    if (restaurantId === null || restaurantId === "") {
      latestRequestId.current += 1;

      activeRequestRef.current?.abort();
      activeRequestRef.current = null;

      setOrders([]);
      setIsLoading(false);
      setError(null);

      return;
    }

    activeRequestRef.current?.abort();

    const controller = new AbortController();
    activeRequestRef.current = controller;

    const requestId = ++latestRequestId.current;

    setIsLoading(true);
    setError(null);

    try {
      const fetchedOrders = await getKitchenOrders(controller.signal);

      if (requestId !== latestRequestId.current || controller.signal.aborted) {
        return;
      }

      setOrders(fetchedOrders);
    } catch (error: unknown) {
      if (requestId !== latestRequestId.current || controller.signal.aborted) {
        return;
      }

      const message = getApiErrorMessage(
        error,
        "Unable to fetch kitchen orders.",
      );

      setError(message);

      console.error("Failed to fetch kitchen orders:", error);
    } finally {
      if (requestId === latestRequestId.current) {
        activeRequestRef.current = null;
        setIsLoading(false);
      }
    }
  }, [restaurantId]);

  // Initial fetch and cleanup.
  useEffect(() => {
    void refreshKitchenOrders();

    return () => {
      latestRequestId.current += 1;

      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
    };
  }, [refreshKitchenOrders]);

  // Subscribe to the existing restaurant staff channel.
  useEffect(() => {
    if (restaurantId === null || restaurantId === "") {
      return;
    }

    const unsubscribe = subscribeToStaffRestaurant(restaurantId, () => {
      // Refetch the authoritative kitchen queue after a staff order event.
      void refreshKitchenOrders();
    });

    return unsubscribe;
  }, [restaurantId, refreshKitchenOrders]);

  // Shared status mutation handler.
  const updateKitchenOrder = useCallback(
    async (orderId: string, action: "start" | "ready"): Promise<boolean> => {
      setProcessingOrderId(orderId);
      setActionError(null);

      try {
        const response =
          action === "start"
            ? await startKitchenOrder(orderId)
            : await markKitchenOrderReady(orderId);

        // Update the existing ticket locally using the server-confirmed status.
        setOrders((currentOrders) =>
          currentOrders.map((order) =>
            String(order.id) === orderId
              ? { ...order, status: response.status }
              : order,
          ),
        );

        return true;
      } catch (error: unknown) {
        const message = getApiErrorMessage(
          error,
          action === "start"
            ? "Unable to start order preparation."
            : "Unable to mark order as ready.",
        );

        setActionError(message);

        console.error("Kitchen order action failed:", error);

        return false;
      } finally {
        setProcessingOrderId(null);
      }
    },
    [],
  );

  const startPreparing = useCallback(
    (orderId: string) => updateKitchenOrder(orderId, "start"),
    [updateKitchenOrder],
  );

  const markReady = useCallback(
    (orderId: string) => updateKitchenOrder(orderId, "ready"),
    [updateKitchenOrder],
  );

  return {
    orders,

    isLoading,
    error,

    refreshKitchenOrders,

    startPreparing,
    markReady,

    processingOrderId,
    actionError,
  };
}
