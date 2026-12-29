import { NextRequest, NextResponse } from "next/server";
import { jsonError, logServerError } from "@/lib/api";
import { requireCustomerAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerAuth();
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Enter valid address details.", 400);
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonError("Enter valid address details.", 400);
    }

    const body = payload as Record<string, unknown>;
    const label = String(body.label || "Home").trim().slice(0, 30) || "Home";
    const name = String(body.name || "").trim().slice(0, 100);
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const address = String(body.address || "").trim().slice(0, 500);
    const city = String(body.city || "").trim().slice(0, 100);
    const state = String(body.state || "").trim().slice(0, 100);
    const pincode = String(body.pincode || "").replace(/\D/g, "").slice(0, 6);

    if (!name || !/^\d{10}$/.test(phone) || !address || !city || !state || !/^\d{6}$/.test(pincode)) {
      return jsonError("Enter a name, valid 10-digit mobile number and complete delivery address.", 400);
    }

    const addressRecord = await prisma.$transaction(async (transaction) => {
      const addressCount = await transaction.customerAddress.count({ where: { userId: session.id } });
      const isDefault = body.isDefault === true || addressCount === 0;
      if (isDefault) {
        await transaction.customerAddress.updateMany({
          where: { userId: session.id, isDefault: true },
          data: { isDefault: false },
        });
      }
      return transaction.customerAddress.create({
        data: { userId: session.id, label, name, phone, address, city, state, pincode, isDefault },
      });
    });

    return NextResponse.json({ success: true, address: addressRecord }, { status: 201 });
  } catch (error) {
    logServerError("api.user.addresses.POST", error);
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return jsonError(unauthorized ? "Unauthorized" : "Unable to save address.", unauthorized ? 401 : 500);
  }
}
