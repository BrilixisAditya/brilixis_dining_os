import React from "react";
import { motion } from "motion/react";
import {
  User,
  Phone,
  Mail,
  Building,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

interface CustomerDetailsFormProps {
  custName: string;
  setCustName: (value: string) => void;

  custPhone: string;
  setCustPhone: (value: string) => void;

  custEmail: string;
  setCustEmail: (value: string) => void;

  custGstin: string;
  setCustGstin: (value: string) => void;

  companyName: string;
  setCompanyName: (value: string) => void;

  isBusiness: boolean;
  setIsBusiness: (value: boolean) => void;

  formError: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  onBack: () => void;
}

export const CustomerDetailsForm: React.FC<CustomerDetailsFormProps> = ({
  custName,
  setCustName,
  custPhone,
  setCustPhone,
  custEmail,
  setCustEmail,
  custGstin,
  setCustGstin,
  companyName,
  setCompanyName,
  isBusiness,
  setIsBusiness,
  formError,
  onSubmit,
  onBack,
}) => {
  return (
    <form
      onSubmit={onSubmit}
      className="flex-1 flex flex-col justify-between p-6 bg-white overflow-y-auto no-scrollbar"
      id="checkout-details-form"
    >
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-display font-black text-[#2D2D2D] tracking-tight">
            Tableside Verification
          </h3>
          <p className="text-xs text-[#6B7280] leading-relaxed mt-1">
            Provide contact and billing information below to authenticate OTP
            security and generate your custom GST invoice.
          </p>
        </div>

        {formError && (
          <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 text-[11px] rounded-xl flex items-center gap-2">
            <AlertCircle size={13} className="flex-none" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Customer name */}
          <div>
            <label className="text-[9px] font-mono text-[#6B7280] uppercase font-bold tracking-wider block mb-1.5">
              Diner Name *
            </label>

            <div className="relative">
              <User
                size={13}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />

              <input
                type="text"
                placeholder="Your Name (e.g. Aditya Darji)"
                required
                value={custName}
                onChange={(event) => setCustName(event.target.value)}
                className="input-field pl-10 pr-4 py-3.5 text-xs font-display"
              />
            </div>
          </div>

          {/* Contact number */}
          <div>
            <label className="text-[9px] font-mono text-[#6B7280] uppercase font-bold tracking-wider block mb-1.5">
              WhatsApp / Contact Number *
            </label>

            <div className="relative">
              <Phone
                size={13}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />

              <input
                type="tel"
                placeholder="10-digit number (e.g. 9876543210)"
                required
                maxLength={10}
                value={custPhone}
                onChange={(event) =>
                  setCustPhone(event.target.value.replace(/\D/g, ""))
                }
                className="input-field pl-10 pr-4 py-3.5 text-xs font-display"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="text-[9px] font-mono text-[#6B7280] uppercase font-bold tracking-wider block mb-1.5">
              Email Address *
            </label>

            <div className="relative">
              <Mail
                size={13}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />

              <input
                type="email"
                placeholder="yourname@domain.com"
                required
                value={custEmail}
                onChange={(event) => setCustEmail(event.target.value)}
                className="input-field pl-10 pr-4 py-3.5 text-xs font-display"
              />
            </div>
          </div>

          {/* Corporate billing option */}
          <div className="pt-2 border-t border-[#ECE7E1]">
            <label className="flex items-center gap-2.5 cursor-pointer py-1 select-none">
              <input
                type="checkbox"
                checked={isBusiness}
                onChange={(event) => setIsBusiness(event.target.checked)}
                className="rounded text-[#E76F51] focus:ring-[#E76F51] h-3.5 w-3.5 accent-[#E76F51]"
              />

              <span className="text-[10px] font-mono font-bold text-[#2D2D2D] uppercase tracking-wider">
                Claim Corporate GST (B2B Billing)
              </span>
            </label>
          </div>

          {/* Conditional GST fields */}
          {isBusiness && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="space-y-4 pt-1"
            >
              <div>
                <label className="text-[9px] font-mono text-[#6B7280] uppercase font-bold tracking-wider block mb-1.5">
                  Company GSTIN *
                </label>

                <div className="relative">
                  <Building
                    size={13}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
                  />

                  <input
                    type="text"
                    placeholder="15-character GSTIN (e.g. 27AAPCH1234F1Z5)"
                    maxLength={15}
                    required={isBusiness}
                    value={custGstin}
                    onChange={(event) =>
                      setCustGstin(event.target.value.toUpperCase())
                    }
                    className="input-field pl-10 pr-4 py-3.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-mono text-[#6B7280] uppercase font-bold tracking-wider block mb-1.5">
                  Registered Company Name *
                </label>

                <div className="relative">
                  <Building
                    size={13}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280]"
                  />

                  <input
                    type="text"
                    placeholder="e.g. Acme Hospitality Pvt Ltd"
                    required={isBusiness}
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                    className="input-field pl-10 pr-4 py-3.5 text-xs font-display"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Form actions */}
      <div className="pt-6 border-t border-[#ECE7E1] bg-white mt-4">
        <button
          type="submit"
          className="btn-primary w-full py-4 uppercase text-xs tracking-wider flex justify-center items-center gap-2"
        >
          Authenticate with One-Time Pin
          <ArrowRight size={13} />
        </button>

        <button
          type="button"
          onClick={onBack}
          className="w-full text-center text-[10px] font-mono uppercase tracking-wider text-[#6B7280] hover:text-[#E76F51] mt-3.5 cursor-pointer"
        >
          Back to Summary
        </button>
      </div>
    </form>
  );
};

export default CustomerDetailsForm;
