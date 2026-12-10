import {
  Banknote,
  Check,
  Clock3,
  CircleDot,
  Receipt,
  UtensilsCrossed,
} from "lucide-react";

import type {
  CurrentGroupOrder,
  CurrentGroupOrderStatus,
} from "@/src/features/cart/services/cart.service";

interface ActiveGroupOrderProps {
  tableNumber: string;
  order: CurrentGroupOrder;
  onClose: () => void;
}

const ORDER_STEPS: {
  status: Exclude<CurrentGroupOrderStatus, "cancelled">;
  label: string;
  description: string;
}[] = [
  {
    status: "pending_approval",
    label: "Placed",
    description: "Order submitted; waiting for waiter approval",
  },
  {
    status: "approved",
    label: "Accepted",
    description: "Restaurant accepted your order",
  },
  {
    status: "preparing",
    label: "Preparing",
    description: "Kitchen is preparing your dishes",
  },
  {
    status: "ready",
    label: "Ready",
    description: "Your dishes are ready",
  },
  {
    status: "served",
    label: "Served",
    description: "Order served at your table",
  },
  {
    status: "completed",
    label: "Completed",
    description: "This ordering round is completed",
  },
];

const STATUS_COPY: Record<
  CurrentGroupOrderStatus,
  { title: string; description: string }
> = {
  pending_approval: {
    title: "Waiting for acceptance",
    description:
      "Your shared order has been submitted. The waiter will review it shortly.",
  },
  approved: {
    title: "Order accepted",
    description: "The restaurant has accepted your shared order.",
  },
  preparing: {
    title: "Preparing your order",
    description: "The kitchen is preparing your selected dishes.",
  },
  ready: {
    title: "Your order is ready",
    description: "Your dishes are ready to be served.",
  },
  served: {
    title: "Order served",
    description: "Enjoy your meal!",
  },
  completed: {
    title: "Order completed",
    description: "This ordering round has been completed.",
  },
  cancelled: {
    title: "Order cancelled",
    description: "Please contact the restaurant team for assistance.",
  },
};

const STATUS_STYLES: Record<CurrentGroupOrderStatus, string> = {
  pending_approval: "bg-amber-50 text-amber-800",
  approved: "bg-blue-50 text-blue-700",
  preparing: "bg-orange-50 text-orange-700",
  ready: "bg-emerald-50 text-emerald-700",
  served: "bg-emerald-50 text-emerald-700",
  completed: "bg-neutral-100 text-neutral-700",
  cancelled: "bg-rose-50 text-rose-700",
};

function formatCurrency(value: string | number): string {
  const amount = Number(value);

  return `₹${(Number.isFinite(amount) ? amount : 0).toFixed(2)}`;
}

