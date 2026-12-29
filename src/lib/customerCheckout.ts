import { createHmac } from "node:crypto";
import { prisma } from "@/lib/db";
import { DELIVERY_CHARGE_PAISE, makeOrderNumber, parseProductPrice } from "@/lib/orders";
import { sendOrderEmails } from "@/lib/email";
import { getProductGalleryImages } from "@/lib/productImages";
import { parseProductSizes } from "@/lib/productSizes";

export class CustomerCheckoutError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "CustomerCheckoutError";
  }
}

type PreparedItem = {
  productId: string;
  productName: string;
  productImage: string;
  size: string;
  unitLabel: string;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
  lineTotalPaise: number;
};

export async function prepareCustomerCheckout(userId: string, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new CustomerCheckoutError("Invalid checkout information.", 400);
  }
  const body = input as Record<string, unknown>;
  const lines = Array.isArray(body.items) ? body.items : [];
  if (!lines.length || lines.length > 30) {
    throw new CustomerCheckoutError("Your cart is empty or contains too many products.", 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true, address: true, city: true, state: true, pincode: true, emailVerified: true, isActive: true },
  });
  if (!user || !user.emailVerified || !user.isActive) {
    throw new CustomerCheckoutError("Customer account is unavailable.", 403);
  }

  const address = String(body.address || user.address).trim();
  const city = String(body.city || user.city).trim();
  const state = String(body.state || user.state).trim();
  const pincode = String(body.pincode || user.pincode).replace(/\D/g, "").slice(0, 6);
  const customerName = String(body.customerName || user.name).trim();
  const customerPhone = String(body.phone || user.phone).replace(/\D/g, "").slice(-10);
  if (!address || !city || !state || !/^\d{6}$/.test(pincode) || !customerName || !/^\d{10}$/.test(customerPhone)) {
    throw new CustomerCheckoutError("Complete your delivery name, mobile, address, city, state and 6-digit pincode.", 400);
  }

  const quantities = new Map<string, { productId: string; size: string; image: string; quantity: number }>();
  for (const rawLine of lines) {
    const line = rawLine && typeof rawLine === "object" && !Array.isArray(rawLine) ? rawLine as Record<string, unknown> : {};
    const productId = String(line.productId || "");
    const size = typeof line.size === "string" ? line.size.trim() : "";
    const image = typeof line.image === "string" ? line.image : "";
    const quantity = Number(line.quantity);
    if (!productId || !size || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      throw new CustomerCheckoutError("Cart contains an invalid product, size or quantity.", 400);
    }
    const key = JSON.stringify([productId, size, image]);
    const current = quantities.get(key);
    quantities.set(key, { productId, size, image, quantity: (current?.quantity || 0) + quantity });
  }

  const cartIdentifiers = [...new Set([...quantities.values()].map((line) => line.productId))];
  const products = await prisma.product.findMany({
    where: { isActive: true, OR: [{ id: { in: cartIdentifiers } }, { slug: { in: cartIdentifiers } }] },
    select: { id: true, slug: true, name: true, image: true, images: true, pricePerMeter: true, sizes: true },
  });
  const productByCartIdentifier = new Map<string, (typeof products)[number]>();
  for (const product of products) {
    productByCartIdentifier.set(product.id, product);
    productByCartIdentifier.set(product.slug, product);
  }

  const canonicalProducts = new Map<string, { product: (typeof products)[number]; size: string; image: string; quantity: number }>();
  for (const { productId, size, image, quantity } of quantities.values()) {
    const product = productByCartIdentifier.get(productId);
    if (!product) throw new CustomerCheckoutError("A cart product is no longer available. Remove it and try again.", 409);
    if (!parseProductSizes(product.sizes).includes(size)) {
      throw new CustomerCheckoutError(`Size ${size} is no longer available for ${product.name}. Please update your cart.`, 409);
    }
    const productImage = image || product.image;
    if (!getProductGalleryImages(product.image, product.images).includes(productImage)) {
      throw new CustomerCheckoutError(`The selected image is no longer available for ${product.name}. Please update your cart.`, 409);
    }
    const key = JSON.stringify([product.id, size, productImage]);
    const current = canonicalProducts.get(key);
    canonicalProducts.set(key, { product, size, image: productImage, quantity: (current?.quantity || 0) + quantity });
  }

  const items: PreparedItem[] = [...canonicalProducts.values()].map(({ product, size, image, quantity }) => {
    const unitPricePaise = parseProductPrice(product.pricePerMeter);
    if (unitPricePaise === null) {
      throw new CustomerCheckoutError(`Product ${product.name} has no checkout-ready price.`, 400);
    }
    return {
      productId: product.id,
      productName: product.name,
      productImage: image,
      size,
      unitLabel: "meter",
      unitPrice: (unitPricePaise / 100).toFixed(2),
      quantity,
      lineTotal: ((unitPricePaise * quantity) / 100).toFixed(2),
      lineTotalPaise: unitPricePaise * quantity,
    };
  });

  const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  return {
    user,
    customerName: customerName.slice(0, 100),
    customerPhone,
    address: address.slice(0, 500),
    city: city.slice(0, 100),
    state: state.slice(0, 100),
    pincode,
    items,
    subtotalPaise,
    totalPaise: subtotalPaise + DELIVERY_CHARGE_PAISE,
  };
}

