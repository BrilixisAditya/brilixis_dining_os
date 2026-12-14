import React, { useState, useMemo } from "react";

import { Check, CheckCircle, LogOut } from "lucide-react";

import { WaiterRequest } from "../../../types/types";
import useOrders from "@/src/hooks/useOrders";
import { useNavigate } from "react-router-dom";
import { OrderItem } from "@/src/types/order_type";

export const WaiterTerminal: React.FC = () => {
  const [allWaiterRequests, setAllWaiterRequest] = useState<WaiterRequest[]>(
    [],
  );
  const updateOrderItems = (orderId: string, updatedItems: OrderItem[]) => {};
  const sendOrderToKitchen = (id: string) => {};
  const updateOrderStatus = (id: string, status: string) => {};
  const resolveWaiterCall = (id: string) => {};
  const setActiveRole = (role: string) => {};
  const setTableNumber = (tblNumber: number) => {};

  const {
    // Actual Laravel orders, already converted by the adapter.
    waiterOrders,

    // API request state.
    isLoadingPendingOrders,
    pendingOrdersError,
    refreshPendingOrders,

    // New order actions
    approvePendingOrder,
    rejectPendingOrder,
    processingOrderId,
    orderActionError,
  } = useOrders();

  // Picked waiter context
  const WAITER_NAME = "Devi Patel";

  // Real backend order selection.
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const navigate = useNavigate();

  // Return to role selection terminal
  const handleExit = () => {
    // TODO: logout logic and API call will be written here
    navigate("/auth/login");
  };

  // New backend active order.
  const selectedWaiterOrder = useMemo(() => {
    if (waiterOrders.length === 0) {
      return null;
    }

    return (
      waiterOrders.find((order) => order.id === selectedOrderId) ??
      waiterOrders[0]
    );
  }, [waiterOrders, selectedOrderId]);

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
            onClick={handleExit}
            className="btn-outline flex items-center gap-2 px-4 py-2 text-xs"
            id="waiter-exit-btn"
          >
            <LogOut size={13} /> Exit
          </button>
        </div>
      </div>

      {/* Main Waiter Double Column */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        id="waiter-grid-work"
      >
        {/* Left Hand: Pagers & Tables status (Column 5) */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Live Tables Summons Checklists */}
          <div className="card-surface p-6" id="waiter-pagers-panel">
            <div className="flex items-center gap-2 mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
              <h3 className="text-sm font-display font-black text-[#2D2D2D]">
                Live Beacons Checklist
              </h3>
            </div>

            {allWaiterRequests.length === 0 ? (
              <div className="text-center py-8 bg-[#FFFDF8] rounded-2xl border border-dashed border-[#ECE7E1] p-4 text-[#6B7280] text-[11px] font-mono">
                No active waiter requests currently.
              </div>
            ) : (
              <div
                className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1"
                id="summons-scroll"
              >
                {allWaiterRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl flex items-center justify-between gap-3 shadow-brilixis-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono font-black text-[#E76F51] bg-white border border-[#E76F51]/15 px-2 py-0.5 rounded-md">
                          TBL {req.tableNumber.toString().padStart(2, "0")}
                        </span>
                        <span className="text-[10px] text-[#6B7280] font-mono uppercase font-bold">
                          {req.type}
                        </span>
                      </div>
                      <p className="text-xs font-display font-extrabold text-[#2D2D2D] truncate">
                        {req.label}
                      </p>
                    </div>

                    <button
                      onClick={() => resolveWaiterCall(req.id)}
                      className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-transparent transition-colors cursor-pointer"
                      title="Clear Request Call"
                    >
                      <Check size={13} strokeWidth={3} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Visual Table Monitor Matrix */}
          <div className="card-surface p-6" id="tables-status-panel">
            <div className="mb-4">
              <h3 className="text-sm font-display font-black text-[#2D2D2D]">
                Incoming Orders Queue
              </h3>

              <p className="text-[10px] text-[#6B7280] mt-0.5 font-mono">
                ORDERS WAITING FOR APPROVAL • SELECT AN ORDER TO VIEW DETAILS
              </p>
            </div>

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
                  <p className="text-xs text-rose-600 mb-3">
                    {pendingOrdersError}
                  </p>

                  <button
                    onClick={() => void refreshPendingOrders()}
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

              {/* Backend orders */}
              {!pendingOrdersError &&
                waiterOrders.map((order) => {
                  const isSelected = order.id === selectedWaiterOrder?.id;

                  const tableLabel =
                    order.tableName || order.tableCode || "Counter Order";

                  return (
                    <button
                      key={order.id}
                      onClick={() => setSelectedOrderId(order.id)}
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
        </div>

        {/* Right Hand: Active Editor canvas (Column 7) */}
        <div
          className="lg:col-span-7 card-surface p-6 flex flex-col justify-between min-h-[460px]"
          id="waiter-editor-panel"
        >
          <div>
            {/* Header summary of selected table */}
            <div className="flex justify-between items-center pb-4 border-b border-[#ECE7E1] mb-4">
              <div>
                <h3 className="text-base font-display font-black text-[#2D2D2D]">
                  Order Details —{" "}
                  {selectedWaiterOrder?.tableName ||
                    selectedWaiterOrder?.tableCode ||
                    "Counter Order"}
                </h3>

                <span className="text-[10px] uppercase font-mono bg-neutral-100 text-[#2D2D2D] px-2 py-0.5 rounded-md inline-block mt-0.5">
                  Status:{" "}
                  {selectedWaiterOrder
                    ? selectedWaiterOrder.status.replace(/_/g, " ")
                    : "No Pending Order"}
                </span>

                {selectedWaiterOrder && (
                  <div className="text-right font-mono font-extrabold text-[#E76F51] text-sm">
                    Subtotal: ₹{selectedWaiterOrder.subtotal.toFixed(2)}
                  </div>
                )}
              </div>
            </div>

            {/* Order details based on selected backend order */}
            {isLoadingPendingOrders ? (
              <div className="text-center py-20">
                <p className="text-sm text-[#6B7280]">
                  Loading order details...
                </p>
              </div>
            ) : pendingOrdersError ? (
              <div className="text-center py-20">
                <p className="text-sm text-rose-600">
                  Unable to load order details.
                </p>
              </div>
            ) : !selectedWaiterOrder ? (
              /* No order selected */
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
              /* Selected backend order */
              <div className="space-y-4">
                {/* Scrollable list of ordered items */}
                <div
                  className="space-y-3 max-h-[300px] overflow-y-auto pr-1 no-scrollbar"
                  id="waiter-order-items-list"
                >
                  {selectedWaiterOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 bg-[#FFFDF8] border border-[#ECE7E1] rounded-2xl flex justify-between items-start gap-3"
                    >
                      {/* Item details */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-display font-black text-[#2D2D2D]">
                          {item.name}
                        </h4>

                        <p className="text-[10px] text-[#6B7280] font-mono mt-1">
                          ₹{item.unitPrice.toFixed(2)} × {item.quantity}
                        </p>

                        {/* Selected modifiers */}
                        {item.modifiers.length > 0 && (
                          <div className="space-y-1 mt-2">
                            {item.modifiers.map((modifier) => (
                              <span
                                key={modifier.id}
                                className="text-[9px] font-mono uppercase bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded inline-block mr-1"
                              >
                                + {modifier.name} (₹
                                {modifier.price.toFixed(2)})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Item subtotal */}
                      <div className="font-mono font-bold text-xs text-[#2D2D2D] whitespace-nowrap">
                        ₹{item.subtotal.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order-level instructions */}
                {selectedWaiterOrder.notes && (
                  <div className="mt-4 p-3 bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl">
                    <p className="text-[9px] uppercase font-mono text-[#6B7280] mb-1">
                      Order Instructions
                    </p>

                    <p className="text-xs text-[#2D2D2D]">
                      {selectedWaiterOrder.notes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Order Summary Footer */}
          {selectedWaiterOrder && (
            <div
              className="mt-8 pt-4 border-t border-[#ECE7E1]"
              id="waiter-order-footer"
            >
              {/* Action error */}
              {orderActionError && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
                >
                  {orderActionError}
                </div>
              )}

              <div className="flex justify-between items-center gap-4">
                {/* Order total */}
                <div className="leading-tight">
                  <span className="text-[9px] font-mono text-[#6B7280] uppercase block">
                    Order Total
                  </span>

                  <span className="text-base font-mono font-bold text-[#2D2D2D]">
                    ₹{selectedWaiterOrder.total.toFixed(2)}
                  </span>
                </div>

                {/* Approve / Reject */}
                <div className="flex items-center gap-2">
                  {/* Reject button */}
                  <button
                    type="button"
                    disabled={processingOrderId !== null}
                    onClick={() => {
                      const confirmed = window.confirm(
                        "Are you sure you want to reject this order?",
                      );

                      if (confirmed) {
                        void rejectPendingOrder(selectedWaiterOrder.id);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl text-[10px] uppercase font-display font-bold border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processingOrderId === selectedWaiterOrder.id
                      ? "Processing..."
                      : "Reject"}
                  </button>

                  {/* Approve button */}
                  <button
                    type="button"
                    disabled={processingOrderId !== null}
                    onClick={() => {
                      void approvePendingOrder(selectedWaiterOrder.id);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-[10px] uppercase font-display font-bold tracking-wider transition-all cursor-pointer shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:cursor-not-allowed"
                    id="approve-to-kitchen-btn"
                  >
                    <CheckCircle size={13} className="inline mr-1.5" />

                    {processingOrderId === selectedWaiterOrder.id
                      ? "Processing..."
                      : "Approve & Send to Kitchen"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