export function ActiveGroupOrder({
  tableNumber,
  order,
  onClose,
}: ActiveGroupOrderProps) {
  const currentStep = ORDER_STEPS.findIndex(
    (step) => step.status === order.status,
  );

  const statusCopy = STATUS_COPY[order.status];

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-[#FAF9F6]"
      id="active-group-order"
    >
      <div className="flex-1 overflow-y-auto p-5 space-y-4 no-scrollbar">
        {/* Order heading */}
        <section className="bg-white rounded-2xl border border-[#E8E5DD] p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-[#C83214]">
                <UtensilsCrossed size={14} />
                <span className="text-[9px] font-mono uppercase font-bold tracking-widest">
                  Shared table order
                </span>
              </div>

              <h3 className="text-lg font-display font-black text-[#1F2226] mt-1">
                Table {tableNumber}
              </h3>

              <p className="text-[10px] font-mono text-[#8C7A6B] mt-1">
                Order #{order.id}
              </p>
            </div>

            <span
              className={`text-[9px] uppercase tracking-wider font-bold rounded-full px-2.5 py-1 ${STATUS_STYLES[order.status]}`}
            >
              {order.status.replaceAll("_", " ")}
            </span>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#FFFDF8] border border-[#ECE7E1] flex gap-3 items-start">
            {order.status === "cancelled" ? (
              <CircleDot size={19} className="text-rose-600 mt-0.5" />
            ) : (
              <Clock3 size={19} className="text-[#C83214] mt-0.5" />
            )}

            <div className="min-w-0">
              <p className="text-sm font-display font-bold text-[#1F2226]">
                {statusCopy.title}
              </p>
              <p className="text-[11px] leading-relaxed text-[#6B7280] mt-1">
                {statusCopy.description}
              </p>
            </div>
          </div>

          {order.placed_at && (
            <p className="text-[9px] font-mono text-[#8C7A6B] mt-3">
              Placed: {new Date(order.placed_at).toLocaleString("en-IN")}
            </p>
          )}
        </section>

        {/* Order progress */}
        <section className="bg-white rounded-2xl border border-[#E8E5DD] p-4">
          <div className="flex items-center gap-2 mb-4">
            <Receipt size={15} className="text-[#C83214]" />
            <h4 className="text-xs font-display font-extrabold text-[#1F2226] uppercase tracking-wider">
              Order progress
            </h4>
          </div>

          {order.status === "cancelled" ? (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700">
              This order will not proceed through the preparation stages.
            </div>
          ) : (
            <div className="space-y-0">
              {ORDER_STEPS.map((step, index) => {
                const isComplete = index < currentStep;
                const isCurrent = index === currentStep;
                const isUpcoming = index > currentStep;

                return (
                  <div key={step.status} className="flex gap-3 min-h-[62px]">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center border-2 shrink-0 ${
                          isComplete
                            ? "bg-[#C83214] border-[#C83214] text-white"
                            : isCurrent
                              ? "bg-[#FFF4F0] border-[#C83214] text-[#C83214]"
                              : "bg-white border-[#E8E5DD] text-[#A8A29E]"
                        }`}
                      >
                        {isComplete ? (
                          <Check size={13} strokeWidth={3} />
                        ) : isCurrent ? (
                          <Clock3 size={13} />
                        ) : (
                          <span className="text-[9px] font-mono">
                            {index + 1}
                          </span>
                        )}
                      </div>

                      {index !== ORDER_STEPS.length - 1 && (
                        <div
                          className={`w-0.5 flex-1 min-h-[30px] ${
                            isComplete ? "bg-[#C83214]" : "bg-[#E8E5DD]"
                          }`}
                        />
                      )}
                    </div>

                    <div className="pt-0.5 pb-4">
                      <p
                        className={`text-xs font-bold ${
                          isUpcoming ? "text-[#A8A29E]" : "text-[#1F2226]"
                        }`}
                      >
                        {step.label}
                        {isCurrent && (
                          <span className="ml-2 text-[8px] uppercase tracking-wider text-[#C83214]">
                            Current
                          </span>
                        )}
                      </p>

                      <p className="text-[10px] text-[#8C7A6B] mt-0.5">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Shared submitted items */}
        <section className="bg-white rounded-2xl border border-[#E8E5DD] p-4">
          <div className="flex items-center gap-2 mb-4">
            <UtensilsCrossed size={15} className="text-[#C83214]" />
            <h4 className="text-xs font-display font-extrabold text-[#1F2226] uppercase tracking-wider">
              Items in this order
            </h4>
          </div>

          {order.items.length === 0 ? (
            <p className="text-xs text-[#8C7A6B] py-3">
              No items are currently available in this order.
            </p>
          ) : (
            <div>
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="py-3 border-t border-[#F0EDE7] first:border-0 first:pt-0"
                >
                  <div className="flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1F2226]">
                        {item.item_name}
                      </p>

                      <p className="text-[10px] text-[#8C7A6B] mt-1">
                        Qty: {item.quantity}
                      </p>
                    </div>

                    <p className="text-xs font-mono font-bold text-[#1F2226] shrink-0">
                      {formatCurrency(item.subtotal_amount)}
                    </p>
                  </div>

                  {item.modifiers.length > 0 && (
                    <div className="mt-2 pl-3 border-l-2 border-[#E8E5DD] space-y-1">
                      {item.modifiers.map((modifier) => (
                        <div
                          key={modifier.id}
                          className="flex justify-between gap-2 text-[10px] text-[#6B7280]"
                        >
                          <span>{modifier.name}</span>
                          <span>{formatCurrency(modifier.price)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Server-calculated order totals */}
        <section className="bg-white rounded-2xl border border-[#E8E5DD] p-4 space-y-3">
          <h4 className="text-xs font-display font-extrabold text-[#1F2226] uppercase tracking-wider">
            Order summary
          </h4>

          <div className="flex justify-between text-xs text-[#6B7280]">
            <span>Subtotal</span>
            <span className="font-mono">
              {formatCurrency(order.subtotal_amount)}
            </span>
          </div>

          <div className="flex justify-between text-xs text-[#6B7280]">
            <span>Tax</span>
            <span className="font-mono">
              {formatCurrency(order.tax_amount)}
            </span>
          </div>

          {Number(order.discount_amount) > 0 && (
            <div className="flex justify-between text-xs text-[#6B7280]">
              <span>Discount</span>
              <span className="font-mono">
                -{formatCurrency(order.discount_amount)}
              </span>
            </div>
          )}

          <div className="border-t border-dashed border-[#E8E5DD] pt-3 flex justify-between items-center">
            <span className="text-sm font-bold text-[#1F2226]">Total</span>
            <span className="text-base font-mono font-black text-[#C83214]">
              {formatCurrency(order.total_amount)}
            </span>
          </div>

          {order.notes && (
            <div className="pt-2 border-t border-[#F0EDE7]">
              <p className="text-[9px] font-mono uppercase text-[#8C7A6B] font-bold">
                Order notes
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1">{order.notes}</p>
            </div>
          )}
        </section>

        {/* Cash settlement */}
        <section className="bg-[#FFFDF8] border border-[#ECE7E1] rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <Banknote size={17} className="text-emerald-700" />
            <h4 className="text-xs font-bold text-[#1F2226]">Cash payment</h4>
          </div>

          <p className="text-[10px] text-[#6B7280] mt-2 leading-relaxed">
            The consolidated bill will be given to the host. Payment will be
            collected in cash by the restaurant.
          </p>
        </section>
      </div>

      <div className="p-5 bg-white border-t border-[#E8E5DD]">
        <button
          type="button"
          onClick={onClose}
          className="btn-primary w-full py-4 uppercase text-xs tracking-wider"
        >
          Continue browsing
        </button>
      </div>
    </div>
  );
}
