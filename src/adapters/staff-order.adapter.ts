import { StaffOrder } from "../types/staff_order.types";
import { WaiterOrder, WaiterOrderStatus } from "../types/waiter_order.types";

const ORDER_STATUS_MAP: Record<number, WaiterOrderStatus> = {
  1: "pending_approval",
  2: "approved",
  3: "preparing",
  4: "ready",
  5: "served",
  6: "completed",
  7: "cancelled",
};

function toNumber(value: string | number): number {
  const result = Number(value);

  if (!Number.isFinite(result)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  return result;
}

export function mapStaffOrder(order: StaffOrder): WaiterOrder {
  const status = ORDER_STATUS_MAP[order.status];

  if (!status) {
    throw new Error(`Unsupported order status: ${order.status}`);
  }

  return {
    id: String(order.id),

    status,

    tableId: order.table
      ? String(order.table.id)
      : order.table_id !== null
        ? String(order.table_id)
        : null,

    tableCode: order.table?.table_code ?? null,

    tableName: order.table?.table_name ?? null,

    diningSessionId:
      order.dining_session_id !== null ? String(order.dining_session_id) : null,

    customerId: order.customer_id !== null ? String(order.customer_id) : null,

    notes: order.notes,

    items: order.items.map((item) => ({
      id: String(item.id),

      menuItemId: String(item.menu_item_id),

      name: item.item_name_snapshot,

      unitPrice: toNumber(item.unit_price),

      quantity: toNumber(item.quantity),

      subtotal: toNumber(item.subtotal_amount),

      modifiers: item.modifiers.map((modifier) => ({
        // Order-item modifier snapshot ID.
        id: String(modifier.id),

        // Actual database modifier ID.
        modifierId: String(modifier.modifier_id),

        name: modifier.modifier_name,

        price: toNumber(modifier.modifier_price),
      })),
    })),

    subtotal: toNumber(order.subtotal_amount),

    tax: toNumber(order.tax_amount),

    discount: toNumber(order.discount_amount),

    total: toNumber(order.total_amount),

    placedAt: order.placed_at,
  };
}
