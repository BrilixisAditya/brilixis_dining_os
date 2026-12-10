import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  KeyRound,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import type { CartItem } from "@/src/features/cart/types/cart.types";

import { createGroupOrder } from "@/src/features/cart/services/cart.service";

import { getApiErrorMessage } from "@/src/services/api/client";

import {
  requestCustomerOtp,
  verifyCustomerOtp,
  type CustomerOtpRequestResult,
  type DiningSessionCredentials,
} from "@/src/services/customer/dining_session_auth.service";

interface HostVerificationFlowProps {
  restaurantId: string;
  diningSessionId: string;
  cartItems: CartItem[];
  credentials: DiningSessionCredentials | null;
  onCredentialsChange: (credentials: DiningSessionCredentials) => void;
  onOrderPlaced: () => void;
  onBack: () => void;
}

type VerificationStep =
  | "details"
  | "otp"
  | "ready"
  | "submitting"
  | "retry"
  | "existing_host"
  | "guest";

function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function HostVerificationFlow({
  restaurantId,
  diningSessionId,
  cartItems,
  credentials,
  onCredentialsChange,
  onOrderPlaced,
  onBack,
}: HostVerificationFlowProps) {
  const [step, setStep] = useState<VerificationStep>(() => {
    if (credentials?.role === "guest") return "guest";

    if (credentials?.role === "host") {
      return credentials.hostReservationToken ? "ready" : "existing_host";
    }

    return "details";
  });

  const [customerName, setCustomerName] = useState(
    credentials?.customerName ?? "",
  );

  const [mobileNo, setMobileNo] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [otpRequest, setOtpRequest] = useState<CustomerOtpRequestResult | null>(
    null,
  );

  const [resendCountdown, setResendCountdown] = useState(0);

  const [verifiedCredentials, setVerifiedCredentials] =
    useState<DiningSessionCredentials | null>(
      credentials?.role === "host" ? credentials : null,
    );

  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Countdown uses the server-provided resend cooldown.
  useEffect(() => {
    if (resendCountdown <= 0) return;

    const timer = window.setTimeout(() => {
      setResendCountdown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  const normalizedMobileNo = mobileNo.replace(/\D/g, "");

  const submitFirstOrder = async (authorization: DiningSessionCredentials) => {
    if (authorization.role !== "host" || !authorization.hostReservationToken) {
      setError(
        "The host reservation is missing or expired. Please verify your mobile number again.",
      );
      setStep("retry");
      return;
    }

    if (cartItems.length === 0) {
      setError("Your cart is empty. Add items before placing an order.");
      setStep("retry");
      return;
    }

    setError(null);
    setStep("submitting");

    try {
      const response = await createGroupOrder(cartItems, {
        restaurantId,
        diningSessionId,
        accessToken: authorization.accessToken,
        hostReservationToken: authorization.hostReservationToken,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Unable to submit the first group order.",
        );
      }

      // Clear the cart and refresh the shared order only after confirmed success.
      onOrderPlaced();
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Your verification succeeded, but we could not submit the order.",
        ),
      );

      // Preserve verified credentials and cart for retry.
      setStep("retry");
    }
  };

  const handleRequestOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (normalizedMobileNo.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsBusy(true);

    try {
      const result = await requestCustomerOtp({
        restaurantId,
        diningSessionId,
        mobileNo: normalizedMobileNo,
        customerName: customerName.trim(),
        email: email.trim() || undefined,
      });

      setOtpRequest(result);
      setResendCountdown(result.resendAfterSeconds);
      setOtp("");
      setStep("otp");
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to request the verification code.",
        ),
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCountdown > 0 || isBusy) return;

    setError(null);
    setIsBusy(true);

    try {
      const result = await requestCustomerOtp({
        restaurantId,
        diningSessionId,
        mobileNo: normalizedMobileNo,
        customerName: customerName.trim(),
        email: email.trim() || undefined,
        hostReservationToken: otpRequest?.hostReservationToken,
      });

      setOtpRequest(result);
      setResendCountdown(result.resendAfterSeconds);
      setOtp("");
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Unable to resend the verification code.",
        ),
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the complete six-digit verification code.");
      return;
    }

    setIsBusy(true);

    try {
      const result = await verifyCustomerOtp({
        restaurantId,
        diningSessionId,
        mobileNo: normalizedMobileNo,
        otp,
        hostReservationToken: otpRequest?.hostReservationToken,
      });

      setVerifiedCredentials(result.credentials);
      onCredentialsChange(result.credentials);

      // Successful verification automatically submits the first order.
      await submitFirstOrder(result.credentials);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "The verification code is invalid or expired.",
        ),
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleRetryOrder = () => {
    if (verifiedCredentials) {
      void submitFirstOrder(verifiedCredentials);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-white">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 22 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -22 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="flex-1 flex flex-col p-6"
        >
          {step === "details" && (
            <form
              onSubmit={handleRequestOtp}
              className="flex-1 flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-[#E76F51]/10 text-[#E76F51] flex items-center justify-center mb-4">
                    <ShieldCheck size={21} />
                  </div>

                  <h3 className="text-lg font-display font-black text-[#2D2D2D]">
                    Almost there!
                  </h3>

                  <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
                    Enter your contact details to verify the person starting
                    this table's first group order.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-[11px] rounded-xl"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6B7280] block mb-1.5">
                    Customer name
                  </label>

                  <input
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    maxLength={120}
                    required
                    className="w-full p-3.5 text-sm bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl outline-none focus:border-[#E76F51]"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6B7280] block mb-1.5">
                    Mobile number
                  </label>

                  <div className="flex items-center gap-2">
                    <span className="px-3.5 py-3.5 bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl text-sm font-mono text-[#6B7280]">
                      +91
                    </span>

                    <input
                      type="tel"
                      inputMode="numeric"
                      value={mobileNo}
                      onChange={(event) =>
                        setMobileNo(
                          event.target.value.replace(/\D/g, "").slice(0, 10),
                        )
                      }
                      placeholder="10-digit mobile number"
                      autoComplete="tel-national"
                      maxLength={10}
                      required
                      className="flex-1 min-w-0 p-3.5 text-sm bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl outline-none focus:border-[#E76F51]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6B7280] block mb-1.5">
                    Email address{" "}
                    <span className="font-normal">(optional)</span>
                  </label>

                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    maxLength={255}
                    className="w-full p-3.5 text-sm bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl outline-none focus:border-[#E76F51]"
                  />
                </div>
              </div>

              <div className="pt-6 mt-8 border-t border-[#ECE7E1] space-y-3">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="btn-primary w-full py-4 uppercase text-xs tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isBusy ? (
                    <>
                      <LoaderCircle size={15} className="animate-spin" />
                      Requesting code...
                    </>
                  ) : (
                    <>
                      Continue to verification
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onBack}
                  disabled={isBusy}
                  className="w-full text-center text-[10px] font-mono uppercase tracking-wider text-[#6B7280] hover:text-[#E76F51]"
                >
                  <ArrowLeft size={11} className="inline mr-1" />
                  Back to cart
                </button>
              </div>
            </form>
          )}

          {step === "otp" && (
            <form
              onSubmit={handleVerifyOtp}
              className="flex-1 flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-[#E76F51]/10 text-[#E76F51] flex items-center justify-center mb-4">
                    <KeyRound size={21} />
                  </div>

                  <h3 className="text-lg font-display font-black text-[#2D2D2D]">
                    Verify your mobile number
                  </h3>

                  <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
                    Enter the six-digit verification code requested for{" "}
                    <strong className="text-[#2D2D2D] font-mono">
                      +91 {normalizedMobileNo}
                    </strong>
                    .
                  </p>
                </div>

                {otpRequest?.message && (
                  <div className="p-3 bg-[#FFFDF8] border border-[#ECE7E1] text-[#6B7280] text-[10px] rounded-xl leading-relaxed">
                    {otpRequest.message}
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-[11px] rounded-xl"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6B7280] block mb-2">
                    Six-digit verification code
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="••••••"
                    maxLength={6}
                    value={otp}
                    onChange={(event) =>
                      setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    required
                    className="w-full text-center font-mono text-2xl font-black tracking-[0.55em] bg-[#FFFDF8] border border-[#ECE7E1] rounded-xl py-4 placeholder-neutral-300 focus:outline-none focus:border-[#E76F51] text-[#2D2D2D]"
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#6B7280]">
                  <span className="flex items-center gap-1.5">
                    <Clock3 size={12} />
                    {otpRequest
                      ? `Code valid for ${Math.ceil(otpRequest.expiresInSeconds / 60)} minute(s)`
                      : "Verification code requested"}
                  </span>

                  <button
                    type="button"
                    onClick={() => void handleResendOtp()}
                    disabled={resendCountdown > 0 || isBusy}
                    className="font-bold text-[#E76F51] disabled:text-[#A8A29E] disabled:cursor-not-allowed"
                  >
                    {resendCountdown > 0
                      ? `Resend in ${formatCountdown(resendCountdown)}`
                      : "Resend code"}
                  </button>
                </div>
              </div>

              <div className="pt-6 mt-8 border-t border-[#ECE7E1] space-y-3">
                <button
                  type="submit"
                  disabled={isBusy || otp.length !== 6}
                  className="btn-primary w-full py-4 uppercase text-xs tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isBusy ? (
                    <>
                      <LoaderCircle size={15} className="animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify & Place Order
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("details");
                  }}
                  disabled={isBusy}
                  className="w-full text-center text-[10px] font-mono uppercase tracking-wider text-[#6B7280] hover:text-[#E76F51]"
                >
                  <ArrowLeft size={11} className="inline mr-1" />
                  Change contact details
                </button>
              </div>
            </form>
          )}

          {step === "ready" && credentials?.role === "host" && (
            <div className="flex-1 flex flex-col justify-between">
              <div className="text-center my-auto">
                <CheckCircle2
                  size={42}
                  className="text-emerald-600 mx-auto mb-4"
                />

                <h3 className="text-lg font-display font-black text-[#2D2D2D]">
                  You're already verified
                </h3>

                <p className="text-xs text-[#6B7280] mt-2 leading-relaxed">
                  Your host verification is valid for this dining session.
                  Continue to submit the first group order.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void submitFirstOrder(credentials)}
                className="btn-primary w-full py-4 uppercase text-xs tracking-wider"
              >
                Place Order
              </button>
            </div>
          )}

          {step === "submitting" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <LoaderCircle
                size={36}
                className="text-[#E76F51] animate-spin mb-4"
              />

              <h3 className="text-base font-display font-black text-[#2D2D2D]">
                Submitting your order
              </h3>

              <p className="text-xs text-[#6B7280] mt-2">
                Please keep this screen open while we confirm your order.
              </p>
            </div>
          )}

          {step === "retry" && (
            <div className="flex-1 flex flex-col justify-between">
              <div className="my-auto text-center">
                <ShieldCheck
                  size={38}
                  className="text-emerald-600 mx-auto mb-4"
                />

                <h3 className="text-lg font-display font-black text-[#2D2D2D]">
                  Mobile number verified
                </h3>

                <p className="text-xs text-[#6B7280] mt-2 leading-relaxed">
                  Your cart has been preserved. We couldn't confirm the first
                  order submission.
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-[11px] rounded-xl text-left"
                  >
                    {error}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleRetryOrder}
                  disabled={!verifiedCredentials}
                  className="btn-primary w-full py-4 uppercase text-xs tracking-wider disabled:opacity-50"
                >
                  Retry Place Order
                </button>

                <button
                  type="button"
                  onClick={onBack}
                  className="w-full text-center text-[10px] font-mono uppercase tracking-wider text-[#6B7280] hover:text-[#E76F51]"
                >
                  Back to cart
                </button>
              </div>
            </div>
          )}

          {step === "existing_host" && (
            <div className="flex-1 flex flex-col justify-center text-center">
              <CheckCircle2
                size={38}
                className="text-emerald-600 mx-auto mb-4"
              />

              <h3 className="text-lg font-display font-black text-[#2D2D2D]">
                Host already verified
              </h3>

              <p className="text-xs text-[#6B7280] mt-2 leading-relaxed">
                This device already has host access, but the first-order
                reservation is no longer available. We must load the existing
                group order instead of creating a second one.
              </p>

              <button
                type="button"
                onClick={onBack}
                className="btn-primary w-full py-4 mt-8 uppercase text-xs tracking-wider"
              >
                Back to cart
              </button>
            </div>
          )}

          {step === "guest" && (
            <div className="flex-1 flex flex-col justify-center text-center">
              <CheckCircle2
                size={38}
                className="text-emerald-600 mx-auto mb-4"
              />

              <h3 className="text-lg font-display font-black text-[#2D2D2D]">
                You're already a guest
              </h3>

              <p className="text-xs text-[#6B7280] mt-2 leading-relaxed">
                Guest participants add items to the existing group order. They
                cannot create a second first order for this table.
              </p>

              <button
                type="button"
                onClick={onBack}
                className="btn-primary w-full py-4 mt-8 uppercase text-xs tracking-wider"
              >
                Back to cart
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
