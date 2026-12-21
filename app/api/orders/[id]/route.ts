import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/realtime";

const NEXT_STATUS: Record<string, string> = {
  NEW: "PREPARING",
  PREPARING: "DONE",
  DONE: "PAID",
};

export async function PATCH(
  _: Request,
  { params }: { params: { id: string } },
) {
  const order = await prisma.order.findUnique({ where: { id: params.id } });
  if (!order) {
    return NextResponse.json({ error: "Không tìm thấy đơn" }, { status: 404 });
  }

  if (order.status === "DONE") {
    return NextResponse.json(
      { error: "Chỉ thu ngân mới được đánh dấu đã thanh toán" },
      { status: 403 },
    );
  }

  const next = NEXT_STATUS[order.status];
  if (!next) {
    return NextResponse.json({ error: "Đơn đã hoàn tất" }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id: params.id },
    data:
      next === "DONE" ? { status: next, doneAt: new Date() } : { status: next },
  });
  await notify("order.status");
  return NextResponse.json(updated);
}
