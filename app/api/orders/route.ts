import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const RATE_WINDOW_MS = 2 * 60 * 1000;
const RATE_MAX_ORDERS = 5;

const bad = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return bad("Dữ liệu không hợp lệ");

  const { tableNumber, items, note } = body;
  const number = Number(tableNumber);
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";

  if (!Number.isInteger(number)) return bad("Số bàn không hợp lệ");
  if (!sessionId || sessionId.length > 64) return bad("Thiếu mã phiên");
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return bad("Đơn không hợp lệ");
  }

  const table = await prisma.restaurantTable.findUnique({ where: { number } });
  if (!table) return bad("Bàn không tồn tại", 404);

  // Tạo phiên nếu chưa có. Nếu phiên thuộc bàn khác thì từ chối
  const session = await prisma.session.upsert({
    where: { id: sessionId },
    update: {},
    create: { id: sessionId, tableId: table.id },
  });
  if (session.tableId !== table.id) return bad("Phiên không thuộc bàn này");

  const recent = await prisma.order.count({
    where: {
      tableId: table.id,
      createdAt: { gte: new Date(Date.now() - RATE_WINDOW_MS) },
    },
  });
  if (recent >= RATE_MAX_ORDERS) {
    return bad("Bạn vừa gửi nhiều đơn, vui lòng gọi nhân viên", 429);
  }

  const menu = await prisma.menuItem.findMany({
    where: {
      id: { in: items.map((i: any) => String(i.menuItemId)) },
      available: true,
    },
  });

  const lines: { name: string; price: number; qty: number }[] = [];
  for (const i of items) {
    const m = menu.find((x) => x.id === i.menuItemId);
    const qty = Number(i.qty);
    if (!m || !Number.isInteger(qty) || qty < 1 || qty > 50) {
      return bad("Món không hợp lệ hoặc đã hết");
    }
    lines.push({ name: m.name, price: m.price, qty });
  }

  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  const order = await prisma.order.create({
    data: {
      tableId: table.id,
      sessionId: session.id,
      note: typeof note === "string" ? note.slice(0, 200) : null,
      total,
      items: { create: lines },
    },
  });

  return NextResponse.json({ id: order.id, total }, { status: 201 });
}

// Màn hình bếp: lấy các đơn chưa xong
export async function GET() {
  const orders = await prisma.order.findMany({
    where: { status: { in: ["NEW", "PREPARING"] } },
    include: { items: true, table: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(orders);
}
