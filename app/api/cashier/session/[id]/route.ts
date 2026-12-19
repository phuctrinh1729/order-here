import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(_: Request, { params }: { params: { id: string } }) {
  const session = await prisma.session.findUnique({ where: { id: params.id } });
  if (!session) {
    return NextResponse.json(
      { error: "Không tìm thấy phiên" },
      { status: 404 },
    );
  }

  const pending = await prisma.order.count({
    where: { sessionId: session.id, status: { in: ["NEW", "PREPARING"] } },
  });
  if (pending > 0) {
    return NextResponse.json(
      { error: `Còn ${pending} đơn bếp chưa làm xong` },
      { status: 400 },
    );
  }

  const result = await prisma.order.updateMany({
    where: { sessionId: session.id, status: { not: "PAID" } },
    data: { status: "PAID" },
  });

  return NextResponse.json({ paid: result.count });
}
