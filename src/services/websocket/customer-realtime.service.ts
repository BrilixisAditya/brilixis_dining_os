import { getCustomerEcho } from "./echo";

interface CustomerRealtimeCredentials {
  restaurantId: string;
  diningSessionId: string;
  accessToken: string;
}

interface CustomerOrderBroadcast {
  restaurant_id: number | string;
  dining_session_id: number | string;
}

export interface CustomerSessionSettledBroadcast {
  restaurant_id: number | string;
  dining_session_id: number | string;
  completed_order_ids: number[];
  order_status: number;
  order_status_name: string;
  payment_status: "paid";
  payment_method: "cash";
  amount: string;
  paid_at: string;
  session_status: number;
  message: string;
}

/**
 * Subscribe to order and settlement events for one
 * authenticated dining session.
 */
export function subscribeToCustomerDiningSession(
  credentials: CustomerRealtimeCredentials,
  onOrderChanged: () => void,
  onSessionSettled?: (event: CustomerSessionSettledBroadcast) => void,
): () => void {
  const echo = getCustomerEcho(credentials.accessToken);

  const channelName = `dining-session.${credentials.diningSessionId}`;

  let isActive = true;

  /**
   * Validate restaurant and dining-session identity.
   */
  const matchesCurrentSession = (event: CustomerOrderBroadcast): boolean => {
    return (
      Number(event.restaurant_id) === Number(credentials.restaurantId) &&
      Number(event.dining_session_id) === Number(credentials.diningSessionId)
    );
  };

  /**
   * Handle normal order updates.
   */
  const handleOrderChanged = (event: CustomerOrderBroadcast) => {
    if (!isActive || !matchesCurrentSession(event)) {
      return;
    }

    onOrderChanged();
  };

  /**
   * Handle completed cash settlement.
   */
  const handleSessionSettled = (event: CustomerSessionSettledBroadcast) => {
    if (!isActive || !matchesCurrentSession(event)) {
      return;
    }

    onSessionSettled?.(event);
  };

  const channel = echo.private(channelName);

  channel.listen(".order.created", handleOrderChanged);

  channel.listen(".group-order.updated", handleOrderChanged);

  channel.listen(".dining-session.settled", handleSessionSettled);

  return () => {
    isActive = false;

    channel.stopListening(".order.created");
    channel.stopListening(".group-order.updated");
    channel.stopListening(".dining-session.settled");

    echo.leave(channelName);
  };
}
