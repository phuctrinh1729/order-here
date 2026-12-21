import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSessionExpired } from "@/lib/session";
import { notify } from "@/lib/realtime";
export const dynamic = "force-dynamic";

const RATE_WINDOW_MS = 2 * 60 * 1000;
const RATE_MAX_ORDERS = 5;

const bad = (error: string, status = 400, extra: object = {}) =>
  NextResponse.json({ error, ...extra }, { status });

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

  const ids = items.map((i: any) => String(i.menuItemId));

  // Lượt 1: lấy bàn, phiên và menu cùng lúc
  const [table, existing, menu] = await Promise.all([
    prisma.restaurantTable.findUnique({ where: { number } }),
    prisma.session.findUnique({ where: { id: sessionId } }),
    prisma.menuItem.findMany({ where: { id: { in: ids }, available: true } }),
  ]);

  if (!table) return bad("Bàn không tồn tại", 404);
  if (existing && existing.tableId !== table.id) {
    return bad("Phiên không thuộc bàn này");
  }
  if (existing && isSessionExpired(existing)) {
    return bad("Phiên đã hết hạn, vui lòng quét lại mã QR", 410, {
      code: "SESSION_EXPIRED",
    });
  }

  // Kiểm tra món ngay trên dữ liệu đã có, không cần truy vấn thêm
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

  // Lượt 2: kiểm tra spam, và tạo hoặc gia hạn phiên cùng lúc
  const [recent] = await Promise.all([
    prisma.order.count({
      where: {
        tableId: table.id,
        createdAt: { gte: new Date(Date.now() - RATE_WINDOW_MS) },
      },
    }),
  ]);
  if (recent >= RATE_MAX_ORDERS) {
    return bad("Bạn vừa gửi nhiều đơn, vui lòng gọi nhân viên", 429);
  }

  const session = existing
    ? await prisma.session.update({
        where: { id: sessionId },
        data: { lastActiveAt: new Date() },
      })
    : await prisma.session.create({
        data: { id: sessionId, tableId: table.id },
      });

  // Lượt 3: tạo đơn
  const order = await prisma.order.create({
    data: {
      tableId: table.id,
      sessionId: session.id,
      note: typeof note === "string" ? note.slice(0, 200) : null,
      total,
      items: { create: lines },
    },
  });

  // Không chờ realtime, lỗi realtime không làm khách phải đợi
  void notify("order.created");

  return NextResponse.json({ id: order.id, total }, { status: 201 });
}

export async function GET() {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: {
      OR: [
        { status: { in: ["NEW", "PREPARING"] } },
        { status: "DONE", doneAt: { gte: since } },
      ],
    },
    include: { items: true, table: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(orders);
}
