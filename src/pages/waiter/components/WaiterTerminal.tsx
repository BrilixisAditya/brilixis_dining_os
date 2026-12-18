import React, { useEffect, useMemo, useState } from "react";

import { CheckCircle, LogOut, Pencil, Plus, Trash2 } from "lucide-react";

import { useNavigate } from "react-router-dom";

import useOrders from "@/src/hooks/useOrders";
import { useAuth } from "@/src/context/AuthContext";

import { subscribeToStaffRestaurant } from "@/src/services/websocket/staff-realtime.service";

import OrderItemEditorModal, {
  type AddOrderItemPayload,
  type UpdateOrderItemPayload,
} from "./OrderItemEditorModal";

import AddOrderItemRegistry from "./AddOrderItemRegistry";
import type { RestaurantMenuItem } from "../../../types/types";

/*
|--------------------------------------------------------------------------
| Shared types
|--------------------------------------------------------------------------
|
| Derive these types from useOrders instead of maintaining duplicate
| interfaces for the waiter UI.
|
*/

type UseOrdersReturn = ReturnType<typeof useOrders>;

type WaiterOrder = UseOrdersReturn["waiterOrders"][number];

type WaiterOrderItem = WaiterOrder["items"][number];

type ReadyWaiterOrder = UseOrdersReturn["readyWaiterOrders"][number];

/*
|--------------------------------------------------------------------------
| 1. Waiter Requests Panel
|--------------------------------------------------------------------------
|
| Waiter request integration belongs to the waiter_requests module.
| Keeping this component separate allows us to implement that module
| later without making WaiterTerminal harder to maintain.
|
*/