export async function createCustomerOrder(
  checkout: Awaited<ReturnType<typeof prepareCustomerCheckout>>,
  paymentMethod: string,
  paymentStatus = "pending",
  orderNumber = makeOrderNumber(),
) {
  const note = paymentStatus === "paid" ? "Payment received and verified via Razorpay." : "Order placed by customer.";
  return prisma.order.create({
    data: {
      orderNumber,
      userId: checkout.user.id,
      status: "new",
      paymentMethod,
      paymentStatus,
      subtotal: (checkout.subtotalPaise / 100).toFixed(2),
      shippingCharge: (DELIVERY_CHARGE_PAISE / 100).toFixed(2),
      totalAmount: (checkout.totalPaise / 100).toFixed(2),
      customerName: checkout.customerName,
      customerEmail: checkout.user.email,
      customerPhone: checkout.customerPhone,
      address: checkout.address,
      city: checkout.city,
      state: checkout.state,
      pincode: checkout.pincode,
      items: {
        create: checkout.items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          productImage: item.productImage,
          size: item.size,
          unitLabel: item.unitLabel,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
      },
      statusHistory: { create: { status: "new", note } },
    },
    include: { items: true, statusHistory: true },
  });
}

export async function sendCustomerOrderEmail(order: Awaited<ReturnType<typeof createCustomerOrder>>) {
  return sendOrderEmails({
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    address: order.address,
    city: order.city,
    state: order.state,
    pincode: order.pincode,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    subtotal: order.subtotal.toString(),
    shippingCharge: order.shippingCharge.toString(),
    totalAmount: order.totalAmount.toString(),
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productName: item.productName,
      productImage: item.productImage,
      size: item.size,
      unitLabel: item.unitLabel,
      unitPrice: item.unitPrice.toString(),
      quantity: item.quantity,
      lineTotal: item.lineTotal.toString(),
    })),
    adminNote: order.adminNote,
  });
}

export function getCheckoutFingerprint(
  checkout: Awaited<ReturnType<typeof prepareCustomerCheckout>>,
  secret: string,
) {
  const payload = JSON.stringify({
    userId: checkout.user.id,
    customerName: checkout.customerName,
    customerPhone: checkout.customerPhone,
    address: checkout.address,
    city: checkout.city,
    state: checkout.state,
    pincode: checkout.pincode,
    items: checkout.items.map(({ productId, productImage, size, quantity, unitPrice }) => ({
      productId,
      productImage,
      size,
      quantity,
      unitPrice,
    })),
    totalPaise: checkout.totalPaise,
  });
  return createHmac("sha256", secret).update(payload).digest("hex");
}
