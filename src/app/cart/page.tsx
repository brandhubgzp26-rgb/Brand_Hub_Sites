"use client";

import CustomerAuthModal from "@/components/CustomerAuthModal";
import { DELIVERY_CHARGE_PAISE, formatRupees, parseProductPrice } from "@/lib/orders";
import { readShoppingCart, ShoppingCartItem, writeShoppingCart } from "@/lib/shoppingCart";
import { parseProductSizes } from "@/lib/productSizes";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  MapPin,
  LockKeyhole,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type CustomerAddress = { id: string; label: string; name: string; phone: string; address: string; city: string; state: string; pincode: string; isDefault: boolean };
type Customer = { id: string; name: string; email: string; phone: string; address: string; city: string; state: string; pincode: string; addresses: CustomerAddress[] };
type AddressDraft = Omit<CustomerAddress, "id" | "isDefault"> & { isDefault: boolean };
type PlacedOrder = { id: string; orderNumber: string; totalAmount: string; paymentMethod: string; couponCode?: string; discountAmount?: string };
type AppliedCoupon = { code: string; discountType: "percentage" | "fixed"; discountValue: number; discountAmountPaise: number; subtotalPaise: number; totalPaise: number };
type RazorpayOrderResponse = { order_id: string; amount: number; currency: string; receipt: string; key_id: string };
type RazorpayPaymentResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayFailureResponse = { error?: { description?: string; reason?: string } };
type RazorpayCheckoutOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayPaymentResponse) => void | Promise<void>;
  modal: { ondismiss: () => void };
};
type RazorpayCheckoutInstance = {
  open: () => void;
  on: (event: "payment.failed", handler: (response: RazorpayFailureResponse) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}

function loadRazorpayCheckoutScript() {
  if (window.Razorpay) return Promise.resolve(true);
  const existingScript = document.querySelector<HTMLScriptElement>("script[data-razorpay-checkout]");
  if (existingScript?.dataset.loaded === "true") return Promise.resolve(Boolean(window.Razorpay));

  return new Promise<boolean>((resolve) => {
    const script = existingScript || document.createElement("script");
    const onLoad = () => {
      const loaded = Boolean(window.Razorpay);
      script.dataset.loaded = String(loaded);
      if (!loaded) script.remove();
      resolve(loaded);
    };
    const onError = () => {
      script.remove();
      resolve(false);
    };
    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
    if (!existingScript) {
      script.dataset.razorpayCheckout = "true";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }
  });
}

async function fetchCouponAvailability() {
  const response = await fetch("/api/user/coupons");
  if (response.status === 401) return false;
  if (!response.ok) throw new Error("Unable to check coupon availability.");
  const data = await response.json() as { available?: boolean };
  return data.available === true;
}

export default function CartPage() {
  const [items, setItems] = useState<ShoppingCartItem[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState("");
  const [loading, setLoading] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [codConfirmationOpen, setCodConfirmationOpen] = useState(false);
  const [couponAvailable, setCouponAvailable] = useState(false);
  const [couponEnabled, setCouponEnabled] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponToast, setCouponToast] = useState("");
  const [form, setForm] = useState({ customerName: "", phone: "", address: "", city: "", state: "", pincode: "", paymentMethod: "cod" });
  const [addressDraft, setAddressDraft] = useState<AddressDraft>({ label: "Home", name: "", phone: "", address: "", city: "", state: "", pincode: "", isDefault: false });

  useEffect(() => {
    const timer = window.setTimeout(() => setItems(readShoppingCart()), 0);
    const refreshCart = () => {
      setItems(readShoppingCart());
      setAppliedCoupon(null);
      setCouponError("");
      setCouponToast("");
    };
    window.addEventListener("brandhub-cart-changed", refreshCart);
    window.addEventListener("storage", refreshCart);
    const loadCustomer = async () => {
      try {
        const response = await fetch("/api/user/me");
        if (!response.ok) return;
        const data = await response.json();
        const user = data.user as Customer;
        void fetchCouponAvailability().then(setCouponAvailable).catch(() => setError("Unable to check coupon availability. Please refresh to try again."));
        const savedAddresses = user.addresses || [];
        const defaultAddress = savedAddresses.find((address) => address.isDefault) || savedAddresses[0];
        setCustomer(user);
        setAddresses(savedAddresses);
        setAddressDraft((previous) => ({ ...previous, name: user.name || "", phone: user.phone || "" }));
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.id);
          setForm((previous) => ({ ...previous, customerName: defaultAddress.name, phone: defaultAddress.phone, address: defaultAddress.address, city: defaultAddress.city, state: defaultAddress.state, pincode: defaultAddress.pincode }));
        } else {
          setAddressFormOpen(true);
        }
      } catch {
        setAddressError("Unable to load saved addresses. Please refresh and try again.");
      }
    };
    void loadCustomer();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("brandhub-cart-changed", refreshCart);
      window.removeEventListener("storage", refreshCart);
    };
  }, []);

  const totalPaise = useMemo(() => items.reduce((sum, item) => sum + (parseProductPrice(item.priceLabel) || 0) * item.quantity, 0), [items]);
  const deliveryChargePaise = items.length ? DELIVERY_CHARGE_PAISE : 0;
  const couponDiscountPaise = appliedCoupon?.discountAmountPaise ?? 0;
  const displayedSubtotalPaise = appliedCoupon?.subtotalPaise ?? totalPaise;
  const checkoutTotalPaise = appliedCoupon?.totalPaise ?? totalPaise + deliveryChargePaise;
  const updateCart = (next: ShoppingCartItem[]) => {
    setItems(next);
    writeShoppingCart(next);
    setAppliedCoupon(null);
    setCouponError("");
    setCouponToast("");
  };
  const applyCoupon = async () => {
    setCouponLoading(true);
    setCouponError("");
    setCouponToast("");
    try {
      const response = await fetch("/api/user/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode,
          items: items.map(({ productId, quantity, size, image }) => ({ productId, quantity, size, image })),
        }),
      });
      const data = await response.json() as { coupon?: Omit<AppliedCoupon, "subtotalPaise" | "totalPaise">; subtotalPaise?: number; totalPaise?: number; error?: string };
      if (!response.ok || !data.coupon) {
        setAppliedCoupon(null);
        setCouponError(data.error || "Unable to apply this coupon.");
        return;
      }
      if (typeof data.subtotalPaise !== "number" || typeof data.totalPaise !== "number") {
        setAppliedCoupon(null);
        setCouponError("Unable to confirm this coupon total. Please try again.");
        return;
      }
      setAppliedCoupon({ ...data.coupon, subtotalPaise: data.subtotalPaise, totalPaise: data.totalPaise });
      setCouponCode(data.coupon.code);
      setCouponToast(`Coupon applied — you saved ${formatRupees(data.coupon.discountAmountPaise)}.`);
    } catch {
      setAppliedCoupon(null);
      setCouponError("Unable to apply this coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  };

  useEffect(() => {
    if (!couponToast) return;
    const timer = window.setTimeout(() => setCouponToast(""), 4000);
    return () => window.clearTimeout(timer);
  }, [couponToast]);

  const selectAddress = (address: CustomerAddress) => {
    setSelectedAddressId(address.id);
    setForm((current) => ({ ...current, customerName: address.name, phone: address.phone, address: address.address, city: address.city, state: address.state, pincode: address.pincode }));
  };

  const saveAddress = async (event: FormEvent) => {
    event.preventDefault();
    if (!customer) { setAuthOpen(true); return; }
    setAddressSaving(true);
    setAddressError("");
    try {
      const response = await fetch("/api/user/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addressDraft),
      });
      const data = await response.json() as { address?: CustomerAddress; error?: string };
      const savedAddress = data.address;
      if (!response.ok || !savedAddress) {
        setAddressError(data.error || "Unable to save address.");
        return;
      }
      setAddresses((current) => [...current.map((address) => savedAddress.isDefault ? { ...address, isDefault: false } : address), savedAddress]);
      selectAddress(savedAddress);
      setAddressFormOpen(false);
      setAddressDraft({ label: "Home", name: customer.name, phone: customer.phone, address: "", city: "", state: "", pincode: "", isDefault: false });
    } catch {
      setAddressError("Unable to save address. Please try again.");
    } finally {
      setAddressSaving(false);
    }
  };

  const submitOrder = async (event: FormEvent) => {
    event.preventDefault();
    if (!customer) { setAuthOpen(true); return; }
    if (items.some((item) => !parseProductSizes(item.sizes).includes(item.size))) {
      setError("Choose an available size for every item before checkout.");
      return;
    }
    setLoading(true); setError("");
    try {
      const orderPayload = {
        items: items.map(({ productId, quantity, size, image }) => ({ productId, quantity, size, image })),
        couponCode: couponEnabled ? appliedCoupon?.code || "" : "",
        ...form,
      };
      if (form.paymentMethod === "razorpay") {
        if (!await loadRazorpayCheckoutScript() || !window.Razorpay) {
          setError("Unable to load Razorpay checkout. Please check your connection and try again.");
          return;
        }

        const createResponse = await fetch("/api/user/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderPayload),
        });
        const paymentOrder = await createResponse.json() as RazorpayOrderResponse & { error?: string };
        if (!createResponse.ok) {
          setError(paymentOrder.error || "Unable to start Razorpay checkout.");
          return;
        }

        let verificationStarted = false;
        const checkout = new window.Razorpay({
          key: paymentOrder.key_id,
          order_id: paymentOrder.order_id,
          amount: paymentOrder.amount,
          currency: paymentOrder.currency,
          name: "Brand Hub",
          description: `Order ${paymentOrder.receipt}`,
          prefill: { name: form.customerName, email: customer.email, contact: form.phone },
          theme: { color: "#0B3D91" },
          handler: async (payment) => {
            verificationStarted = true;
            try {
              const verifyResponse = await fetch("/api/user/razorpay/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...orderPayload, receipt: paymentOrder.receipt, ...payment }),
              });
              const result = await verifyResponse.json() as { order?: PlacedOrder; error?: string };
              if (!verifyResponse.ok || !result.order) {
                setError(result.error || `Payment received, but order confirmation failed. Contact support with payment ID ${payment.razorpay_payment_id}.`);
                return;
              }
              setOrder(result.order);
              updateCart([]);
            } catch {
              setError(`Payment received, but order confirmation failed. Contact support with payment ID ${payment.razorpay_payment_id}.`);
            } finally {
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              if (!verificationStarted) setError("Payment was cancelled. No order was placed.");
              setLoading(false);
            },
          },
        });
        checkout.on("payment.failed", (payment) => {
          setError(payment.error?.description || payment.error?.reason || "Payment failed. Please try again.");
          setLoading(false);
        });
        checkout.open();
        return;
      }

      const response = await fetch("/api/user/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Unable to place order."); return; }
      setOrder(data.order);
      setCodConfirmationOpen(data.order.paymentMethod === "cod");
      updateCart([]);
    } catch {
      setError("Unable to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[70vh] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {order ? (
          <section className="mx-auto max-w-xl rounded-3xl border border-emerald-100 bg-white p-7 text-center shadow-xl sm:p-10">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={28} /></span>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">Order placed</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-950">Thank you for your order</h1>
            <p className="mt-3 text-sm text-slate-500">Order number <strong className="text-slate-800">{order.orderNumber}</strong></p>
            <p className="mt-1 text-lg font-bold text-primary">{formatRupees(Math.round(Number(order.totalAmount) * 100))}</p>
            {Number(order.discountAmount || 0) > 0 && <p className="mt-2 text-sm font-semibold text-emerald-700">Coupon {order.couponCode} saved {formatRupees(Math.round(Number(order.discountAmount) * 100))}.</p>}
            {order.paymentMethod === "cod" && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">Your Cash on Delivery order is awaiting admin confirmation. We will update its status once it is confirmed.</p>}
            <Link href={`/dashboard/orders/${order.id}`} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-primary">Track your order <ArrowRight size={16} /></Link>
          </section>
        ) : (
          <>
            <header className="mb-8 border-b border-slate-200 pb-6">
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Link href="/" className="transition hover:text-primary">Home</Link>
                <ChevronRight size={14} />
                <span className="text-slate-600">Shopping cart</span>
              </nav>
              <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Your selection</p>
                  <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Shopping cart</h1>
                  <p className="mt-2 text-sm text-slate-500">Review your items and enter your delivery details.</p>
                </div>
                <nav aria-label="Checkout progress" className="flex items-center gap-2 self-start text-xs font-semibold sm:self-auto">
                  <div className="flex items-center gap-2 text-primary">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] text-white">1</span>
                    Cart
                  </div>
                  <span aria-hidden="true" className="h-px w-6 bg-slate-300" />
                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-white text-[11px]">2</span>
                    Delivery
                  </div>
                  <span aria-hidden="true" className="h-px w-6 bg-slate-300" />
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px]">3</span>
                    Confirm
                  </div>
                </nav>
              </div>
            </header>
            {!items.length ? <section className="rounded-3xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/5 text-primary"><ShoppingBag size={26} /></span><h2 className="mt-5 text-xl font-bold text-slate-950">Your cart is empty</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">Browse our collection and add something you love to get started.</p><Link href="/products" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark">Browse products <ArrowRight size={16} /></Link></section> : (
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
                <div className="space-y-6">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div><h2 className="font-bold text-slate-950">Your items</h2><p className="mt-1 text-xs text-slate-500">Check quantities and pricing before checkout.</p></div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{items.length} {items.length === 1 ? "item" : "items"}</span>
                  </div>
                  <div className="divide-y divide-slate-100">{items.map((item, index) => {
                    const unitPrice = parseProductPrice(item.priceLabel) || 0;
                    const availableSizes = parseProductSizes(item.sizes);
                    const itemKey = `${item.productId}-${index}`;
                    return <article key={itemKey} className="flex gap-4 p-4 sm:gap-5 sm:p-6">
                      {item.image ? <Image src={item.image} alt={item.name} width={96} height={112} unoptimized className="h-24 w-20 shrink-0 rounded-xl bg-slate-100 object-cover sm:h-28 sm:w-24" /> : <div className="h-24 w-20 shrink-0 rounded-xl bg-slate-100 sm:h-28 sm:w-24" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate font-bold text-slate-900">{item.name}</h3>
                            <p className="mt-1 text-xs text-slate-500">{formatRupees(unitPrice)}</p>
                          </div>
                          <button type="button" onClick={() => updateCart(items.filter((_, lineIndex) => lineIndex !== index))} className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${item.name}`}><Trash2 size={17} /></button>
                        </div>
                        <fieldset className="mt-3">
                          <legend className="mb-2 text-xs font-bold text-slate-700">Size <span className="text-red-600">*</span></legend>
                          {availableSizes.length ? <div role="radiogroup" aria-label={`${item.name} size`} className="flex flex-wrap gap-2">
                            {availableSizes.map((size) => <label key={size} className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-bold transition ${item.size === size ? "border-primary bg-primary text-white" : "border-slate-200 text-slate-600 hover:border-primary"}`}>
                              <input type="radio" name={`cart-size-${itemKey}`} value={size} checked={item.size === size} onChange={() => updateCart(items.map((line, lineIndex) => lineIndex === index ? { ...line, size } : line))} className="sr-only" />
                              {size}
                            </label>)}
                          </div> : <p className="text-xs font-medium text-red-600">Size options are missing. Remove this item and add it again from the product page.</p>}
                          {!availableSizes.includes(item.size) && availableSizes.length > 0 && <p className="mt-1 text-xs font-medium text-red-600">Choose a size to continue.</p>}
                        </fieldset>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                            <button type="button" onClick={() => updateCart(items.map((line, lineIndex) => lineIndex === index ? { ...line, quantity: Math.max(1, line.quantity - 1) } : line))} className="rounded-l-lg p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900" aria-label="Decrease quantity"><Minus size={14} /></button>
                            <span className="min-w-9 text-center text-sm font-bold text-slate-700">{item.quantity}</span>
                            <button type="button" onClick={() => updateCart(items.map((line, lineIndex) => lineIndex === index ? { ...line, quantity: Math.min(999, line.quantity + 1) } : line))} className="rounded-r-lg p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900" aria-label="Increase quantity"><Plus size={14} /></button>
                          </div>
                          <p className="font-bold text-slate-950">{formatRupees(unitPrice * item.quantity)}</p>
                        </div>
                      </div>
                    </article>;
                  })}</div>
                </section>
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div>
                      <h2 className="font-bold text-slate-950">Delivery address</h2>
                      <p className="mt-1 text-xs text-slate-500">Choose where you want your order delivered.</p>
                    </div>
                    <button type="button" onClick={() => {
                      if (!customer) { setAuthOpen(true); return; }
                      setAddressError("");
                      setAddressDraft({ label: "Home", name: customer.name, phone: customer.phone, address: "", city: "", state: "", pincode: "", isDefault: false });
                      setAddressFormOpen(true);
                    }} className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-3 py-2 text-xs font-bold text-primary transition hover:bg-primary/5">
                      <Plus size={15} /> Add new address
                    </button>
                  </div>
                  <div className="space-y-3 p-4 sm:p-6">
                    {!customer && <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-950"><p className="font-bold">Login to choose a delivery address</p><p className="mt-1 text-xs leading-5 text-blue-800">Saved addresses are linked to your account.</p><button type="button" onClick={() => setAuthOpen(true)} className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-dark">Login / Create account</button></div>}
                    {addressError && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{addressError}</div>}
                    {customer && addresses.length === 0 && !addressFormOpen && <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center"><MapPin size={20} className="mx-auto text-slate-400" /><p className="mt-2 text-sm font-semibold text-slate-700">No saved addresses yet</p><p className="mt-1 text-xs text-slate-500">Add a delivery address to continue checkout.</p></div>}
                    {addresses.length > 0 && <div role="radiogroup" aria-label="Saved delivery addresses" className="grid gap-3 sm:grid-cols-2">
                      {addresses.map((address) => <label key={address.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${selectedAddressId === address.id ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-slate-200 hover:border-slate-300"}`}>
                        <input type="radio" name="deliveryAddress" checked={selectedAddressId === address.id} onChange={() => selectAddress(address)} aria-label={`Deliver to ${address.name}`} className="mt-1 h-4 w-4 accent-primary" />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{address.name}</span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">{address.label}</span>
                            {address.isDefault && <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Default</span>}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-600">{address.address}, {address.city}, {address.state} - {address.pincode}</span>
                          <span className="mt-2 block text-xs font-medium text-slate-500">Mobile: {address.phone}</span>
                        </span>
                      </label>)}
                    </div>}
                    {addressFormOpen && customer && <form onSubmit={saveAddress} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h3 className="font-bold text-slate-900">Add a new address</h3>
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                          <span>Address type</span>
                          <select value={addressDraft.label} onChange={(event) => setAddressDraft((current) => ({ ...current, label: event.target.value }))} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-primary">
                            <option>Home</option><option>Work</option><option>Other</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {([
                          ["name", "Full name", "text"],
                          ["phone", "Mobile number", "tel"],
                          ["city", "City", "text"],
                          ["state", "State", "text"],
                          ["pincode", "6-digit pincode", "text"],
                        ] as const).map(([key, label, type]) => <label key={key} className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span><input required value={addressDraft[key]} onChange={(event) => setAddressDraft((current) => ({ ...current, [key]: event.target.value }))} type={type} inputMode={key === "phone" || key === "pincode" ? "numeric" : undefined} maxLength={key === "phone" ? 10 : key === "pincode" ? 6 : undefined} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>)}
                        <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-600">House / street address</span><textarea required rows={2} value={addressDraft.address} onChange={(event) => setAddressDraft((current) => ({ ...current, address: event.target.value }))} className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
                      </div>
                      <label className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-600"><input type="checkbox" checked={addressDraft.isDefault} onChange={(event) => setAddressDraft((current) => ({ ...current, isDefault: event.target.checked }))} className="h-4 w-4 accent-primary" /> Make this my default address</label>
                      <div className="mt-4 flex flex-wrap justify-end gap-2">
                        <button type="button" onClick={() => { setAddressFormOpen(false); setAddressError(""); }} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50">Cancel</button>
                        <button type="submit" disabled={addressSaving} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60">{addressSaving ? "Saving..." : "Save address"} <ArrowRight size={14} /></button>
                      </div>
                    </form>}
                  </div>
                </section>
                </div>
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-6">
                  <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700"><LockKeyhole size={12} /> Secure checkout</div>
                    <h2 className="text-lg font-bold text-slate-950">Order summary</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Review your total and payment option.</p>
                  </div>
                  <div className="p-5 sm:p-6">
                    {error && <div role="alert" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
                    <form onSubmit={submitOrder} className="mt-5 space-y-4">
                    <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600">Payment method</span><span className="relative block"><CreditCard size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/10"><option value="cod">Cash on delivery</option><option value="razorpay">Razorpay (UPI, card, netbanking)</option></select></span></label>
                    {couponAvailable && <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                        <input type="checkbox" checked={couponEnabled} onChange={(event) => {
                          const enabled = event.target.checked;
                          setCouponEnabled(enabled);
                          setAppliedCoupon(null);
                          setCouponError("");
                          setCouponToast("");
                          if (!enabled) setCouponCode("");
                        }} className="h-4 w-4 accent-primary" />
                        <Tag size={16} className="text-primary" /> Apply a coupon
                      </label>
                      {couponEnabled && <div className="mt-3">
                        <div className="flex gap-2">
                          <input value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setAppliedCoupon(null); setCouponError(""); }} placeholder="Enter coupon code" maxLength={30} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm uppercase outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
                          <button type="button" onClick={() => void applyCoupon()} disabled={couponLoading || !couponCode.trim() || !items.length} className="rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50">{couponLoading ? "Checking..." : appliedCoupon ? "Applied" : "Apply"}</button>
                        </div>
                        {couponError && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{couponError}</p>}
                        {appliedCoupon && <p className="mt-2 text-xs font-semibold text-emerald-700">{appliedCoupon.code} applied — {formatRupees(appliedCoupon.discountAmountPaise)} off your products.</p>}
                      </div>}
                    </div>}
                    <div className="rounded-xl bg-slate-50 p-4">
                      <div className="flex justify-between text-sm text-slate-500"><span>Subtotal</span><span className="font-semibold text-slate-700">{formatRupees(displayedSubtotalPaise)}</span></div>
                      <div className="mt-2 flex justify-between text-sm text-slate-500"><span className="inline-flex items-center gap-1.5"><Truck size={15} /> Delivery charge</span><span className="font-semibold text-slate-700">{formatRupees(deliveryChargePaise)}</span></div>
                      {appliedCoupon && <div className="mt-2 flex justify-between text-sm font-semibold text-emerald-700"><span>Coupon ({appliedCoupon.code})</span><span>−{formatRupees(couponDiscountPaise)}</span></div>}
                      <div className="my-3 border-t border-dashed border-slate-200" />
                      <div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-800">Total</span><span className="text-xl font-extrabold tracking-tight text-slate-950">{formatRupees(checkoutTotalPaise)}</span></div>
                    </div>
                    {!selectedAddressId && <p className="text-xs leading-5 text-slate-500">Choose or add a delivery address before placing your order.</p>}
                    <button disabled={loading || !customer || !selectedAddressId || !items.length || items.some((item) => !parseProductSizes(item.sizes).includes(item.size))} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Starting checkout..." : form.paymentMethod === "razorpay" ? "Pay with Razorpay" : "Place order"} <ArrowRight size={17} /></button>
                    <p className="flex items-center justify-center gap-1.5 text-center text-[11px] leading-5 text-slate-400"><ShieldCheck size={14} /> Your information is used only to process your order.</p>
                  </form>
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </div>
      {couponToast && <div role="status" className="fixed bottom-5 left-1/2 z-[110] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-semibold text-white shadow-xl"><CheckCircle2 size={18} />{couponToast}</div>}
      {codConfirmationOpen && order?.paymentMethod === "cod" && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4" role="presentation">
        <section role="dialog" aria-modal="true" aria-labelledby="cod-confirmation-title" className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700"><CheckCircle2 size={26} /></span>
          <h2 id="cod-confirmation-title" className="mt-4 text-xl font-bold text-slate-950">Cash on Delivery order received</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Your order request is submitted. Our admin will confirm the Cash on Delivery order before it moves to processing.</p>
          <button type="button" onClick={() => setCodConfirmationOpen(false)} className="mt-5 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-dark">Okay, got it</button>
        </section>
      </div>}
      <CustomerAuthModal open={authOpen} initialMode="login" onClose={() => setAuthOpen(false)} onAuthenticated={async () => {
        const response = await fetch("/api/user/me");
        if (!response.ok) {
          setAddressError("Unable to load your account addresses. Please try again.");
          return;
        }
        const data = await response.json();
        const user = data.user as Customer;
        void fetchCouponAvailability().then(setCouponAvailable).catch(() => setError("Unable to check coupon availability. Please refresh to try again."));
        const savedAddresses = user.addresses || [];
        const defaultAddress = savedAddresses.find((address) => address.isDefault) || savedAddresses[0];
        setCustomer(user);
        setAddresses(savedAddresses);
        setAddressDraft((current) => ({ ...current, name: user.name || "", phone: user.phone || "" }));
        if (defaultAddress) {
          selectAddress(defaultAddress);
          setAddressFormOpen(false);
        } else {
          setAddressFormOpen(true);
        }
        setAuthOpen(false);
      }} />
    </main>
  );
}
