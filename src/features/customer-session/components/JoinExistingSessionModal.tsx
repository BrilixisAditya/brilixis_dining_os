import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  UsersRound,
  X,
} from "lucide-react";

interface JoinExistingSessionModalProps {
  isOpen: boolean;
  restaurantName: string;
  tableNumber: string;
  isJoining: boolean;
  error?: string | null;
  onJoin: () => void | Promise<void>;
  onContinueBrowsing: () => void;
}

export function JoinExistingSessionModal({
  isOpen,
  restaurantName,
  tableNumber,
  isJoining,
  error,
  onJoin,
  onContinueBrowsing,
}: JoinExistingSessionModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-[#171717]/55 backdrop-blur-[3px]"
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-session-title"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative w-full max-w-[390px] bg-[#FAF9F6] rounded-[1.75rem] shadow-2xl overflow-hidden border border-white/70"
          >
            {/* Top accent */}
            <div className="h-1.5 bg-[#C83214]" />

            <div className="p-6 sm:p-7">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onContinueBrowsing}
                  disabled={isJoining}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#8C7A6B] hover:bg-[#ECE7E1] transition-colors disabled:opacity-40"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-[1.4rem] bg-[#C83214]/10 border border-[#C83214]/10 flex items-center justify-center text-[#C83214] mb-5">
                  <UsersRound size={29} strokeWidth={1.8} />
                </div>

                <span className="text-[9px] font-mono uppercase tracking-[0.2em] font-bold text-[#C83214]">
                  Shared dining experience
                </span>

                <h2
                  id="join-session-title"
                  className="text-xl font-display font-black text-[#1F2226] mt-2"
                >
                  Table session already active
                </h2>

                <p className="text-xs text-[#6B7280] leading-relaxed mt-2 max-w-[290px]">
                  Someone has already started a group order at this table. Join
                  the group to add your own items and follow the order progress.
                </p>
              </div>

              {/* Session information */}
              <div className="mt-6 p-4 bg-white rounded-2xl border border-[#E8E5DD] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-[#8C7A6B]">
                    Restaurant
                  </span>
                  <span className="text-xs font-bold text-[#1F2226] text-right">
                    {restaurantName}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-[#8C7A6B]">
                    Table
                  </span>
                  <span className="text-sm font-mono font-bold text-[#1F2226]">
                    {tableNumber}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-[#8C7A6B]">
                    Session
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full">
                    <CheckCircle2 size={11} />
                    Active
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-700 text-[11px] leading-relaxed"
                >
                  {error}
                </div>
              )}

              {/* Actions */}
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => void onJoin()}
                  disabled={isJoining}
                  className="btn-primary w-full py-4 px-5 uppercase text-xs tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isJoining ? (
                    <>
                      <LoaderCircle size={15} className="animate-spin" />
                      Joining session...
                    </>
                  ) : (
                    <>
                      Join Group Order
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onContinueBrowsing}
                  disabled={isJoining}
                  className="w-full py-3 text-[10px] uppercase font-mono tracking-wider font-bold text-[#6B7280] hover:text-[#C83214] transition-colors disabled:opacity-40"
                >
                  Continue as Menu Viewer
                </button>
              </div>

              <p className="text-[9px] text-[#A8A29E] text-center leading-relaxed mt-4">
                Joining does not require OTP verification. Your access is
                limited to this dining session.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
