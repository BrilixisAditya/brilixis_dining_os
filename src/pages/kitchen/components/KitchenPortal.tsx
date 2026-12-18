import React, { useMemo } from "react";

import {
  ChefHat,
  Timer,
  Check,
  AlertTriangle,
  LogOut,
  RefreshCw,
  UtensilsCrossed,
} from "lucide-react";

import useKitchenOrders from "@/src/hooks/useKitchenOrders";
import { useAuth } from "@/src/context/AuthContext";
import { useNavigate } from "react-router-dom";

import type { StaffOrder } from "@/src/types/staff_order.types";

// Backend OrderStatus enum values.
const KITCHEN_STATUS = {
  APPROVED: 2,
  PREPARING: 3,
  READY: 4,
} as const;

/*
|--------------------------------------------------------------------------
| Stopwatch
|--------------------------------------------------------------------------
|
| Displays elapsed time since the order was placed.
| It does not claim to measure exact cooking duration.
|
*/

const CookingStopwatch: React.FC<{
  startTimeIso: string | null;
}> = ({ startTimeIso }) => {
  const [displayTime, setDisplayTime] = React.useState("--:--");

  React.useEffect(() => {
    if (!startTimeIso) {
      setDisplayTime("--:--");
      return;
    }

    const start = new Date(startTimeIso).getTime();

    if (!Number.isFinite(start)) {
      setDisplayTime("--:--");
      return;
    }

    const updateTime = () => {
      const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));

      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const remainingSeconds = seconds % 60;

      const time =
        hours > 0
          ? `${hours.toString().padStart(2, "0")}:${minutes
              .toString()
              .padStart(2, "0")}:${remainingSeconds
              .toString()
              .padStart(2, "0")}`
          : `${minutes.toString().padStart(2, "0")}:${remainingSeconds
              .toString()
              .padStart(2, "0")}`;

      setDisplayTime(time);
    };

    updateTime();

    const intervalId = window.setInterval(updateTime, 1000);

    return () => window.clearInterval(intervalId);
  }, [startTimeIso]);

  const elapsedMinutes = Number(displayTime.split(":")[0]);

  return (
    <div
      className={`flex items-center gap-1 font-mono text-[10px] uppercase font-black px-2 py-1 rounded-lg ${
        elapsedMinutes >= 15
          ? "bg-rose-50 text-rose-700 animate-pulse"
          : "bg-[#FAF9F6] text-[#8C7A6B] border border-[#ECE7E1]"
      }`}
    >
      <Timer size={10} />
      <span>{displayTime}</span>
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| Ticket card
|--------------------------------------------------------------------------
*/

interface KitchenOrderCardProps {
  order: StaffOrder;
  isProcessing: boolean;
  onStartPreparing: (orderId: string) => void;
  onMarkReady: (orderId: string) => void;
}

const KitchenOrderCard: React.FC<KitchenOrderCardProps> = ({
  order,
  isProcessing,
  onStartPreparing,
  onMarkReady,
}) => {
  const isApproved = Number(order.status) === KITCHEN_STATUS.APPROVED;

  const isPreparing = Number(order.status) === KITCHEN_STATUS.PREPARING;

  const isReady = Number(order.status) === KITCHEN_STATUS.READY;

  const tableLabel =
    order.table?.table_name || order.table?.table_code || "Counter Order";

  const accentClasses = isApproved
    ? "border-[#E76F51]/30"
    : isPreparing
      ? "border-orange-300 ring-1 ring-orange-100"
      : "border-emerald-200 ring-1 ring-emerald-50";

  const topBarClasses = isApproved
    ? "bg-gradient-to-r from-[#E76F51] to-[#D95D3F]"
    : isPreparing
      ? "bg-gradient-to-r from-orange-400 to-amber-400"
      : "bg-gradient-to-r from-emerald-400 to-emerald-600";

  const statusLabel = isApproved
    ? "New Order"
    : isPreparing
      ? "Preparing"
      : "Ready";

  return (
    <article
      className={`bg-white border rounded-[1.75rem] p-5 shadow-brilixis-sm relative overflow-hidden flex flex-col ${accentClasses}`}
      id={`kot-${order.id}`}
    >
      {/* Top accent */}
      <div className={`absolute top-0 inset-x-0 h-1.5 ${topBarClasses}`} />

      {/* Header */}
      <div className="flex justify-between items-start gap-3 pb-4 border-b border-[#ECE7E1]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-sm font-display font-black text-[#2D2D2D]">
              {tableLabel}
            </span>

            <span
              className={`text-[8px] uppercase font-mono font-black px-2 py-1 rounded-full ${
                isApproved
                  ? "bg-rose-50 text-rose-700"
                  : isPreparing
                    ? "bg-orange-50 text-orange-700"
                    : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {statusLabel}
            </span>
          </div>

          <span className="text-[9px] font-mono text-[#6B7280] block uppercase">
            Order #{order.id}
          </span>

          {order.table?.section && (
            <span className="text-[9px] font-mono text-[#9CA3AF] block mt-1">
              {order.table.section}
            </span>
          )}
        </div>

        <CookingStopwatch startTimeIso={order.placed_at} />
      </div>

      {/* Order items */}
      <div className="space-y-4 py-4 flex-1">
        <div className="flex items-center gap-2">
          <UtensilsCrossed size={13} className="text-[#E76F51]" />

          <span className="text-[9px] font-mono font-black uppercase tracking-wider text-[#8C7A6B]">
            Order Items · {order.items.length}
          </span>
        </div>

        {order.items.length === 0 ? (
          <p className="text-xs text-[#9CA3AF]">
            No items found in this order.
          </p>
        ) : (
          order.items.map((item) => (
            <div
              key={item.id}
              className="border-b border-dashed border-[#ECE7E1] pb-3 last:border-0 last:pb-0"
            >
              {/* Item name and quantity */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                  <span className="shrink-0 bg-[#FFF4F1] text-[#E76F51] px-2 py-1 rounded-lg text-[10px] font-mono font-black">
                    {Number(item.quantity)}x
                  </span>

                  <h4 className="text-xs font-display font-black text-[#2D2D2D] leading-relaxed">
                    {item.item_name_snapshot}
                  </h4>
                </div>
              </div>

              {/* Selected modifier snapshots */}
              {item.modifiers.length > 0 && (
                <div className="mt-2 ml-9 space-y-1">
                  {item.modifiers.map((modifier) => (
                    <div key={modifier.id} className="flex items-start gap-1.5">
                      <span className="text-[9px] text-[#E76F51]">•</span>

                      <span className="text-[10px] font-mono text-[#6B7280]">
                        {modifier.modifier_name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Whole-order Chef Instructions */}
      {order.notes && (
        <div className="mb-4 p-3 bg-amber-50/70 rounded-xl border border-amber-200">
          <div className="flex items-center gap-1.5 mb-1">
            <AlertTriangle size={11} className="text-amber-700" />

            <span className="text-[9px] font-mono uppercase font-black text-amber-800">
              Chef Instructions
            </span>
          </div>

          <p className="text-[10px] text-amber-900 leading-relaxed">
            {order.notes}
          </p>
        </div>
      )}

      {/* Ticket action */}
      <div className="pt-3 border-t border-[#ECE7E1]">
        {isApproved && (
          <button
            type="button"
            onClick={() => onStartPreparing(String(order.id))}
            disabled={isProcessing}
            className="w-full py-3 bg-[#2D2D2D] hover:bg-[#E76F51] text-white rounded-xl text-[10px] font-display font-bold tracking-wider uppercase transition-all shadow-brilixis-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChefHat size={13} />

            {isProcessing ? "Starting..." : "Start Preparing"}
          </button>
        )}

        {isPreparing && (
          <button
            type="button"
            onClick={() => onMarkReady(String(order.id))}
            disabled={isProcessing}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-display font-bold tracking-wider uppercase transition-all shadow-brilixis-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check size={13} strokeWidth={3} />

            {isProcessing ? "Updating..." : "Mark as Ready"}
          </button>
        )}

        {isReady && (
          <div className="flex items-center justify-center gap-2 py-3 bg-emerald-50 border border-emerald-100 rounded-xl">
            <Check size={14} className="text-emerald-700" />

            <span className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-700">
              Waiting for waiter pickup
            </span>
          </div>
        )}
      </div>
    </article>
  );
};

/*
|--------------------------------------------------------------------------
| Kitchen column
|--------------------------------------------------------------------------
*/

interface KitchenColumnProps {
  title: string;
  description: string;
  count: number;
  children: React.ReactNode;
  tone: "new" | "preparing" | "ready";
}

const KitchenColumn: React.FC<KitchenColumnProps> = ({
  title,
  description,
  count,
  children,
  tone,
}) => {
  const toneClasses = {
    new: "bg-[#FFF4F1] text-[#D95D3F] border-[#F3D7CF]",
    preparing: "bg-orange-50 text-orange-700 border-orange-200",
    ready: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };

  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#ECE7E1]">
        <div>
          <h3 className="text-sm font-display font-black text-[#2D2D2D]">
            {title}
          </h3>

          <p className="text-[9px] font-mono text-[#9CA3AF] mt-1">
            {description}
          </p>
        </div>

        <span
          className={`shrink-0 min-w-7 h-7 flex items-center justify-center rounded-full border text-xs font-mono font-black ${toneClasses[tone]}`}
        >
          {count}
        </span>
      </div>

      <div className="space-y-4">
        {count === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DED8D0] bg-white/60 px-4 py-8 text-center">
            <p className="text-[10px] font-mono text-[#B0AAA2] uppercase">
              No active tickets
            </p>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
};

/*
|--------------------------------------------------------------------------
| Kitchen portal
|--------------------------------------------------------------------------
*/

export const KitchenPortal: React.FC = () => {
  const { user, logout } = useAuth();

  const restaurantId = user?.restaurantId ?? null;

  const navigate = useNavigate();

  const {
    orders,
    isLoading,
    error,
    refreshKitchenOrders,
    startPreparing,
    markReady,
    processingOrderId,
    actionError,
  } = useKitchenOrders(restaurantId);

  // Organize the backend orders into their kitchen stages.
  const { approvedOrders, preparingOrders, readyOrders } = useMemo(() => {
    const sortOldestFirst = (list: StaffOrder[]) =>
      [...list].sort((a, b) => {
        const aTime = a.placed_at
          ? new Date(a.placed_at).getTime()
          : Number.MAX_SAFE_INTEGER;

        const bTime = b.placed_at
          ? new Date(b.placed_at).getTime()
          : Number.MAX_SAFE_INTEGER;

        return aTime - bTime;
      });

    return {
      approvedOrders: sortOldestFirst(
        orders.filter(
          (order) => Number(order.status) === KITCHEN_STATUS.APPROVED,
        ),
      ),

      preparingOrders: sortOldestFirst(
        orders.filter(
          (order) => Number(order.status) === KITCHEN_STATUS.PREPARING,
        ),
      ),

      readyOrders: sortOldestFirst(
        orders.filter((order) => Number(order.status) === KITCHEN_STATUS.READY),
      ),
    };
  }, [orders]);

  const activeTicketCount =
    approvedOrders.length + preparingOrders.length + readyOrders.length;

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/auth/login");
    } catch (error) {
      console.error("Kitchen logout failed:", error);
    }
  };

  const handleStartPrep = (orderId: string) => {
    void startPreparing(orderId);
  };

  const handleCompleteCooking = (orderId: string) => {
    void markReady(orderId);
  };

  if (!restaurantId) {
    return (
      <div className="card-surface p-10 text-center">
        <AlertTriangle size={28} className="mx-auto text-amber-600 mb-3" />

        <h3 className="text-sm font-display font-bold text-[#2D2D2D]">
          Restaurant account unavailable
        </h3>

        <p className="mt-2 text-xs text-[#6B7280]">
          We couldn't identify the restaurant associated with this kitchen
          account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-7 p-4 md:p-6 text-[#2D2D2D]" id="kitchen-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 card-surface p-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#E76F51]/10 border border-[#E76F51]/20 flex items-center justify-center">
            <ChefHat size={22} className="text-[#E76F51]" />
          </div>

          <div>
            <span className="text-[10px] uppercase font-mono tracking-widest text-[#E76F51] font-bold block">
              Back of House
            </span>

            <h2 className="text-xl font-display font-black text-[#2D2D2D] tracking-tight">
              Kitchen Display System
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-[#6B7280] font-mono block">
              ACTIVE KITCHEN TICKETS
            </span>

            <span className="text-sm font-display font-black text-[#E76F51]">
              {activeTicketCount} Tickets
            </span>
          </div>

          <button
            type="button"
            onClick={() => void refreshKitchenOrders()}
            disabled={isLoading}
            className="btn-outline px-3 py-2 text-xs flex items-center gap-2 disabled:opacity-50"
            title="Refresh kitchen orders"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-outline px-4 py-2 text-xs flex items-center gap-2"
            id="kitchen-exit-btn"
          >
            <LogOut size={13} />
            Exit
          </button>
        </div>
      </div>

      {/* Initial loading */}
      {isLoading && orders.length === 0 && (
        <div className="card-surface p-12 text-center">
          <RefreshCw
            size={23}
            className="mx-auto text-[#E76F51] animate-spin mb-3"
          />

          <p className="text-xs text-[#6B7280]">Loading kitchen tickets...</p>
        </div>
      )}

      {/* Fetch error */}
      {error && (
        <div
          role="alert"
          className="card-surface border border-rose-200 bg-rose-50 p-5"
        >
          <p className="text-sm font-bold text-rose-700">
            Unable to load kitchen orders.
          </p>

          <p className="mt-1 text-xs text-rose-600">{error}</p>

          <button
            type="button"
            onClick={() => void refreshKitchenOrders()}
            className="mt-3 text-xs font-bold text-[#E76F51] hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Action error */}
      {actionError && (
        <div
          role="alert"
          className="card-surface border border-rose-200 bg-rose-50 p-4"
        >
          <p className="text-xs font-bold text-rose-700">{actionError}</p>
        </div>
      )}

      {/* Kitchen columns */}
      {!error && (
        <div
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start"
          id="kot-grid"
        >
          {/* New orders */}
          <KitchenColumn
            title="New Orders"
            description="Approved · Waiting for kitchen"
            count={approvedOrders.length}
            tone="new"
          >
            {approvedOrders.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                isProcessing={processingOrderId === String(order.id)}
                onStartPreparing={handleStartPrep}
                onMarkReady={handleCompleteCooking}
              />
            ))}
          </KitchenColumn>

          {/* Preparing */}
          <KitchenColumn
            title="Preparing"
            description="Currently being prepared"
            count={preparingOrders.length}
            tone="preparing"
          >
            {preparingOrders.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                isProcessing={processingOrderId === String(order.id)}
                onStartPreparing={handleStartPrep}
                onMarkReady={handleCompleteCooking}
              />
            ))}
          </KitchenColumn>

          {/* Ready */}
          <KitchenColumn
            title="Ready for Pickup"
            description="Waiting for waiter collection"
            count={readyOrders.length}
            tone="ready"
          >
            {readyOrders.map((order) => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                isProcessing={processingOrderId === String(order.id)}
                onStartPreparing={handleStartPrep}
                onMarkReady={handleCompleteCooking}
              />
            ))}
          </KitchenColumn>
        </div>
      )}

      {/* All empty */}
      {!isLoading && !error && activeTicketCount === 0 && (
        <div
          className="card-surface p-12 text-center max-w-xl mx-auto"
          id="kitchen-empty-slate"
        >
          <span className="text-4xl">🍳</span>

          <h3 className="text-sm font-display font-bold text-[#2D2D2D] mt-4">
            Kitchen is all clear
          </h3>

          <p className="text-xs text-[#6B7280] mt-2 max-w-xs mx-auto">
            No approved, preparing or ready orders are currently waiting in the
            kitchen.
          </p>
        </div>
      )}
    </div>
  );
};
