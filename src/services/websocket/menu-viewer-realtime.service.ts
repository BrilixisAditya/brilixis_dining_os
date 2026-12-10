import { getMenuViewerEcho, disconnectMenuViewerEcho } from "./echo";

interface MenuViewerCredentials {
  qrToken: string;
  restaurantId: string;
  diningSessionId: string;
}

interface GroupOrderAvailableEvent {
  restaurant_id: number | string;
  dining_session_id: number | string;
}

/**
 * Subscribe an anonymous menu viewer to group-order
 * availability notifications for their dining session.
 *
 * This channel does not expose order details.
 */
export function subscribeToMenuViewerDiningSession(
  credentials: MenuViewerCredentials,
  onGroupOrderAvailable: () => void,
  onSubscribed?: () => void,
  onSubscriptionError?: (error: unknown) => void,
): () => void {
  const echo = getMenuViewerEcho(credentials.qrToken);

  const channelName = `dining-session-menu.${credentials.diningSessionId}`;

  let isActive = true;

  const handleGroupOrderAvailable = (event: GroupOrderAvailableEvent) => {
    if (!isActive) return;

    // Ignore events from another restaurant or session.
    if (
      Number(event.restaurant_id) !== Number(credentials.restaurantId) ||
      Number(event.dining_session_id) !== Number(credentials.diningSessionId)
    ) {
      return;
    }

    onGroupOrderAvailable();
  };

  const channel = echo.private(channelName);

  channel.listen(".group-order.available", handleGroupOrderAvailable);

  // Runs only after the private channel subscription succeeds.
  channel.subscribed(() => {
    if (!isActive) return;

    onSubscribed?.();
  });

  channel.error((error: unknown) => {
    if (!isActive) return;

    onSubscriptionError?.(error);
  });

  return () => {
    isActive = false;

    channel.stopListening(".group-order.available");

    // echo.leave(channelName);

    disconnectMenuViewerEcho();
  };
}
