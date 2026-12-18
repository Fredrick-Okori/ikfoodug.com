"use client";

import { useState, useEffect, useRef } from "react";
import { X, Loader2, CheckCircle2 } from "lucide-react";
import { useRegion } from "./RegionProvider";
import { setSmoothScrollPaused } from "./SmoothScroll";

interface Props {
  open: boolean;
  onClose: () => void;
}

const countries = [
  "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria",
  "Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan",
  "Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia",
  "Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo (DRC)","Congo (Republic)",
  "Costa Rica","Croatia","Cuba","Cyprus","Czech Republic","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador",
  "Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France",
  "Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau",
  "Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland",
  "Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan",
  "Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar",
  "Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia",
  "Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal",
  "Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan",
  "Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar",
  "Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","São Tomé and Príncipe","Saudi Arabia",
  "Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa",
  "South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan",
  "Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan",
  "Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City",
  "Venezuela","Vietnam","Yemen","Zambia","Zimbabwe",
];

const products = [
  "Grade A Vanilla Beans",
  "Grade B Vanilla Beans",
  "Vanilla Powder",
  "Split Beans",
  "Vanilla Paste",
  "Vanilla Caviar",
  "Fresh Green Beans",
];

const initialForm = {
  name: "",
  email: "",
  phone: "",
  country: "",
  product: "",
  isSample: false,
  quantity: "",
  unit: "kg",
  dateNeeded: "",
};

