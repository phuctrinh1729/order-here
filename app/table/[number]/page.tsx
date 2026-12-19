import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import MenuOrder from "@/components/MenuOrder";

export const dynamic = "force-dynamic";

export default async function TablePage({
  params,
  searchParams,
}: {
  params: { number: string };
  searchParams: { s?: string };
}) {
  const number = Number(params.number);
  if (!Number.isInteger(number)) notFound();

  const table = await prisma.restaurantTable.findUnique({ where: { number } });
  if (!table) notFound();

  const menu = await prisma.menuItem.findMany({
    where: { available: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  // Chỉ lấy đơn của đúng phiên và đúng bàn này
  const sid = searchParams.s ?? "";
  const orders = sid
    ? await prisma.order.findMany({
        where: { sessionId: sid, tableId: table.id, status: { not: "PAID" } },
        include: { items: true },
        orderBy: { createdAt: "asc" },
      })
    : [];

  // Chuyển Date thành chuỗi để gửi sang component client
  const myOrders = orders.map((o) => ({
    id: o.id,
    status: o.status,
    total: o.total,
    createdAt: o.createdAt.toISOString(),
    doneAt: o.doneAt ? o.doneAt.toISOString() : null,
    items: o.items.map((i) => ({ id: i.id, name: i.name, qty: i.qty })),
  }));

  return <MenuOrder tableNumber={number} menu={menu} myOrders={myOrders} />;
}
