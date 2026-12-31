import { companyInfo } from "@/data/company";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface InquiryEmailData {
  name: string;
  email: string;
  phone: string;
  company?: string;
  message: string;
  quantity?: string;
  productName?: string;
  source: string;
}

interface OrderEmailItem {
  productName: string;
  productImage?: string;
  size?: string;
  unitLabel: string;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
}

interface OrderEmailData {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: string;
  shippingCharge: string;
  couponCode?: string;
  discountAmount?: string;
  totalAmount: string;
  createdAt: string;
  items: OrderEmailItem[];
  adminNote?: string;
}

type EmailResult = {
  ok: boolean;
  id?: string;
  error?: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAdminRecipients() {
  const rawRecipients =
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    process.env.NOTIFICATION_EMAIL ||
    process.env.ADMIN_EMAIL ||
    companyInfo.contact.email;

  return rawRecipients
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

async function sendToOne(to: string, subject: string, html: string): Promise<EmailResult> {
  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || "Brand Hub <noreply@brandhub.in>",
      to: [to],
      subject,
      html,
    });

    if (result.error) {
      return { ok: false, error: result.error.message || "Email provider rejected the message" };
    }

    return { ok: true, id: result.data?.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Email delivery failed" };
  }
}

async function sendEmail({ to, subject, html }: { to: string[]; subject: string; html: string }): Promise<EmailResult> {
  if (!process.env.RESEND_API_KEY) {
    return { ok: false, error: "RESEND_API_KEY is not configured" };
  }

  if (to.length === 0) {
    return { ok: false, error: "No email recipient configured" };
  }

  // Send individually and sequentially with spacing — Resend free plan: 2 req/s
  let lastResult: EmailResult = { ok: false, error: "No recipients" };
  for (let i = 0; i < to.length; i++) {
    lastResult = await sendToOne(to[i], subject, html);
    if (i < to.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  return lastResult;
}

function buildRow(label: string, value?: string, href?: string) {
  if (!value) return "";
  const safeLabel = escapeHtml(label);
  const safeValue = escapeHtml(value);
  const content = href ? `<a href="${escapeHtml(href)}" style="color:#2563eb">${safeValue}</a>` : safeValue;

  return `<tr><td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;font-weight:600;color:#374151;width:140px">${safeLabel}</td><td style="padding:10px 12px;border-bottom:1px solid #f3f4f6;color:#111827">${content}</td></tr>`;
}

export async function sendAdminNotification(data: InquiryEmailData): Promise<EmailResult> {
  const productLabel = data.productName ? `: ${data.productName}` : "";
  const safeSource = data.source === "whatsapp" ? "WhatsApp" : "Website Form";
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto">
      <div style="background:#0B3D91;padding:24px;border-radius:12px 12px 0 0">
        <h2 style="color:#fff;margin:0">New Inquiry Received</h2>
        <p style="color:#93c5fd;margin:4px 0 0;font-size:14px">From ${safeSource}</p>
      </div>
      <div style="background:#fff;padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px">
        <table style="width:100%;border-collapse:collapse">
          ${buildRow("Name", data.name)}
          ${buildRow("Email", data.email, data.email ? `mailto:${data.email}` : undefined)}
          ${buildRow("Phone", data.phone, `tel:${data.phone}`)}
          ${buildRow("Company", data.company)}
          ${buildRow("Product", data.productName)}
          ${buildRow("Quantity", data.quantity)}
          ${data.message ? `<tr><td style="padding:10px 12px;font-weight:600;color:#374151;vertical-align:top">Message</td><td style="padding:10px 12px;color:#374151;line-height:1.55">${escapeHtml(data.message).replace(/\n/g, "<br />")}</td></tr>` : ""}
        </table>
        <div style="margin-top:20px;padding:12px;background:#f0f9ff;border-radius:8px;text-align:center">
          <a href="${process.env.NEXT_PUBLIC_SITE_URL || "https://meeraenterprise.in"}/admin/inquiries" style="color:#0B3D91;font-weight:600;text-decoration:none">View in Admin Panel</a>
        </div>
      </div>
    </div>
  `;

  return sendEmail({
    to: getAdminRecipients(),
    subject: `New Inquiry${productLabel} - ${data.name}`,
    html,
  });
}

export async function sendCustomerConfirmation(data: InquiryEmailData): Promise<EmailResult> {
  if (!data.email) return { ok: true };

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto">
      <div style="background:#0B3D91;padding:24px;border-radius:12px 12px 0 0;text-align:center">
        <h2 style="color:#fff;margin:0">Thank You for Your Inquiry</h2>
        <p style="color:#93c5fd;margin:8px 0 0;font-size:14px">Brand Hub</p>
      </div>
      <div style="background:#fff;padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px">
        <p style="color:#374151;font-size:15px;line-height:1.6">Dear <strong>${escapeHtml(data.name)}</strong>,</p>
        <p style="color:#374151;font-size:15px;line-height:1.6">Thank you for reaching out to us. We have received your inquiry and our team will review it shortly.</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0">
          <p style="color:#64748b;font-size:13px;margin:0 0 8px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px">Your Inquiry Summary</p>
          ${data.productName ? `<p style="color:#374151;font-size:14px;margin:4px 0"><strong>Product:</strong> ${escapeHtml(data.productName)}</p>` : ""}
          ${data.quantity ? `<p style="color:#374151;font-size:14px;margin:4px 0"><strong>Quantity:</strong> ${escapeHtml(data.quantity)}</p>` : ""}
          ${data.message ? `<p style="color:#374151;font-size:14px;margin:4px 0"><strong>Message:</strong> ${escapeHtml(data.message)}</p>` : ""}
        </div>
        <p style="color:#374151;font-size:15px;line-height:1.6"><strong>What happens next?</strong></p>
        <ul style="color:#374151;font-size:14px;line-height:1.8;padding-left:20px">
          <li>Our team will review your requirement within 2-4 hours.</li>
          <li>You will receive a quotation or follow-up via email or phone.</li>
          <li>We will connect you with a product specialist if needed.</li>
        </ul>
        <p style="color:#374151;font-size:15px;line-height:1.6">Need immediate assistance? Contact us:</p>
        <div style="display:flex;gap:12px;margin:12px 0">
          <a href="tel:${companyInfo.contact.phoneHref}" style="background:#0B3D91;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">Call Now</a>
          <a href="https://wa.me/${companyInfo.contact.whatsapp}" style="background:#25D366;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">WhatsApp</a>
        </div>
        <hr style="border:0;border-top:1px solid #e5e7eb;margin:20px 0">
        <p style="color:#9ca3af;font-size:12px;text-align:center">Brand Hub | Laal Darwaza, Ghazipur, Uttar Pradesh 233001</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: [data.email],
    subject: "We have received your inquiry - Brand Hub",
    html,
  });
}

export async function sendInquiryEmails(data: InquiryEmailData) {
  // Send sequentially with a gap — Resend free plan allows only 2 req/sec.
  // Admin notification may itself send to multiple recipients one-by-one,
  // so we wait for it to fully complete before sending the customer email.
  const admin = await sendAdminNotification(data);
  await new Promise((resolve) => setTimeout(resolve, 600));
  const customer = data.email ? await sendCustomerConfirmation(data) : ({ ok: true } as EmailResult);

  return { admin, customer };
}

function formatEmailImage(image: string | undefined) {
  if (!image) return "";
  if (/^https?:\/\//i.test(image)) return image;
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://meeraenterprise.in").replace(/\/$/, "");
  return `${baseUrl}${image.startsWith("/") ? "" : "/"}${image}`;
}

function buildOrderItemsHtml(data: OrderEmailData, isAdmin: boolean) {
  return data.items.map((item) => {
    const imageUrl = formatEmailImage(item.productImage);
    const image = imageUrl
      ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.productName)}" width="72" height="72" style="width:72px;height:72px;border-radius:10px;object-fit:cover;border:1px solid #e5e7eb" />`
      : `<div style="width:72px;height:72px;border-radius:10px;background:#f1f5f9"></div>`;
    return `
      <tr>
        <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;width:88px">${image}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb">
          <strong style="color:#0f172a;font-size:14px">${escapeHtml(item.productName)}</strong>
          <p style="margin:5px 0 0;color:#64748b;font-size:12px">${item.size ? `Size ${escapeHtml(item.size)} · ` : ""}${escapeHtml(item.quantity.toString())} ${escapeHtml(item.unitLabel)} × ₹${escapeHtml(Number(item.unitPrice).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</p>
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap">
          <strong style="color:#0f172a;font-size:14px">₹${escapeHtml(Number(item.lineTotal).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</strong>
        </td>
      </tr>
    `;
  }).join("");
}

