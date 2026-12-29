import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      company: true,
      address: true,
      city: true,
      state: true,
      pincode: true,
      emailVerified: true,
      createdAt: true,
      addresses: {
        orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
        select: { id: true, label: true, name: true, phone: true, address: true, city: true, state: true, pincode: true, isDefault: true },
      },
    },
  });
  if (!user || !user.emailVerified) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({ authenticated: true, user });
}