export default function OrderDrawer({ open, onClose }: Props) {
  const region = useRegion();
  const regionForm = { ...initialForm, country: region.orderCountry, unit: region.units[0] };
  const [form, setForm] = useState(regionForm);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sendError, setSendError] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof initialForm, string>>>({});
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSmoothScrollPaused(open);
    if (open) {
      document.body.style.overflow = "hidden";
      setTimeout(() => firstInput.current?.focus(), 300);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      setSmoothScrollPaused(false);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setTimeout(() => { setForm(regionForm); setSubmitted(false); }, 400);
    }
  }, [open]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  };

  const set = (field: keyof Omit<typeof initialForm, "isSample">) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const e: Partial<Record<keyof typeof initialForm, string>> = {};
    if (!form.name.trim())     e.name      = "Full name is required.";
    if (!form.email.trim())    e.email     = "Email address is required.";
    if (!form.phone.trim())    e.phone     = "Contact number is required.";
    if (!form.country)         e.country   = "Please select your country.";
    if (!form.product)         e.product   = "Please select a product.";
    if (!form.quantity.trim()) e.quantity  = "Quantity is required.";
    if (!form.dateNeeded)      e.dateNeeded = "Please select a date needed.";
    return e;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSendError("");
    setSubmitting(true);
    // Saved and emailed to the IK Food inbox by app/api/orders.
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, region: region.code, website: honeypot.current?.value ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setSubmitted(true);
      else setSendError(data.error || "We couldn't send your order. Please try again.");
    } catch {
      setSendError(`We couldn't send your order. Please check your connection, or email ${region.email}.`);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-transparent transition-all";
  const labelCls = "block text-sm font-bold text-white/60 mb-1.5";

  return (
    <div
      className={`fixed inset-0 z-[70] transition-all duration-300 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      role="dialog"
      aria-modal="true"
      aria-label="Place an order"
      onKeyDown={handleKey}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer — slides in from the left */}
      <div
        className={`absolute top-0 right-0 h-full w-full max-w-[420px] bg-forest-950 shadow-2xl flex flex-col transition-transform duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-8 pt-8 pb-5 border-b border-white/8 shrink-0">
          <div>
            <p className="text-sm font-bold text-gold-400 mb-1">{region.name}</p>
            <h2 className="text-3xl font-extrabold tracking-[-0.04em] text-cream">Place an order</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-8 py-7">
          {submitted ? (
            <div className="flex flex-col items-center text-center py-12 gap-4">
              <CheckCircle2 className="w-14 h-14 text-gold-400" />
              <h3 className="text-2xl font-extrabold tracking-[-0.03em] text-white">Order request sent</h3>
              <p className="text-white/50 text-sm leading-relaxed max-w-xs">
                Thank you, {form.name}. Our team will review your request and
                contact you at <span className="text-white/80">{form.email}</span> within 24 hours.
              </p>
              <button onClick={onClose} className="btn-gold mt-2 px-8">
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Spam trap: hidden from people, often filled in by bots. */}
              <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
              <div>
                <label htmlFor="order-name" className={labelCls}>Full Name</label>
                <input
                  ref={firstInput}
                  id="order-name"
                  type="text"
                  placeholder="Israel Kaweesa"
                  value={form.name}
                  onChange={set("name")}
                  className={`${inputCls} ${errors.name ? "border-red-500" : ""}`}
                />
                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="order-email" className={labelCls}>Email Address</label>
                <input
                  id="order-email"
                  type="email"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={set("email")}
                  className={`${inputCls} ${errors.email ? "border-red-500" : ""}`}
                />
                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="order-phone" className={labelCls}>Contact Number</label>
                <input
                  id="order-phone"
                  type="tel"
                  placeholder="+1 555 000 0000"
                  value={form.phone}
                  onChange={set("phone")}
                  className={`${inputCls} ${errors.phone ? "border-red-500" : ""}`}
                />
                {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="order-country" className={labelCls}>Country</label>
                <select
                  id="order-country"
                  value={form.country}
                  onChange={set("country")}
                  className={`${inputCls} cursor-pointer bg-forest-900 ${errors.country ? "border-red-500" : ""}`}
                >
                  <option value="" disabled>Select your country…</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {errors.country && <p className="text-red-400 text-xs mt-1">{errors.country}</p>}
              </div>

              <div>
                <label htmlFor="order-product" className={labelCls}>Product</label>
                <select
                  id="order-product"
                  value={form.product}
                  onChange={set("product")}
                  className={`${inputCls} cursor-pointer bg-forest-900 ${errors.product ? "border-red-500" : ""}`}
                >
                  <option value="" disabled>Select a product…</option>
                  {products.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {errors.product && <p className="text-red-400 text-xs mt-1">{errors.product}</p>}
              </div>

              <div>
                <p className={labelCls}>Order Type</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, isSample: false }))}
                    className={`px-5 py-2 rounded-full text-sm font-medium transition-all border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
                      !form.isSample
                        ? "bg-gold-400 text-forest-950 border-gold-400"
                        : "bg-transparent text-white/50 border-white/15 hover:border-white/30 hover:text-white/80"
                    }`}
                  >
                    Full Order
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, isSample: true }))}
                    className={`px-5 py-2 rounded-full text-sm font-medium transition-all border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${
                      form.isSample
                        ? "bg-gold-400 text-forest-950 border-gold-400"
                        : "bg-transparent text-white/50 border-white/15 hover:border-white/30 hover:text-white/80"
                    }`}
                  >
                    Sample Request
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="order-quantity" className={labelCls}>Quantity of Vanilla</label>
                <div className="flex gap-2">
                  <input
                    id="order-quantity"
                    type="number"
                    min="1"
                    placeholder="500"
                    value={form.quantity}
                    onChange={set("quantity")}
                    className={`${inputCls} flex-[3] ${errors.quantity ? "border-red-500" : ""}`}
                  />
                  <select
                    value={form.unit}
                    onChange={set("unit")}
                    className={`${inputCls} flex-[1] cursor-pointer bg-forest-900`}
                  >
                    {region.units.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                {errors.quantity && <p className="text-red-400 text-xs mt-1">{errors.quantity}</p>}
              </div>

              <div>
                <label htmlFor="order-date" className={labelCls}>Date Needed</label>
                <input
                  id="order-date"
                  type="date"
                  value={form.dateNeeded}
                  onChange={set("dateNeeded")}
                  min={new Date().toISOString().split("T")[0]}
                  className={`${inputCls} [color-scheme:dark] ${errors.dateNeeded ? "border-red-500" : ""}`}
                />
                {errors.dateNeeded && <p className="text-red-400 text-xs mt-1">{errors.dateNeeded}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-gold w-full justify-center py-3.5 mt-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending…
                  </>
                ) : (
                  "Submit order request"
                )}
              </button>

              {sendError && <p role="alert" className="text-center text-sm text-red-400">{sendError}</p>}

              <p className="text-center text-white/25 text-xs pb-4">
                Our team will follow up within 24 hours.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
