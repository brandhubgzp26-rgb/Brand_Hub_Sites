export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export const ORDER_STEPS = [
  { status: "new", label: "Order Placed", detail: "New Order", description: "" },
  { status: "confirmed", label: "Order Confirmed", detail: "Confirmed", description: "" },
  { status: "processing", label: "Processing", detail: "Processing", description: "" },
  { status: "packed", label: "Packed", detail: "Packed", description: "" },
  { status: "shipped", label: "Shipped", detail: "Shipped", description: "" },
  { status: "out_for_delivery", label: "Out for Delivery", detail: "On the way", description: "" },
  { status: "delivered", label: "Delivered", detail: "Completed", description: "" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DELIVERY_CHARGE_PAISE = 6000;

export const CUSTOMER_CANCELLABLE_ORDER_STATUSES = ["new", "confirmed"] as const;

export const CUSTOMER_CANCELLATION_REASONS = [
  "Ordered by Mistake",
  "Found a Better Price",
  "Product No Longer Required",
  "Changed My Mind",
  "Delivery Taking Too Long",
  "Wrong Product Ordered",
  "Wrong Size Selected",
  "Wrong Color Selected",
  "Want to Change the Product",
  "Want to Change Delivery Address",
  "Payment Issue",
  "Duplicate Order Placed",
  "Product Details Not Clear",
  "Delivery Date Not Suitable",
  "Ordered from Another Website",
  "Other Reason",
] as const;

export const ADMIN_CANCELLATION_REASONS = [
  "Product Out of Stock",
  "Inventory Mismatch",
  "Product Discontinued",
  "Incorrect Product Listing",
  "Incorrect Price Listed",
  "Product Quality Issue",
  "Product Damaged / Defective",
  "Supplier Unable to Fulfill Order",
  "Delivery Service Unavailable",
  "Delivery Pincode Not Serviceable",
  "Customer Unreachable",
  "Customer Requested Cancellation",
  "Payment Verification Failed",
  "Suspected Fraudulent Order",
  "Duplicate Order Detected",
  "Technical Error / System Issue",
  "Shipping Partner Rejected Order",
  "Other Reason",
] as const;

export type CustomerCancellationReason = (typeof CUSTOMER_CANCELLATION_REASONS)[number];
export type AdminCancellationReason = (typeof ADMIN_CANCELLATION_REASONS)[number];

export function isCustomerCancellationReason(value: unknown): value is CustomerCancellationReason {
  return typeof value === "string" && CUSTOMER_CANCELLATION_REASONS.some((reason) => reason === value);
}

export function isAdminCancellationReason(value: unknown): value is AdminCancellationReason {
  return typeof value === "string" && ADMIN_CANCELLATION_REASONS.some((reason) => reason === value);
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Order Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function parseProductPrice(price: string): number | null {
  const matches = price.match(/\d[\d,]*(?:\.\d{1,2})?/g);
  if (!matches || matches.length !== 1) return null;
  const value = Number(matches[0].replace(/,/g, ""));
  if (!Number.isFinite(value) || value <= 0 || value > 10000000) return null;
  return Math.round(value * 100);
}

export function formatRupees(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(paise / 100);
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && ORDER_STATUSES.includes(value as OrderStatus);
}

export function isValidNextOrderStatus(current: string, next: OrderStatus) {
  if (next === "cancelled") return current !== "delivered" && current !== "cancelled";
  if (current === "cancelled" || current === "delivered") return false;
  const currentIndex = ORDER_STEPS.findIndex((step) => step.status === current);
  const nextIndex = ORDER_STEPS.findIndex((step) => step.status === next);
  return currentIndex >= 0 && nextIndex === currentIndex + 1;
}

export function canCustomerCancelOrder(status: string) {
  return CUSTOMER_CANCELLABLE_ORDER_STATUSES.some((cancellableStatus) => cancellableStatus === status);
}

export function makeOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BH-${timestamp}-${suffix}`;
}
