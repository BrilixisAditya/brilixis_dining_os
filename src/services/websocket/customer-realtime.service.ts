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

/**
 * Subscribe to order events for one authenticated dining session.
 *
 * The WebSocket event only tells us that something changed.
 * The REST API remains the source of truth for order details.
 */
export function subscribeToCustomerDiningSession(
  credentials: CustomerRealtimeCredentials,
  onOrderChanged: () => void,
): () => void {
  const echo = getCustomerEcho(credentials.accessToken);

  const channelName = `dining-session.${credentials.diningSessionId}`;

  let isActive = true;

  /**
   * Validate the event's restaurant and dining-session identity.
   */
  const handleOrderChanged = (event: CustomerOrderBroadcast) => {
    if (!isActive) return;

    if (
      Number(event.restaurant_id) !== Number(credentials.restaurantId) ||
      Number(event.dining_session_id) !== Number(credentials.diningSessionId)
    ) {
      return;
    }

    // Fetch the latest authoritative order through Laravel REST API.
    onOrderChanged();
  };

  /**
   * Subscribe to the customer's private dining-session channel.
   */
  const channel = echo.private(channelName);

  // Laravel OrderCreated::broadcastAs()
  channel.listen(".order.created", handleOrderChanged);

  // Laravel GroupOrderUpdated::broadcastAs()
  channel.listen(".group-order.updated", handleOrderChanged);

  /**
   * Return cleanup function for React useEffect.
   */
  return () => {
    isActive = false;

    channel.stopListening(".order.created");
    channel.stopListening(".group-order.updated");

    echo.leave(channelName);
  };
}
