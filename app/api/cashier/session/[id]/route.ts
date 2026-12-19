import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { METHOD_VALUES } from "@/lib/bills";
import { notify } from "@/lib/realtime";

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const body = await req.json().catch(() => ({}));
  const method = String(body.method ?? "");
  if (!METHOD_VALUES.includes(method)) {
    return NextResponse.json(
      { error: "Phương thức thanh toán không hợp lệ" },
      { status: 400 },
    );
  }

  const session = await prisma.session.findUnique({
    where: { id: params.id },
    include: { orders: true },
  });
  if (!session) {
    return NextResponse.json(
      { error: "Không tìm thấy phiên" },
      { status: 404 },
    );
  }

  const unpaid = session.orders.filter((o) => o.status !== "PAID");
  if (unpaid.length === 0) {
    return NextResponse.json(
      { error: "Phiên này đã thanh toán" },
      { status: 400 },
    );
  }

  const pending = unpaid.filter(
    (o) => o.status === "NEW" || o.status === "PREPARING",
  ).length;
  if (pending > 0) {
    return NextResponse.json(
      { error: `Còn ${pending} đơn bếp chưa làm xong` },
      { status: 400 },
    );
  }

  const amount = unpaid.reduce((sum, o) => sum + o.total, 0);

  await prisma.$transaction([
    prisma.payment.create({ data: { sessionId: session.id, amount, method } }),
    prisma.order.updateMany({
      where: { sessionId: session.id, status: { not: "PAID" } },
      data: { status: "PAID" },
    }),
    prisma.session.update({
      where: { id: session.id },
      data: { closedAt: new Date() },
    }),
  ]);
  await notify("payment.created");
  return NextResponse.json({ amount, method });
}
