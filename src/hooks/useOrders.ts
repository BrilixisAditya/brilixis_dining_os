import { useCallback, useEffect, useMemo, useState } from "react";

import { TableOrder } from "../types/types";
import { StaffOrder } from "../types/staff_order.types";
import { mapStaffOrder } from "../adapters/staff-order.adapter";

import {
  getPendingOrders,
  approveOrder,
  rejectOrder,
  modifyOrderItems,
  type ModifyOrderItemsPayload,
} from "../services/order.service";
import { getApiErrorMessage } from "../services/api/client";

const useOrders = () => {
  // Existing legacy UI state — preserve for now.
  const [orders, setOrders] = useState<TableOrder[]>([]);

  // Backend pending orders.
  const [pendingOrders, setPendingOrders] = useState<StaffOrder[]>([]);

  // Convert backend orders into the format used by the waiter UI.
  const waiterOrders = useMemo(
    () => pendingOrders.map(mapStaffOrder),
    [pendingOrders],
  );

  const [isLoadingPendingOrders, setIsLoadingPendingOrders] = useState(false);

  const [pendingOrdersError, setPendingOrdersError] = useState<string | null>(
    null,
  );

  const [processingOrderId, setProcessingOrderId] = useState<string | null>(
    null,
  );

  const [orderActionError, setOrderActionError] = useState<string | null>(null);

  // Fetch initial pending orders or recover the queue.
  const refreshPendingOrders = useCallback(async () => {
    setIsLoadingPendingOrders(true);
    setPendingOrdersError(null);

    try {
      const response = await getPendingOrders();
      setPendingOrders(response);
    } catch (error: unknown) {
      setPendingOrdersError(
        getApiErrorMessage(error, "Unable to fetch pending orders."),
      );
    } finally {
      setIsLoadingPendingOrders(false);
    }
  }, []);

  // Add a new pending order or replace an existing one.
  const upsertPendingOrder = useCallback((incomingOrder: StaffOrder) => {
    setPendingOrders((currentOrders) => {
      const incomingId = String(incomingOrder.id);

      const existingIndex = currentOrders.findIndex(
        (order) => String(order.id) === incomingId,
      );

      if (existingIndex === -1) {
        return [...currentOrders, incomingOrder];
      }

      return currentOrders.map((order) =>
        String(order.id) === incomingId ? incomingOrder : order,
      );
    });
  }, []);

  /*
|--------------------------------------------------------------------------
| Modify pending order items
|--------------------------------------------------------------------------
|
| Calls Laravel's unified add/update/remove endpoint.
| Replaces the local order with the complete API response.
|
*/

  const modifyPendingOrderItems = useCallback(
    async (
      orderId: string,
      payload: ModifyOrderItemsPayload,
    ): Promise<StaffOrder> => {
      const modifiedOrder = await modifyOrderItems(orderId, payload);

      // Replace the existing pending order with the backend response.
      upsertPendingOrder(modifiedOrder);

      return modifiedOrder;
    },
    [upsertPendingOrder],
  );

  // Remove an order from the pending queue.
  const removePendingOrder = useCallback((orderId: string | number) => {
    const targetId = String(orderId);

    setPendingOrders((currentOrders) =>
      currentOrders.filter((order) => String(order.id) !== targetId),
    );
  }, []);

  // Approve a pending order.
  const approvePendingOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      setProcessingOrderId(orderId);
      setOrderActionError(null);

      try {
        await approveOrder(orderId);

        // Update this waiter's UI immediately after API success.
        removePendingOrder(orderId);

        return true;
      } catch (error: unknown) {
        setOrderActionError(
          getApiErrorMessage(error, "Unable to approve this order."),
        );

        return false;
      } finally {
        setProcessingOrderId(null);
      }
    },
    [removePendingOrder],
  );

  // Reject a pending order.
  const rejectPendingOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      setProcessingOrderId(orderId);
      setOrderActionError(null);

      try {
        await rejectOrder(orderId);

        // Update this waiter's UI immediately after API success.
        removePendingOrder(orderId);

        return true;
      } catch (error: unknown) {
        setOrderActionError(
          getApiErrorMessage(error, "Unable to reject this order."),
        );

        return false;
      } finally {
        setProcessingOrderId(null);
      }
    },
    [removePendingOrder],
  );

  // Fetch pending orders when the hook mounts.
  useEffect(() => {
    void refreshPendingOrders();
  }, [refreshPendingOrders]);

  // Existing placeholders — we'll implement these later.
  function createOrder() {}
  function updateOrder() {}
  function cancelOrder() {}
  function sendToKitchen() {}
  function markPreparing() {}
  function markReady() {}
  function markServed() {}
  function completeOrder() {}

  return {
    orders,
    createOrder,
    updateOrder,
    cancelOrder,
    sendToKitchen,
    markPreparing,
    markReady,
    markServed,
    completeOrder,

    // Backend data and fetch controls.
    pendingOrders,
    waiterOrders,
    isLoadingPendingOrders,
    pendingOrdersError,
    refreshPendingOrders,

    // Real-time state operations.
    upsertPendingOrder,
    removePendingOrder,

    // Approval and rejection.
    approvePendingOrder,
    rejectPendingOrder,
    processingOrderId,
    orderActionError,

    // modification/deletion/addition of order items before approval/rejection
    modifyPendingOrderItems,
  };
};

export default useOrders;
