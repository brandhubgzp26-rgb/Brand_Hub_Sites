import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession, requireCustomerAuth, verifyPassword, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, logServerError } from "@/lib/api";

export async function PATCH(req: NextRequest) {
  try {
    await requireCustomerAuth();
    const session = await getCustomerSession();
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return jsonError("Name is required.", 400);
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    if (!/^[0-9]{10}$/.test(phone)) return jsonError("Enter a valid 10-digit mobile number.", 400);
    const user = await prisma.user.update({
      where: { id: session!.id },
      data: {
        name: name.slice(0, 100), phone,
        company: String(body.company || "").trim().slice(0, 200),
        address: String(body.address || "").trim().slice(0, 500),
        city: String(body.city || "").trim().slice(0, 100),
        state: String(body.state || "").trim().slice(0, 100),
        pincode: String(body.pincode || "").replace(/\D/g, "").slice(0, 6),
      },
    });
    return NextResponse.json({ success: true, user: { id: user.id, name: user.name, email: user.email, phone: user.phone } });
  } catch (error) {
    logServerError("api.user.profile.PATCH", error);
    return jsonError(error instanceof Error && error.message === "Unauthorized" ? "Unauthorized" : "Unable to update profile.", error instanceof Error && error.message === "Unauthorized" ? 401 : 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireCustomerAuth();
    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 8) return jsonError("New password must be at least 8 characters.", 400);
    const user = await prisma.user.findUnique({ where: { id: session.id } });
    if (!user || !(await verifyPassword(currentPassword, user.password))) return jsonError("Current password is incorrect.", 401);
    await prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(newPassword) } });
    return NextResponse.json({ success: true });
  } catch (error) {
    logServerError("api.user.profile.change-password", error);
    return jsonError("Unable to change password.", 500);
  }
}
