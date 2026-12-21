import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Danh sách phiên còn đơn chưa thanh toán, nhóm theo phiên
export async function GET() {
  const sessions = await prisma.session.findMany({
    where: { orders: { some: { status: { not: "PAID" } } } },
    include: {
      table: true,
      orders: {
        where: { status: { not: "PAID" } },
        include: { items: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(
    sessions
      .map((s) => ({
        id: s.id,
        number: s.table.number,
        createdAt: s.createdAt,
        total: s.orders.reduce((sum, o) => sum + o.total, 0),
        orders: s.orders,
      }))
      .sort((a, b) => a.number - b.number),
  );
}
