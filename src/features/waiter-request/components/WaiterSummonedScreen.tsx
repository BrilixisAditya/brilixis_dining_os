import React from "react";
import { motion } from "motion/react";
import { BellRing } from "lucide-react";

import type { WaiterRequest } from "@/src/types/types";

interface WaiterSummonedScreenProps {
  tableNumber: string;
  waiterRequest: WaiterRequest | null;
  onDismiss: () => void;
}

export const WaiterSummonedScreen: React.FC<WaiterSummonedScreenProps> = ({
  tableNumber,
  waiterRequest,
  onDismiss,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white"
      id="waiter-assigned-order-screen"
    >
      <div className="w-18 h-18 rounded-full bg-[#E76F51]/10 border border-[#E76F51]/20 flex items-center justify-center text-[#E76F51] mb-6 relative">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 3 }}
        >
          <BellRing size={32} className="animate-pulse" />
        </motion.div>

        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-500 rounded-full border-2 border-white animate-ping" />
      </div>

      <h3 className="text-2xl font-display font-bold text-[#2D2D2D] tracking-tight mb-2">
        Steward Summoned!
      </h3>

      <p className="text-xs text-[#6B7280] leading-relaxed max-w-xs mb-6">
        Our service partner is making their way to{" "}
        <span className="font-bold text-[#2D2D2D] underline decoration-[#E76F51]">
          Table {tableNumber.toString().padStart(2, "0")}
        </span>
        , holding your draft items summary for customizations and kitchen
        routing.
      </p>

      {/* Existing simulated waiter status display */}
      <div className="w-full bg-[#FFFDF8] border border-[#ECE7E1] rounded-2xl p-4 text-left space-y-2.5 mb-8 shadow-brilixis-sm">
        <div className="text-[9px] font-mono font-bold text-[#6B7280] uppercase tracking-wider">
          Tableside Pager Status
        </div>

        <div className="flex justify-between items-center text-xs">
          <span className="text-[#6B7280]">Assigned Steward</span>

          <span
            className="font-mono font-bold text-[#2D2D2D]"
            id="live-steward-name"
          >
            {waiterRequest?.waiterName || "Table Host (En-route)"}
          </span>
        </div>

        <div className="flex justify-between items-center text-xs">
          <span className="text-[#6B7280]">Estimated Wait Time</span>

          <span
            className="font-mono font-bold text-[#E76F51]"
            id="live-steward-eta"
          >
            {waiterRequest?.etaString || "30 Seconds"}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="btn-primary w-full py-4 uppercase text-xs tracking-wider"
        id="order-waiter-confirmed-ok"
      >
        Return to Menu
      </button>
    </motion.div>
  );
};

export default WaiterSummonedScreen;
