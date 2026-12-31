import { NextRequest, NextResponse } from "next/server";
import { jsonError, logServerError } from "@/lib/api";
import { requireCustomerAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";

type AddressInput = {
  label: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

function parseAddressInput(body: Record<string, unknown>): AddressInput | null {
  const label = String(body.label || "Home").trim().slice(0, 30) || "Home";
  const name = String(body.name || "").trim().slice(0, 100);
  const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
  const address = String(body.address || "").trim().slice(0, 500);
  const city = String(body.city || "").trim().slice(0, 100);
  const state = String(body.state || "").trim().slice(0, 100);
  const pincode = String(body.pincode || "").replace(/\D/g, "").slice(0, 6);

  if (!name || !/^\d{10}$/.test(phone) || !address || !city || !state || !/^\d{6}$/.test(pincode)) {
    return null;
  }
  return { label, name, phone, address, city, state, pincode };
}

export async function GET() {
  try {
    const session = await requireCustomerAuth();
    const addresses = await prisma.customerAddress.findMany({
      where: { userId: session.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });
    return NextResponse.json({ addresses });
  } catch (error) {
    logServerError("api.user.addresses.GET", error);
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return jsonError(unauthorized ? "Unauthorized" : "Unable to load addresses.", unauthorized ? 401 : 500);
  }
}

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
    const addressInput = parseAddressInput(body);
    if (!addressInput) {
      return jsonError("Enter a name, valid 10-digit mobile number and complete delivery address.", 400);
    }

    const addressRecord = await prisma.$transaction(async (transaction) => {
      const currentDefault = await transaction.customerAddress.findFirst({
        where: { userId: session.id, isDefault: true },
        select: { id: true },
      });
      const isDefault = body.isDefault === true || !currentDefault;
      if (isDefault) {
        await transaction.customerAddress.updateMany({
          where: { userId: session.id, isDefault: true },
          data: { isDefault: false },
        });
      }
      return transaction.customerAddress.create({
        data: { userId: session.id, ...addressInput, isDefault },
      });
    });

    return NextResponse.json({ success: true, address: addressRecord }, { status: 201 });
  } catch (error) {
    logServerError("api.user.addresses.POST", error);
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return jsonError(unauthorized ? "Unauthorized" : "Unable to save address.", unauthorized ? 401 : 500);
  }
}

export async function PATCH(request: NextRequest) {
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
    const id = String(body.id || "").trim();
    const addressInput = parseAddressInput(body);
    if (!id || !addressInput) return jsonError("Enter a valid address and all required details.", 400);
    if (body.isDefault !== undefined && typeof body.isDefault !== "boolean") {
      return jsonError("Choose whether this address should be the default.", 400);
    }

    const result = await prisma.$transaction(async (transaction) => {
      const current = await transaction.customerAddress.findFirst({ where: { id, userId: session.id } });
      if (!current) return { kind: "missing" as const };
      if (body.isDefault === false && current.isDefault) return { kind: "default-required" as const };

      if (body.isDefault === true) {
        await transaction.customerAddress.updateMany({
          where: { userId: session.id, id: { not: id }, isDefault: true },
          data: { isDefault: false },
        });
      }
      const address = await transaction.customerAddress.update({
        where: { id },
        data: {
          ...addressInput,
          ...(typeof body.isDefault === "boolean" ? { isDefault: body.isDefault } : {}),
        },
      });
      return { kind: "success" as const, address };
    });

    if (result.kind === "missing") return jsonError("Address not found.", 404);
    if (result.kind === "default-required") return jsonError("Choose another default address before changing this one.", 400);
    return NextResponse.json({ success: true, address: result.address });
  } catch (error) {
    logServerError("api.user.addresses.PATCH", error);
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return jsonError(unauthorized ? "Unauthorized" : "Unable to update address.", unauthorized ? 401 : 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireCustomerAuth();
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Choose an address to delete.", 400);
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonError("Choose an address to delete.", 400);
    }
    const id = String((payload as Record<string, unknown>).id || "").trim();
    if (!id) return jsonError("Choose an address to delete.", 400);

    const result = await prisma.$transaction(async (transaction) => {
      const address = await transaction.customerAddress.findFirst({ where: { id, userId: session.id } });
      if (!address) return { kind: "missing" as const };
      await transaction.customerAddress.delete({ where: { id } });
      if (address.isDefault) {
        await transaction.customerAddress.updateMany({
          where: { userId: session.id, isDefault: true },
          data: { isDefault: false },
        });
        const nextDefault = await transaction.customerAddress.findFirst({
          where: { userId: session.id },
          orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
        });
        if (nextDefault) {
          await transaction.customerAddress.update({ where: { id: nextDefault.id }, data: { isDefault: true } });
        }
      }
      return { kind: "success" as const };
    });

    if (result.kind === "missing") return jsonError("Address not found.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    logServerError("api.user.addresses.DELETE", error);
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return jsonError(unauthorized ? "Unauthorized" : "Unable to delete address.", unauthorized ? 401 : 500);
  }
}
