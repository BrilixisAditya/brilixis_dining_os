import React from "react";
import { KeyRound } from "lucide-react";

interface OtpVerificationFormProps {
  custPhone: string;
  otpCode: string;
  setOtpCode: (value: string) => void;
  formError: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  onBack: () => void;
}

export const OtpVerificationForm: React.FC<OtpVerificationFormProps> = ({
  custPhone,
  otpCode,
  setOtpCode,
  formError,
  onSubmit,
  onBack,
}) => {
  return (
    <form
      onSubmit={onSubmit}
      className="flex-1 flex flex-col justify-between p-6 bg-white"
      id="checkout-otp-form"
    >
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-display font-black text-[#2D2D2D] tracking-tight flex items-center gap-1.5">
            <KeyRound size={16} className="text-[#E76F51]" />
            SMS Verification PIN
          </h3>

          <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
            A visual OTP was dispatched to your contact{" "}
            <span className="font-bold text-[#2D2D2D] font-mono">
              +91 {custPhone}
            </span>
            .
          </p>
        </div>

        {/* Existing mock test-mode instructions.
            Replace this when real OTP is integrated. */}
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] rounded-xl font-mono leading-relaxed">
          💡 <strong>TEST MODE PASSCODE:</strong> Enter any 4-digit code (e.g.{" "}
          <span className="underline font-bold">1234</span>) to authenticate.
        </div>

        {formError && (
          <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-[11px] rounded-xl">
            {formError}
          </div>
        )}

        <div>
          <label className="text-[9px] font-mono text-[#6B7280] uppercase font-bold tracking-wider block mb-1.5">
            4-Digit Code
          </label>

          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="••••"
            required
            maxLength={4}
            value={otpCode}
            onChange={(event) =>
              setOtpCode(event.target.value.replace(/\D/g, ""))
            }
            className="w-full text-center font-mono text-xl font-black tracking-[0.5em] bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl py-3 placeholder-neutral-300 focus:outline-none focus:border-[#E76F51] text-[#2D2D2D]"
          />
        </div>
      </div>

      <div className="pt-6 border-t border-[#ECE7E1] bg-white">
        <button
          type="submit"
          className="w-full bg-[#2D2D2D] hover:bg-black text-white py-4 rounded-2xl font-display font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer text-center shadow-brilixis-sm"
        >
          Confirm Verifier Pin
        </button>

        <button
          type="button"
          onClick={onBack}
          className="w-full text-center text-[10px] font-mono uppercase tracking-wider text-[#6B7280] hover:text-[#E76F51] mt-3.5 cursor-pointer"
        >
          Back to Details
        </button>
      </div>
    </form>
  );
};

export default OtpVerificationForm;
