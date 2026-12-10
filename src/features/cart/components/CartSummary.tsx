import { ArrowRight } from "lucide-react";

interface CartSummaryProps {
  subtotal: number;
  taxAndService: number;
  grandTotal: number;
  canPlaceOrder: boolean;
  onPlaceOrder: () => void;
  isSubmitting?: boolean;
  placeOrderLabel?: string;
}

export function CartSummary({
  subtotal,
  taxAndService,
  grandTotal,
  canPlaceOrder,
  onPlaceOrder,
  isSubmitting = false,
  placeOrderLabel = "Place Order",
}: CartSummaryProps) {
  return (
    <div
      className="p-6 bg-white border-t border-[#ECE7E1]"
      id="cart-billing-footer"
    >
      <div className="space-y-2 mb-4">
        <div className="flex justify-between items-center text-xs text-[#6B7280]">
          <span>Dining Subtotal</span>
          <span className="font-mono text-[#2D2D2D]">₹{subtotal}</span>
        </div>

        <div className="flex justify-between items-center text-xs text-[#6B7280]">
          <span>GST & Hospitality Fee (18%)</span>
          <span className="font-mono text-[#2D2D2D]">
            ₹{Math.round(taxAndService)}
          </span>
        </div>

        <div className="flex justify-between items-center pt-2.5 border-t border-[#ECE7E1]">
          <span className="text-sm font-display font-extrabold text-[#2D2D2D]">
            Total Amount
          </span>

          <span className="text-lg font-mono font-black text-[#E76F51]">
            ₹{Math.round(grandTotal)}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onPlaceOrder}
        disabled={!canPlaceOrder || isSubmitting}
        className="btn-primary w-full py-4 px-6 uppercase text-xs tracking-wider flex items-center justify-center gap-2"
        id="place-order-cta"
      >
        {isSubmitting ? "Submitting..." : placeOrderLabel}
        {!isSubmitting && <ArrowRight size={14} />}
      </button>
    </div>
  );
}
