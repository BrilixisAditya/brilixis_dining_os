import React, { useEffect, useMemo, useState } from "react";

import { CheckCircle, LogOut, Pencil, Trash2 } from "lucide-react";

import { useNavigate } from "react-router-dom";

import useOrders from "@/src/hooks/useOrders";
import { useAuth } from "@/src/context/AuthContext";

import { subscribeToStaffRestaurant } from "@/src/services/websocket/staff-realtime.service";

import OrderItemEditorModal, {
  type UpdateOrderItemPayload,
} from "./OrderItemEditorModal";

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
            const isSelected = order.id === selectedOrderId;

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
  const [isRemovingItem, setIsRemovingItem] = useState(false);

  const [itemMutationError, setItemMutationError] = useState<string | null>(
    null,
  );

  // Close the editor when the selected order changes.
  useEffect(() => {
    setEditingItem(null);
  }, [order?.id]);

  const handleSaveItem = async (
    payload: UpdateOrderItemPayload,
  ): Promise<void> => {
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
            <div className="text-right font-mono font-extrabold text-[#E76F51] text-sm whitespace-nowrap">
              Subtotal: ₹{order.subtotal.toFixed(2)}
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
        isOpen={Boolean(order && editingItem)}
        item={editingItem}
        orderNotes={order?.notes ?? null}
        onClose={() => setEditingItem(null)}
        onSave={handleSaveItem}
      />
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
  } = useOrders();

  // Selected backend order.
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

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
          case ".order.created":
          case ".group-order.updated": {
            /*
             * These existing Laravel events contain incomplete
             * order details, so retrieve the latest pending queue.
             */
            void refreshPendingOrders();
            break;
          }

          case ".order.approved": {
            /*
             * OrderApproved currently sends `id`.
             * Support `order_id` as a fallback.
             */
            const orderId = event.id ?? event.order_id;

            if (orderId !== undefined && orderId !== null) {
              removePendingOrder(orderId);
            }

            break;
          }

          case ".order.preparing":
          case ".order.ready": {
            /*
             * These orders are already outside the pending
             * approval queue.
             */
            break;
          }
        }
      },
    );

    // Clean up when the component unmounts or restaurant changes.
    return unsubscribe;
  }, [restaurantId, refreshPendingOrders, removePendingOrder]);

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

          <PendingOrdersPanel
            waiterOrders={waiterOrders}
            isLoadingPendingOrders={isLoadingPendingOrders}
            pendingOrdersError={pendingOrdersError}
            selectedOrderId={selectedWaiterOrder?.id ?? null}
            onSelectOrder={setSelectedOrderId}
            onRetry={refreshPendingOrders}
          />
        </div>

        {/* Right Column: Selected Order Details */}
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
      </div>
    </div>
  );
};
