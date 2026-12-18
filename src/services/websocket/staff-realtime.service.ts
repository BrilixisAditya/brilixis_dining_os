import { getAuthToken } from "@/src/services/api/client";
import { getStaffEcho } from "./echo";

interface StaffOrderBroadcast {
  restaurant_id: number | string;
  id?: number | string;
  order_id?: number | string;
  status?: number | string;
}

const STAFF_ORDER_EVENTS = [
  ".order.created",
  ".group-order.updated",
  ".order.approved",
  ".order.preparing",
  ".order.ready",
  ".order.served",
] as const;

export type StaffOrderEventName = (typeof STAFF_ORDER_EVENTS)[number];

type OrderChangedCallback = (
  eventName: StaffOrderEventName,
  event: StaffOrderBroadcast,
) => void;

export function subscribeToStaffRestaurant(
  restaurantId: string | number,
  onOrderChanged: OrderChangedCallback,
): () => void {
  const accessToken = getAuthToken();

  if (!accessToken) {
    return () => {};
  }

  const echo = getStaffEcho(accessToken);

  const channelName = `restaurant.${restaurantId}`;

  let isActive = true;

  const channel = echo.private(channelName);

  const handlers = new Map<
    StaffOrderEventName,
    (event: StaffOrderBroadcast) => void
  >();

  STAFF_ORDER_EVENTS.forEach((eventName) => {
    const handler = (event: StaffOrderBroadcast) => {
      if (!isActive) {
        return;
      }

      if (Number(event.restaurant_id) !== Number(restaurantId)) {
        return;
      }

      // Forward the actual event name and payload.
      onOrderChanged(eventName, event);
    };

    handlers.set(eventName, handler);

    channel.listen(eventName, handler);
  });

  return () => {
    isActive = false;

    STAFF_ORDER_EVENTS.forEach((eventName) => {
      channel.stopListening(eventName);
    });

    echo.leave(channelName);
  };
}