function buildOrderEmailHtml(data: OrderEmailData, isAdmin: boolean) {
  const safeName = escapeHtml(data.customerName);
  const paymentLabel = data.paymentMethod === "razorpay"
    ? "Razorpay"
    : data.paymentMethod === "upi"
      ? "UPI transfer"
      : "Cash on Delivery";
  const title = isAdmin ? "New Order Received" : "Order Confirmed";
  const intro = isAdmin
    ? `A new order has been placed by <strong>${safeName}</strong>.`
    : `Dear <strong>${safeName}</strong>, thank you for your order. We have received it successfully.`;
  const trackingUrl = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://meeraenterprise.in").replace(/\/$/, "")}/${isAdmin ? "admin/orders" : `dashboard/orders/${encodeURIComponent(data.id)}`}`;

  return `
    <div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;background:#f8fafc;padding:16px">
      <div style="background:#0B3D91;padding:26px 24px;border-radius:14px 14px 0 0">
        <p style="margin:0 0 6px;color:#93c5fd;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px">Brand Hub</p>
        <h1 style="margin:0;color:#fff;font-size:24px">${title}</h1>
        <p style="margin:8px 0 0;color:#dbeafe;font-size:14px">Order ${escapeHtml(data.orderNumber)}</p>
      </div>
      <div style="background:#fff;padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 14px 14px">
        <p style="color:#334155;font-size:15px;line-height:1.6">${intro}</p>
        <div style="margin:18px 0;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden">
          <table style="width:100%;border-collapse:collapse">${buildOrderItemsHtml(data, isAdmin)}</table>
          <table style="width:100%;border-collapse:collapse;background:#f8fafc">
            <tr><td style="padding:8px 12px;text-align:right;color:#64748b;font-size:13px">Subtotal</td><td style="padding:8px 12px;text-align:right;width:120px;color:#334155;font-size:13px">₹${escapeHtml(Number(data.subtotal).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</td></tr>
            <tr><td style="padding:8px 12px;text-align:right;color:#64748b;font-size:13px">Shipping</td><td style="padding:8px 12px;text-align:right;width:120px;color:#334155;font-size:13px">₹${escapeHtml(Number(data.shippingCharge).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</td></tr>
            ${Number(data.discountAmount || 0) > 0 ? `<tr><td style="padding:8px 12px;text-align:right;color:#047857;font-size:13px">Coupon discount${data.couponCode ? ` (${escapeHtml(data.couponCode)})` : ""}</td><td style="padding:8px 12px;text-align:right;width:120px;color:#047857;font-size:13px">−₹${escapeHtml(Number(data.discountAmount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</td></tr>` : ""}
            <tr><td style="padding:12px;text-align:right;color:#0f172a;font-size:16px;font-weight:bold">Order Total</td><td style="padding:12px;text-align:right;width:120px;color:#0B3D91;font-size:16px;font-weight:bold">₹${escapeHtml(Number(data.totalAmount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</td></tr>
          </table>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-top:16px">
          ${buildRow("Order Number", data.orderNumber)}
          ${buildRow("Order Date", new Date(data.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))}
          ${buildRow("Customer", data.customerName)}
          ${buildRow("Email", data.customerEmail, `mailto:${data.customerEmail}`)}
          ${buildRow("Phone", data.customerPhone, `tel:${data.customerPhone}`)}
          ${buildRow("Address", `${data.address}, ${data.city}, ${data.state} - ${data.pincode}`)}
          ${buildRow("Payment", `${paymentLabel} · ${data.paymentStatus}`)}
          ${buildRow("Admin Note", data.adminNote)}
        </table>
        <div style="margin-top:22px;text-align:center">
          <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:#0B3D91;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:700">${isAdmin ? "View Order in Admin" : "Track Your Order"}</a>
        </div>
        <hr style="border:0;border-top:1px solid #e5e7eb;margin:24px 0 14px">
        <p style="color:#94a3b8;font-size:12px;text-align:center;margin:0">Brand Hub | Laal Darwaza, Ghazipur, Uttar Pradesh 233001</p>
      </div>
    </div>
  `;
}

export async function sendOrderEmails(data: OrderEmailData): Promise<{ admin: EmailResult; customer: EmailResult }> {
  const customer = await sendEmail({
    to: [data.customerEmail],
    subject: `Order confirmed ${data.orderNumber} - Brand Hub`,
    html: buildOrderEmailHtml(data, false),
  });
  await new Promise((resolve) => setTimeout(resolve, 600));
  const admin = await sendEmail({
    to: getAdminRecipients(),
    subject: `New order ${data.orderNumber} - ${data.customerName}`,
    html: buildOrderEmailHtml(data, true),
  });
  return { customer, admin };
}

export async function sendCustomerOtp(
  email: string,
  name: string,
  otp: string,
  purpose: "verification" | "password-reset" | "email-change",
): Promise<EmailResult> {
  const isReset = purpose === "password-reset";
  const isEmailChange = purpose === "email-change";
  const title = isReset ? "Reset your password" : isEmailChange ? "Confirm your new email" : "Verify your email";
  const intro = isReset
    ? "Use the OTP below to reset your Brand Hub account password."
    : isEmailChange
      ? "Use the OTP below to confirm this new email address for your Brand Hub account."
    : "Use the OTP below to complete registration and verify your email address.";
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto">
      <div style="background:#0B3D91;padding:24px;border-radius:12px 12px 0 0;text-align:center">
        <h2 style="color:#fff;margin:0">${title}</h2>
        <p style="color:#93c5fd;margin:8px 0 0;font-size:14px">Brand Hub</p>
      </div>
      <div style="background:#fff;padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px;text-align:center">
        <p style="color:#374151;font-size:15px;line-height:1.6">Hello <strong>${escapeHtml(name)}</strong>,</p>
        <p style="color:#374151;font-size:15px;line-height:1.6">${intro}</p>
        <div style="margin:20px auto;padding:16px 20px;background:#eff6ff;border:2px dashed #93c5fd;border-radius:12px;display:inline-block">
          <strong style="color:#0B3D91;font-size:32px;letter-spacing:10px">${escapeHtml(otp)}</strong>
        </div>
        <p style="color:#64748b;font-size:13px">This OTP expires in 10 minutes and can be used only once.</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: [email],
    subject: `${otp} - ${title} | Brand Hub`,
    html,
  });
}