const WaiterRequestsPanel: React.FC = () => {
  return (
    <div className="card-surface p-6" id="waiter-pagers-panel">
      <div className="flex items-center gap-2 mb-4">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />

          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
        </span>

        <h3 className="text-sm font-display font-black text-[#2D2D2D]">
          Live Beacons Checklist
        </h3>
      </div>

      {/* Waiter-call API integration is pending. */}
      <div className="text-center py-8 bg-[#FFFDF8] rounded-2xl border border-dashed border-[#ECE7E1] p-4 text-[#6B7280] text-[11px] font-mono">
        No active waiter requests currently.
      </div>
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| 2. Pending Orders Panel
|--------------------------------------------------------------------------
|
| Responsible for:
| - Loading state
| - API errors
| - Empty state
| - Rendering pending order tiles
| - Selecting an order
|
*/

interface PendingOrdersPanelProps {
  waiterOrders: UseOrdersReturn["waiterOrders"];

  isLoadingPendingOrders: UseOrdersReturn["isLoadingPendingOrders"];

  pendingOrdersError: UseOrdersReturn["pendingOrdersError"];

  selectedOrderId: WaiterOrder["id"] | null;

  onSelectOrder: (orderId: WaiterOrder["id"]) => void;

  onRetry: UseOrdersReturn["refreshPendingOrders"];
}

const PendingOrdersPanel: React.FC<PendingOrdersPanelProps> = ({
  waiterOrders,
  isLoadingPendingOrders,
  pendingOrdersError,
  selectedOrderId,
  onSelectOrder,
  onRetry,
}) => {
  return (
    <div className="card-surface p-6" id="tables-status-panel">
      {/* Panel Header */}
      <div className="mb-4">
        <h3 className="text-sm font-display font-black text-[#2D2D2D]">
          Incoming Orders Queue
        </h3>

        <p className="text-[10px] text-[#6B7280] mt-0.5 font-mono">
          ORDERS WAITING FOR APPROVAL • SELECT AN ORDER TO VIEW DETAILS
        </p>
      </div>

      {/* Orders Grid */}
      <div
        className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5"
        id="waiter-order-tiles"
      >
        {/* Loading */}
        {isLoadingPendingOrders && (
          <div className="col-span-full text-center py-8 text-xs text-[#6B7280]">
            Loading incoming orders...
          </div>
        )}

        {/* Error */}
        {!isLoadingPendingOrders && pendingOrdersError && (
          <div className="col-span-full text-center py-8">
            <p className="text-xs text-rose-600 mb-3">{pendingOrdersError}</p>

            <button
              type="button"
              onClick={() => void onRetry()}
              className="btn-outline px-4 py-2 text-xs"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty */}
        {!isLoadingPendingOrders &&
          !pendingOrdersError &&
          waiterOrders.length === 0 && (
            <div className="col-span-full text-center py-8 bg-[#FFFDF8] rounded-2xl border border-dashed border-[#ECE7E1]">
              <span className="text-2xl">🍽️</span>

              <p className="text-xs text-[#6B7280] mt-2">
                No pending orders currently.
              </p>
            </div>
          )}

        {/* Backend Orders */}
        {!isLoadingPendingOrders &&
          !pendingOrdersError &&
          waiterOrders.map((order) => {
            const isSelected = order.id === String(selectedOrderId);
            console.log(order);

            const tableLabel =
              order.tableName || order.tableCode || "Counter Order";

            return (
              <button
                type="button"
                key={order.id}
                onClick={() => onSelectOrder(order.id)}
                className={`min-h-24 rounded-2xl flex flex-col justify-center items-center relative transition-all duration-300 shadow-brilixis-sm cursor-pointer border ${
                  isSelected
                    ? "ring-2 ring-[#E76F51] border-transparent bg-white"
                    : "border-amber-300 bg-amber-50/20"
                }`}
                id={`waiter-order-tile-${order.id}`}
              >
                <span className="text-[10px] font-mono font-bold text-[#2D2D2D] text-center px-1">
                  {tableLabel}
                </span>

                <span className="w-2 h-2 rounded-full mt-2 bg-amber-500 animate-pulse" />

                <span className="text-[8px] text-[#6B7280] mt-1 font-mono">
                  #{order.id.slice(-5)}
                </span>

                <span className="text-[9px] text-[#6B7280] mt-1">
                  {order.items.length}{" "}
                  {order.items.length === 1 ? "item" : "items"}
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| Ready Orders Panel
|--------------------------------------------------------------------------
|
| Displays orders that the kitchen has marked READY.
| Selecting an order opens its details in the right panel.
|
*/

interface ReadyOrdersPanelProps {
  readyOrders: UseOrdersReturn["readyWaiterOrders"];

  isLoadingReadyOrders: UseOrdersReturn["isLoadingReadyOrders"];

  readyOrdersError: UseOrdersReturn["readyOrdersError"];

  selectedOrderId: ReadyWaiterOrder["id"] | null;

  onSelectOrder: (orderId: ReadyWaiterOrder["id"]) => void;

  onRetry: UseOrdersReturn["refreshReadyOrders"];
}

const ReadyOrdersPanel: React.FC<ReadyOrdersPanelProps> = ({
  readyOrders,
  isLoadingReadyOrders,
  readyOrdersError,
  selectedOrderId,
  onSelectOrder,
  onRetry,
}) => {
  // console.log("READY PANEL SELECTED ID:", selectedOrderId);

  // console.table(
  //   readyOrders.map((order) => ({
  //     id: order.id,
  //     table: order.tableName,
  //     selected: String(order.id) === String(selectedOrderId),
  //   })),
  // );

  return (
    <div className="card-surface p-6" id="ready-orders-panel">
      <div className="mb-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-display font-black text-[#2D2D2D]">
            Ready to Serve
          </h3>

          <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
            {readyOrders.length} READY
          </span>
        </div>

        <p className="text-[10px] text-[#6B7280] mt-1 font-mono">
          ORDERS COMPLETED BY KITCHEN • WAITING FOR SERVICE
        </p>
      </div>

      <div
        className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5"
        id="waiter-ready-order-tiles"
      >
        {/* Loading */}
        {isLoadingReadyOrders && (
          <div className="col-span-full text-center py-8 text-xs text-[#6B7280]">
            Loading ready orders...
          </div>
        )}

        {/* Error */}
        {!isLoadingReadyOrders && readyOrdersError && (
          <div className="col-span-full text-center py-8">
            <p className="text-xs text-rose-600 mb-3">{readyOrdersError}</p>

            <button
              type="button"
              onClick={() => void onRetry()}
              className="btn-outline px-4 py-2 text-xs"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty */}
        {!isLoadingReadyOrders &&
          !readyOrdersError &&
          readyOrders.length === 0 && (
            <div className="col-span-full text-center py-8 bg-[#FFFDF8] rounded-2xl border border-dashed border-[#ECE7E1]">
              <span className="text-2xl">🍽️</span>

              <p className="text-xs text-[#6B7280] mt-2">
                No orders waiting to be served.
              </p>
            </div>
          )}

        {/* Ready order tiles */}
        {!isLoadingReadyOrders &&
          !readyOrdersError &&
          readyOrders.map((order) => {
            const isSelected =
              selectedOrderId !== null &&
              String(order.id) === String(selectedOrderId);
            console.error(order.id, selectedOrderId, isSelected);

            const tableLabel =
              order.tableName || order.tableCode || "Counter Order";

            return (
              <button
                type="button"
                key={order.id}
                onClick={() => onSelectOrder(String(order.id))}
                className={`min-h-24 rounded-2xl flex flex-col justify-center items-center relative transition-all duration-300 shadow-brilixis-sm cursor-pointer border ${
                  isSelected
                    ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50"
                    : "border-[#ECE7E1] bg-white hover:border-emerald-300"
                }`}
                id={`waiter-ready-order-tile-${order.id}`}
              >
                <span className="text-[10px] font-mono font-bold text-[#2D2D2D] text-center px-1">
                  {tableLabel}
                </span>

                <span className="w-2 h-2 rounded-full mt-2 bg-emerald-500 animate-pulse" />

                <span className="text-[8px] text-[#6B7280] mt-1 font-mono">
                  #{order.id.slice(-5)}
                </span>

                <span className="text-[9px] text-[#6B7280] mt-1">
                  {order.items.length}{" "}
                  {order.items.length === 1 ? "item" : "items"}
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| 3. Order Item Row
|--------------------------------------------------------------------------
|
| Responsible for displaying one order item and its selected modifiers.
|
| The upcoming Edit and Remove controls will be added here.
|
*/

interface OrderItemRowProps {
  item: WaiterOrderItem;
  onEdit: (item: WaiterOrderItem) => void;
  onRemove: (item: WaiterOrderItem) => void;
  isBusy: boolean;
  canRemove: boolean;
}

const OrderItemRow: React.FC<OrderItemRowProps> = ({
  item,
  onEdit,
  onRemove,
  isBusy,
  canRemove,
}) => {
  return (
    <div
      className="p-4 bg-[#FFFDF8] border border-[#ECE7E1] rounded-2xl transition-colors hover:border-[#D8D0C8]"
      id={`waiter-order-item-${item.id}`}
    >
      <div className="flex justify-between items-start gap-3">
        {/* Item information */}
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-display font-black text-[#2D2D2D]">
            {item.name}
          </h4>

          <p className="text-[10px] text-[#9CA3AF] font-mono mt-1">
            ₹{item.unitPrice.toFixed(2)} × {item.quantity}
          </p>

          {/* Selected modifiers */}
          {item.modifiers.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {item.modifiers.map((modifier) => (
                <span
                  key={modifier.id}
                  className="text-[9px] font-mono bg-[#F3EFEA] text-[#6B7280] px-2 py-1 rounded-lg"
                >
                  {modifier.name}
                  {modifier.price !== 0 && (
                    <span className="ml-1 font-bold">
                      ({modifier.price > 0 ? "+" : "-"}₹
                      {Math.abs(modifier.price).toFixed(2)})
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Subtotal */}
        <div className="shrink-0 text-right">
          <span className="font-mono font-bold text-sm text-[#2D2D2D]">
            ₹{item.subtotal.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end items-center gap-2 mt-4 pt-3 border-t border-[#ECE7E1]">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onEdit(item)}
          title="Edit item"
          aria-label={`Edit ${item.name}`}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#ECE7E1] bg-white text-[#6B7280] text-[10px] font-bold uppercase hover:border-[#E76F51] hover:text-[#E76F51] transition-colors disabled:opacity-40"
        >
          <Pencil size={13} />
          Edit
        </button>

        <button
          type="button"
          disabled={isBusy || !canRemove}
          onClick={() => onRemove(item)}
          title={
            canRemove
              ? "Remove item"
              : "An order must contain at least one item"
          }
          aria-label={`Remove ${item.name}`}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-[10px] font-bold uppercase hover:bg-rose-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Trash2 size={13} />
          Delete
        </button>
      </div>
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| 4. Order Items List
|--------------------------------------------------------------------------
|
| Responsible for rendering the selected order's individual items.
|
*/

interface OrderItemsListProps {
  items: WaiterOrder["items"];
  onEditItem: (item: WaiterOrderItem) => void;
  onRemoveItem: (item: WaiterOrderItem) => void;
  isBusy: boolean;
}

const OrderItemsList: React.FC<OrderItemsListProps> = ({
  items,
  onEditItem,
  onRemoveItem,
  isBusy,
}) => {
  return (
    <div
      className="space-y-3 max-h-[340px] overflow-y-auto pr-1 no-scrollbar"
      id="waiter-order-items-list"
    >
      {items.map((item) => (
        <OrderItemRow
          key={item.id}
          item={item}
          onEdit={onEditItem}
          onRemove={onRemoveItem}
          isBusy={isBusy}
          canRemove={items.length > 1}
        />
      ))}
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| 5. Order Details Panel
|--------------------------------------------------------------------------
|
| Responsible for:
| - Selected order information
| - Order items
| - Order instructions
| - Order total
| - Approve and reject actions
|
*/

interface OrderDetailsPanelProps {
  order: WaiterOrder | null;

  isLoadingPendingOrders: UseOrdersReturn["isLoadingPendingOrders"];

  pendingOrdersError: UseOrdersReturn["pendingOrdersError"];

  orderActionError: UseOrdersReturn["orderActionError"];

  processingOrderId: UseOrdersReturn["processingOrderId"];

  approvePendingOrder: UseOrdersReturn["approvePendingOrder"];

  rejectPendingOrder: UseOrdersReturn["rejectPendingOrder"];

  modifyPendingOrderItems: UseOrdersReturn["modifyPendingOrderItems"];
}

const OrderDetailsPanel: React.FC<OrderDetailsPanelProps> = ({
  order,
  isLoadingPendingOrders,
  pendingOrdersError,
  orderActionError,
  processingOrderId,
  approvePendingOrder,
  rejectPendingOrder,
  modifyPendingOrderItems,
}) => {
  const [editingItem, setEditingItem] = useState<WaiterOrderItem | null>(null);
  // Add-item registry and selected menu item.
  const [isAddRegistryOpen, setIsAddRegistryOpen] = useState(false);

  const [addingMenuItem, setAddingMenuItem] =
    useState<RestaurantMenuItem | null>(null);

  const [isRemovingItem, setIsRemovingItem] = useState(false);

  const [itemMutationError, setItemMutationError] = useState<string | null>(
    null,
  );

  // Close the editor when the selected order changes.
  useEffect(() => {
    setEditingItem(null);
    setAddingMenuItem(null);
    setIsAddRegistryOpen(false);
  }, [order?.id]);

  const handleSaveItem = async (
    payload: UpdateOrderItemPayload,
  ): Promise<void> => {
    if (!order) {
      throw new Error("No order is currently selected.");
    }

    await modifyPendingOrderItems(order.id, payload);
  };

  const handleAddItem = async (payload: AddOrderItemPayload): Promise<void> => {
    if (!order) {
      throw new Error("No order is currently selected.");
    }

    await modifyPendingOrderItems(order.id, payload);
  };

  const handleRemoveItem = async (item: WaiterOrderItem) => {
    if (!order || isRemovingItem) {
      return;
    }

    // Never leave a pending order without items.
    if (order.items.length <= 1) {
      setItemMutationError(
        "An order must contain at least one item. Reject the order instead.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to remove "${item.name}" from this order?`,
    );

    if (!confirmed) {
      return;
    }

    const orderItemId = Number(item.id);

    if (!Number.isSafeInteger(orderItemId)) {
      setItemMutationError("Invalid order item identifier.");
      return;
    }

    setIsRemovingItem(true);
    setItemMutationError(null);

    try {
      await modifyPendingOrderItems(order.id, {
        action: "remove",
        order_item_id: orderItemId,
      });
    } catch (error: unknown) {
      setItemMutationError(
        error instanceof Error
          ? error.message
          : "Unable to remove this order item.",
      );
    } finally {
      setIsRemovingItem(false);
    }
  };

  const tableLabel = order?.tableName || order?.tableCode || "Counter Order";

  const handleReject = () => {
    if (!order) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to reject this order?",
    );

    if (confirmed) {
      void rejectPendingOrder(order.id);
    }
  };

  return (
    <div
      className="lg:col-span-7 card-surface p-6 flex flex-col justify-between min-h-[460px]"
      id="waiter-editor-panel"
    >
      <div>
        {/* Header Summary */}
        <div className="flex justify-between items-center gap-4 pb-4 border-b border-[#ECE7E1] mb-4">
          <div>
            <h3 className="text-base font-display font-black text-[#2D2D2D]">
              Order Details — {tableLabel}
            </h3>

            <span className="text-[10px] uppercase font-mono bg-neutral-100 text-[#2D2D2D] px-2 py-0.5 rounded-md inline-block mt-0.5">
              Status:{" "}
              {order ? order.status.replace(/_/g, " ") : "No Pending Order"}
            </span>
          </div>

          {order && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isRemovingItem}
                onClick={() => setIsAddRegistryOpen(true)}
                className="flex items-center gap-1.5 rounded-full bg-[#E76F51] px-4 py-2 text-[10px] font-display font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#D95E46] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={13} />
                Add Item
              </button>

              <div className="text-right font-mono font-extrabold text-[#E76F51] text-sm whitespace-nowrap">
                Subtotal: ₹{order.subtotal.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        {/* Order Content */}
        {isLoadingPendingOrders ? (
          <div className="text-center py-20">
            <p className="text-sm text-[#6B7280]">Loading order details...</p>
          </div>
        ) : pendingOrdersError ? (
          <div className="text-center py-20">
            <p className="text-sm text-rose-600">
              Unable to load order details.
            </p>
          </div>
        ) : !order ? (
          <div className="text-center py-20 flex flex-col items-center justify-center">
            <span className="text-4xl mb-4">🍽️</span>

            <h4 className="text-sm font-display font-bold text-[#2D2D2D]">
              No Pending Orders
            </h4>

            <p className="text-xs text-[#6B7280] max-w-xs mt-1.5">
              New customer orders will appear here when they are submitted.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Order Items */}
            <OrderItemsList
              items={order.items}
              onEditItem={setEditingItem}
              onRemoveItem={handleRemoveItem}
              isBusy={isRemovingItem}
            />

            {itemMutationError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              >
                {itemMutationError}
              </div>
            )}

            {/* Order Instructions */}
            {order.notes && (
              <div className="mt-4 p-3 bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl">
                <p className="text-[9px] uppercase font-mono text-[#6B7280] mb-1">
                  Order Instructions
                </p>

                <p className="text-xs text-[#2D2D2D]">{order.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Order Summary Footer */}
      {order && (
        <div
          className="mt-8 pt-4 border-t border-[#ECE7E1]"
          id="waiter-order-footer"
        >
          {/* Action Error */}
          {orderActionError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
            >
              {orderActionError}
            </div>
          )}

          <div className="flex justify-between items-center gap-4">
            {/* Order Total */}
            <div className="leading-tight">
              <span className="text-[9px] font-mono text-[#6B7280] uppercase block">
                Order Total
              </span>

              <span className="text-base font-mono font-bold text-[#2D2D2D]">
                ₹{order.total.toFixed(2)}
              </span>
            </div>

            {/* Approve / Reject */}
            <div className="flex items-center gap-2">
              {/* Reject */}
              <button
                type="button"
                disabled={processingOrderId !== null || isRemovingItem}
                onClick={handleReject}
                className="px-4 py-2.5 rounded-xl text-[10px] uppercase font-display font-bold border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processingOrderId === order.id ? "Processing..." : "Reject"}
              </button>

              {/* Approve */}
              <button
                type="button"
                disabled={processingOrderId !== null || isRemovingItem}
                onClick={() => {
                  void approvePendingOrder(order.id);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-[10px] uppercase font-display font-bold tracking-wider transition-all cursor-pointer shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:cursor-not-allowed"
                id="approve-to-kitchen-btn"
              >
                <CheckCircle size={13} className="inline mr-1.5" />

                {processingOrderId === order.id
                  ? "Processing..."
                  : "Approve & Send to Kitchen"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Modal */}
      <OrderItemEditorModal
        mode="edit"
        isOpen={Boolean(order && editingItem)}
        item={editingItem}
        orderNotes={order?.notes ?? null}
        onClose={() => setEditingItem(null)}
        onSave={handleSaveItem}
      />

      <AddOrderItemRegistry
        isOpen={isAddRegistryOpen}
        onClose={() => setIsAddRegistryOpen(false)}
        onSelectItem={(item) => {
          setAddingMenuItem(item);
        }}
      />

      <OrderItemEditorModal
        mode="add"
        isOpen={Boolean(order && addingMenuItem)}
        item={addingMenuItem}
        orderNotes={order?.notes ?? null}
        onClose={() => setAddingMenuItem(null)}
        onSave={handleAddItem}
      />
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| Ready Order Details Panel
|--------------------------------------------------------------------------
|
| Displays a kitchen-completed order.
| The waiter can review it and mark it as served.
|
*/

interface ReadyOrderDetailsPanelProps {
  order: ReadyWaiterOrder | null;

  isLoadingReadyOrders: UseOrdersReturn["isLoadingReadyOrders"];

  readyOrdersError: UseOrdersReturn["readyOrdersError"];

  orderActionError: UseOrdersReturn["orderActionError"];

  processingOrderId: UseOrdersReturn["processingOrderId"];

  markServed: UseOrdersReturn["markServed"];
}

const ReadyOrderDetailsPanel: React.FC<ReadyOrderDetailsPanelProps> = ({
  order,
  isLoadingReadyOrders,
  readyOrdersError,
  orderActionError,
  processingOrderId,
  markServed,
}) => {
  const tableLabel = order?.tableName || order?.tableCode || "Counter Order";

  return (
    <div
      className="lg:col-span-7 card-surface p-6 flex flex-col justify-between min-h-[460px]"
      id="ready-order-details-panel"
    >
      <div>
        {/* Header */}
        <div className="flex justify-between items-center gap-4 pb-4 border-b border-[#ECE7E1] mb-4">
          <div>
            <h3 className="text-base font-display font-black text-[#2D2D2D]">
              Ready Order — {tableLabel}
            </h3>

            <span className="text-[10px] uppercase font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md inline-block mt-1">
              Status: READY
            </span>
          </div>

          {order && (
            <div className="text-right font-mono font-extrabold text-emerald-700 text-sm whitespace-nowrap">
              Subtotal: ₹{order.subtotal.toFixed(2)}
            </div>
          )}
        </div>

        {/* Content */}
        {isLoadingReadyOrders ? (
          <div className="text-center py-20">
            <p className="text-sm text-[#6B7280]">Loading ready order...</p>
          </div>
        ) : readyOrdersError ? (
          <div className="text-center py-20">
            <p className="text-sm text-rose-600">
              Unable to load ready orders.
            </p>
          </div>
        ) : !order ? (
          <div className="text-center py-20 flex flex-col items-center justify-center">
            <span className="text-4xl mb-4">🍽️</span>

            <h4 className="text-sm font-display font-bold text-[#2D2D2D]">
              No Ready Order Selected
            </h4>

            <p className="text-xs text-[#6B7280] max-w-xs mt-1.5">
              Select an order from the Ready to Serve queue.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Order Items */}
            <div
              className="space-y-3 max-h-[340px] overflow-y-auto pr-1 no-scrollbar"
              id="ready-order-items-list"
            >
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 bg-[#FFFDF8] border border-[#ECE7E1] rounded-2xl"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-display font-black text-[#2D2D2D]">
                        {item.name}
                      </h4>

                      <p className="text-[10px] text-[#9CA3AF] font-mono mt-1">
                        ₹{item.unitPrice.toFixed(2)} × {item.quantity}
                      </p>

                      {item.modifiers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {item.modifiers.map((modifier) => (
                            <span
                              key={modifier.id}
                              className="text-[9px] font-mono bg-[#F3EFEA] text-[#6B7280] px-2 py-1 rounded-lg"
                            >
                              {modifier.name}
                              {modifier.price !== 0 && (
                                <span className="ml-1 font-bold">
                                  ({modifier.price > 0 ? "+" : "-"}₹
                                  {Math.abs(modifier.price).toFixed(2)})
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="font-mono font-bold text-sm text-[#2D2D2D]">
                        ₹{item.subtotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Instructions */}
            {order.notes && (
              <div className="mt-4 p-3 bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl">
                <p className="text-[9px] uppercase font-mono text-[#6B7280] mb-1">
                  Order Instructions
                </p>

                <p className="text-xs text-[#2D2D2D]">{order.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      {order && (
        <div
          className="mt-8 pt-4 border-t border-[#ECE7E1]"
          id="ready-order-footer"
        >
          {orderActionError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
            >
              {orderActionError}
            </div>
          )}

          <div className="flex justify-between items-center gap-4">
            <div className="leading-tight">
              <span className="text-[9px] font-mono text-[#6B7280] uppercase block">
                Order Total
              </span>

              <span className="text-base font-mono font-bold text-[#2D2D2D]">
                ₹{order.total.toFixed(2)}
              </span>
            </div>

            <button
              type="button"
              disabled={processingOrderId !== null}
              onClick={() => void markServed(order.id)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-[10px] uppercase font-display font-bold tracking-wider transition-all shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:cursor-not-allowed"
              id="mark-order-served-btn"
            >
              <CheckCircle size={13} className="inline mr-1.5" />

              {processingOrderId === order.id
                ? "Processing..."
                : "Mark as Served"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| 6. Main Waiter Terminal
|--------------------------------------------------------------------------
|
| The parent now coordinates the independent sections.
|
*/

export const WaiterTerminal: React.FC = () => {
  // Authenticated restaurant user.
  const { user, logout } = useAuth();

  const restaurantId = user?.restaurantId;

  const WAITER_NAME = user?.fullname ?? "";

  const navigate = useNavigate();

  // Order management and API actions.
  const {
    waiterOrders,

    // API request state.
    isLoadingPendingOrders,
    pendingOrdersError,
    refreshPendingOrders,

    // Order actions.
    approvePendingOrder,
    rejectPendingOrder,
    processingOrderId,
    orderActionError,

    // Real-time state operation.
    removePendingOrder,

    // Order item modifications.
    modifyPendingOrderItems,

    // Ready orders.
    readyWaiterOrders,
    isLoadingReadyOrders,
    readyOrdersError,
    refreshReadyOrders,

    // Serving action.
    markServed,

    // Ready queue realtime state operation.
    removeReadyOrder,
  } = useOrders();

  // Selected backend order.
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [selectedReadyOrderId, setSelectedReadyOrderId] = useState<
    string | null
  >(null);

  // Determines which order queue is currently displayed in the details panel.
  const [selectedQueue, setSelectedQueue] = useState<"pending" | "ready">(
    "pending",
  );

  // Return to login page.
  const handleExit = async () => {
    await logout();
    navigate("/auth/login");
  };

  // Find the currently selected order.
  const selectedWaiterOrder = useMemo(() => {
    if (waiterOrders.length === 0) {
      return null;
    }

    return (
      waiterOrders.find((order) => order.id === selectedOrderId) ??
      waiterOrders[0]
    );
  }, [waiterOrders, selectedOrderId]);

  const selectedReadyOrder = useMemo(() => {
    if (readyWaiterOrders.length === 0) {
      return null;
    }

    const selectedId =
      selectedReadyOrderId === null ? null : String(selectedReadyOrderId);

    return (
      readyWaiterOrders.find((order) => String(order.id) === selectedId) ??
      readyWaiterOrders[0]
    );
  }, [readyWaiterOrders, selectedReadyOrderId]);

  useEffect(() => {
    if (
      selectedQueue === "pending" &&
      waiterOrders.length === 0 &&
      readyWaiterOrders.length > 0
    ) {
      setSelectedQueue("ready");
    } else if (
      selectedQueue === "ready" &&
      readyWaiterOrders.length === 0 &&
      waiterOrders.length > 0
    ) {
      setSelectedQueue("pending");
    }
  }, [selectedQueue, waiterOrders.length, readyWaiterOrders.length]);

  /*
   * ---------------------------------------------------------
   * Staff realtime subscription
   * ---------------------------------------------------------
   *
   * Keep the subscription at the parent level.
   * Child presentation components should not independently
   * subscribe to the same restaurant channel.
   *
   */

  useEffect(() => {
    if (!restaurantId) {
      return;
    }

    const unsubscribe = subscribeToStaffRestaurant(
      restaurantId,
      (eventName, event) => {
        switch (eventName) {
          case ".order.created": {
            void refreshPendingOrders();
            break;
          }

          case ".group-order.updated": {
            // Keep the pending queue synchronized with group-order changes.
            void refreshPendingOrders();
            break;
          }

          case ".order.approved": {
            const orderId = event.id ?? event.order_id;

            if (orderId !== undefined && orderId !== null) {
              removePendingOrder(orderId);
            }

            break;
          }

          case ".order.ready": {
            // Kitchen has completed an order.
            void refreshReadyOrders();
            break;
          }

          case ".order.served": {
            // Another waiter has already served this order.
            const orderId = event.id ?? event.order_id;

            if (orderId !== undefined && orderId !== null) {
              removeReadyOrder(orderId);
            }

            break;
          }

          case ".order.preparing": {
            // No waiter queue action is needed.
            break;
          }
        }
      },
    );

    // Clean up when the component unmounts or restaurant changes.
    return unsubscribe;
  }, [
    restaurantId,
    refreshPendingOrders,
    removePendingOrder,
    refreshReadyOrders,
    removeReadyOrder,
  ]);

  // Fetch ready orders when the waiter terminal opens.
  useEffect(() => {
    void refreshReadyOrders();
  }, [refreshReadyOrders]);

  return (
    <div className="space-y-8 p-4 md:p-6 text-[#2D2D2D]" id="waiter-page">
      {/* Upper Navigation Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 card-surface p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E76F51]/10 border border-[#E76F51]/20 flex items-center justify-center text-2xl">
            🛎️
          </div>

          <div>
            <span className="text-[10px] uppercase font-mono tracking-widest text-[#E76F51] font-bold block">
              Tableside Steward Portal
            </span>

            <h2 className="text-xl font-display font-black text-[#2D2D2D] tracking-tight">
              Waiter Service Terminal
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[10px] uppercase border font-mono font-bold bg-[#FFFDF8] border-[#ECE7E1] px-3 py-1.5 rounded-full text-[#6B7280]">
            Logged in: <span className="text-[#E76F51]">{WAITER_NAME}</span>
          </span>

          <button
            type="button"
            onClick={handleExit}
            className="btn-outline flex items-center gap-2 px-4 py-2 text-xs"
            id="waiter-exit-btn"
          >
            <LogOut size={13} />
            Exit
          </button>
        </div>
      </div>

      {/* Main Waiter Double Column */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        id="waiter-grid-work"
      >
        {/* Left Column: Requests and Pending Orders */}
        <div className="lg:col-span-5 space-y-6">
          <WaiterRequestsPanel />

          {/* Pending approval queue */}
          <PendingOrdersPanel
            waiterOrders={waiterOrders}
            isLoadingPendingOrders={isLoadingPendingOrders}
            pendingOrdersError={pendingOrdersError}
            selectedOrderId={
              selectedQueue === "pending"
                ? (selectedWaiterOrder?.id ?? null)
                : null
            }
            onSelectOrder={(orderId) => {
              setSelectedReadyOrderId(null);
              setSelectedOrderId(orderId);
              setSelectedQueue("pending");
            }}
            onRetry={refreshPendingOrders}
          />

          {/* Ready to serve queue */}
          <ReadyOrdersPanel
            readyOrders={readyWaiterOrders}
            isLoadingReadyOrders={isLoadingReadyOrders}
            readyOrdersError={readyOrdersError}
            selectedOrderId={selectedReadyOrderId}
            onSelectOrder={(orderId) => {
              setSelectedOrderId(null);
              setSelectedReadyOrderId(String(orderId));
              setSelectedQueue("ready");
            }}
            onRetry={refreshReadyOrders}
          />
        </div>

        {/* Right Column: Selected Order Details */}
        {selectedQueue === "pending" ? (
          <OrderDetailsPanel
            order={selectedWaiterOrder}
            isLoadingPendingOrders={isLoadingPendingOrders}
            pendingOrdersError={pendingOrdersError}
            orderActionError={orderActionError}
            processingOrderId={processingOrderId}
            approvePendingOrder={approvePendingOrder}
            rejectPendingOrder={rejectPendingOrder}
            modifyPendingOrderItems={modifyPendingOrderItems}
          />
        ) : (
          <ReadyOrderDetailsPanel
            order={selectedReadyOrder}
            isLoadingReadyOrders={isLoadingReadyOrders}
            readyOrdersError={readyOrdersError}
            orderActionError={orderActionError}
            processingOrderId={processingOrderId}
            markServed={markServed}
          />
        )}
      </div>
    </div>
  );
};
