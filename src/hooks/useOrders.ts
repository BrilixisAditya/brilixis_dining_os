import { useCallback, useEffect, useMemo, useState } from "react";

import { TableOrder } from "../types/types";
import { StaffOrder } from "../types/staff_order.types";
import { mapStaffOrder } from "../adapters/staff-order.adapter";

import {
  getPendingOrders,
  approveOrder,
  rejectOrder,
} from "../services/order.service";
import { getApiErrorMessage } from "../services/api/client";

const useOrders = () => {
  // Existing legacy UI state — preserve for now.
  const [orders, setOrders] = useState<TableOrder[]>([]);

  // Backend pending orders.
  const [pendingOrders, setPendingOrders] = useState<StaffOrder[]>([]);

  const waiterOrders = useMemo(
    () => pendingOrders.map(mapStaffOrder),
    [pendingOrders],
  );

  const [isLoadingPendingOrders, setIsLoadingPendingOrders] = useState(false);

  const [pendingOrdersError, setPendingOrdersError] = useState<string | null>(
    null,
  );

  // Tracks which order is currently being approved or rejected.
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(
    null,
  );

  // Stores errors from approve/reject operations.
  const [orderActionError, setOrderActionError] = useState<string | null>(null);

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

  const approvePendingOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      setProcessingOrderId(orderId);
      setOrderActionError(null);

      try {
        await approveOrder(orderId);

        // Remove the approved order from the pending queue.
        setPendingOrders((currentOrders) =>
          currentOrders.filter((order) => String(order.id) !== orderId),
        );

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
    [],
  );

  const rejectPendingOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      setProcessingOrderId(orderId);
      setOrderActionError(null);

      try {
        await rejectOrder(orderId);

        // Remove the rejected order from the pending queue.
        setPendingOrders((currentOrders) =>
          currentOrders.filter((order) => String(order.id) !== orderId),
        );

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
    [],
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

    // New backend data and fetch controls.
    pendingOrders,
    waiterOrders,
    isLoadingPendingOrders,
    pendingOrdersError,
    refreshPendingOrders,

    // Approval and rejection.
    approvePendingOrder,
    rejectPendingOrder,
    processingOrderId,
    orderActionError,
  };
};

export default useOrders;
