import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateMenu } from "@/lib/validate";
import { notify } from "@/lib/realtime";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  const body = await req.json().catch(() => null);
  if (!body)
    return NextResponse.json(
      { error: "Dữ liệu không hợp lệ" },
      { status: 400 },
    );

  const parsed = validateMenu(body, true);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const item = await prisma.menuItem.update({
      where: { id: params.id },
      data: parsed.data,
    });
    await notify("menu.changed");
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Không tìm thấy món" }, { status: 404 });
  }
}

export async function DELETE(
  _: Request,
  { params }: { params: { id: string } },
) {
  try {
    // Đơn cũ đã lưu tên & giá riêng trong OrderItem nên xóa món không ảnh hưởng lịch sử
    await prisma.menuItem.delete({ where: { id: params.id } });
    await notify("menu.changed");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Không tìm thấy món" }, { status: 404 });
  }
}
