import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { makeOrderNumber, parseProductPrice } from "@/lib/orders";
import { sendOrderEmails } from "@/lib/email";
import { parseProductSizes } from "@/lib/productSizes";

export async function GET(req: NextRequest) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);
  try {
    const params = req.nextUrl.searchParams;
    const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(params.get("pageSize") || "20", 10) || 20));
    const status = params.get("status");
    const where = status ? { status } : {};
    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: true,
          statusHistory: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);
    return NextResponse.json({ items: orders, pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });
  } catch (error) {
    logServerError("api.admin.orders.GET", error);
    return jsonError("Unable to load orders.", 500);
  }
}

export async function POST(req: NextRequest) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);
  try {
    const body = await req.json();
    const userId = String(body.userId || "");
    const productId = String(body.productId || "");
    const size = typeof body.size === "string" ? body.size.trim() : "";
    const quantity = Number(body.quantity);
    if (!userId || !productId || !size || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      return jsonError("Choose a customer, product, size and valid quantity.", 400);
    }
    const [user, product] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.product.findUnique({ where: { id: productId } }),
    ]);
    if (!user || !product) return jsonError("Customer or product not found.", 404);
    if (!parseProductSizes(product.sizes).includes(size)) return jsonError("Choose a size available for this product.", 400);
    const unitPaise = parseProductPrice(product.pricePerMeter);
    if (unitPaise === null) return jsonError("Product needs one clear numeric price before it can be ordered.", 400);
    const total = unitPaise * quantity;
    const address = String(body.address || user.address).trim();
    const city = String(body.city || user.city).trim();
    const state = String(body.state || user.state).trim();
    const pincode = String(body.pincode || user.pincode).replace(/\D/g, "").slice(0, 6);
    if (!address || !city || !state || !/^\d{6}$/.test(pincode)) return jsonError("Customer delivery address is incomplete.", 400);
    const order = await prisma.order.create({
      data: {
        orderNumber: makeOrderNumber(),
        userId,
        status: "new",
        paymentMethod: body.paymentMethod === "upi" ? "upi" : "cod",
        paymentStatus: "pending",
        subtotal: (total / 100).toFixed(2),
        totalAmount: (total / 100).toFixed(2),
        customerName: String(body.customerName || user.name).trim().slice(0, 100),
        customerEmail: user.email,
        customerPhone: String(body.phone || user.phone).replace(/\D/g, "").slice(-10),
        address: address.slice(0, 500),
        city: city.slice(0, 100),
        state: state.slice(0, 100),
        pincode,
        adminNote: String(body.adminNote || "").trim().slice(0, 1000),
        items: { create: {
          productId: product.id,
          productName: product.name,
          productImage: product.image,
          size,
          unitLabel: "meter",
          unitPrice: (unitPaise / 100).toFixed(2),
          quantity,
          lineTotal: (total / 100).toFixed(2),
        } },
        statusHistory: { create: { status: "new", note: "Order created by admin." } },
      },
      include: { items: true, user: { select: { id: true, name: true, email: true, phone: true } } },
    });
    await sendOrderEmails({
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
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    logServerError("api.admin.orders.POST", error);
    return jsonError("Unable to create order.", 500);
  }
}
